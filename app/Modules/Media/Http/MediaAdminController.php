<?php

namespace App\Modules\Media\Http;

use App\Modules\Catalog\Infrastructure\Template;
use App\Modules\Invitations\Infrastructure\Invitation;
use App\Modules\Media\Application\DeleteMedia;
use App\Modules\Media\Application\MediaAttachments;
use App\Modules\Media\Application\MediaProcessor;
use App\Modules\Media\Application\ProcessMedia;
use App\Modules\Media\Infrastructure\MediaAsset;
use App\Modules\Media\Infrastructure\MediaStorage;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpFoundation\Response;
use Throwable;

final class MediaAdminController
{
    public function show(string $asset): JsonResponse
    {
        return $this->json(['data'=>MediaAsset::query()->where('public_id',$asset)->firstOrFail()]);
    }

    public function index(Request $request): JsonResponse
    {
        $filters = $request->validate([
            'kind' => ['nullable', Rule::in(['image', 'audio', 'video'])],
            'status' => ['nullable', Rule::in(['pending', 'ready', 'failed', 'deleting'])],
            'page' => ['sometimes', 'integer', 'min:1', 'max:100000000'],
        ]);
        $page = MediaAsset::query()
            ->when($filters['kind'] ?? null, fn ($query, $kind) => $query->where('kind', $kind))
            ->when($filters['status'] ?? null, fn ($query, $status) => $query->where('status', $status))
            ->latest('id')->paginate(25, ['id', 'public_id', 'label', 'kind', 'status', 'created_at']);

        return $this->json([
            'data' => $page->items(),
            'meta' => ['page' => $page->currentPage(), 'last_page' => $page->lastPage()],
        ]);
    }

    public function upload(Request $request, MediaStorage $storage): JsonResponse
    {
        $data = $request->validate(['label' => ['required', 'string', 'max:160'], 'file' => ['required', 'file', 'max:49152']]);
        $file = $data['file'];
        $mime = (new \finfo(FILEINFO_MIME_TYPE))->file($file->getPathname());
        $kind = MediaProcessor::TYPES[$mime][0] ?? null;
        if ($kind === null || $file->getSize() < 1 || $file->getSize() > MediaProcessor::MAX_BYTES[$kind]) {
            throw ValidationException::withMessages(['file' => 'Choose a supported image, audio, or video file within its size limit.']);
        }

        if($kind==='image'){
            $size=@getimagesize($file->getPathname());
            if($size===false||$size['mime']!==$mime||min($size[0],$size[1])<1||max($size[0],$size[1])>8192||$size[0]*$size[1]>12000000)throw ValidationException::withMessages(['file'=>'Choose a valid image no larger than 8192 pixels per side and 12 megapixels.']);
        }
        $asset = MediaAsset::query()->create([
            'public_id' => bin2hex(random_bytes(16)), 'label' => $data['label'], 'kind' => $kind, 'source_mime' => $mime,
        ]);
        try {
            $storage->putFile($asset->prefix().'/source', $file->getPathname());
        } catch (Throwable $failure) {
            $asset->forceFill(['status' => 'failed'])->save();
            throw $failure;
        }
        ProcessMedia::dispatch($asset->id)->afterCommit();

        return $this->json(['data' => $asset->refresh()], 202);
    }

    public function retry(string $asset): Response
    {
        $id = DB::transaction(function () use ($asset): int {
            $record = MediaAsset::query()->where('public_id', $asset)->lockForUpdate()->firstOrFail();
            abort_unless($record->status === 'failed', 409, 'Only failed media can be retried.');
            $record->forceFill(['status' => 'pending'])->save();

            return $record->id;
        });
        ProcessMedia::dispatch($id)->afterCommit();

        return response()->noContent(202);
    }

    public function destroy(string $asset, DeleteMedia $delete): Response
    {
        $delete->handle($asset);

        return response()->noContent();
    }

    public function invitation(MediaAttachments $attachments, int $invitation): JsonResponse
    {
        $owner = Invitation::query()->findOrFail($invitation);

        return $this->json(['data' => $attachments->slots($owner), 'revision' => $owner->revision]);
    }

    public function template(MediaAttachments $attachments, int $template): JsonResponse
    {
        return $this->json(['data' => $attachments->slots(Template::query()->findOrFail($template))]);
    }

    public function replaceInvitation(Request $request, MediaAttachments $attachments, int $invitation, string $slot): JsonResponse
    {
        $data = $request->validate($this->attachmentRules() + ['revision' => ['required', 'integer', 'min:1', 'max:2147483646']]);
        $owner = $attachments->replace(Invitation::query()->findOrFail($invitation), $slot, $data['assets'], (int) $data['revision']);

        return $this->json(['data' => $attachments->slots($owner), 'revision' => $owner->revision]);
    }

    public function replaceTemplate(Request $request, MediaAttachments $attachments, int $template, string $slot): JsonResponse
    {
        $data = $request->validate($this->attachmentRules());
        $owner = $attachments->replace(Template::query()->findOrFail($template), $slot, $data['assets'], null);

        return $this->json(['data' => $attachments->slots($owner)]);
    }

    private function attachmentRules(): array
    {
        return [
            'assets' => ['present', 'array', 'list', 'max:500'],
            'assets.*' => ['required', 'string', 'regex:/\A[a-f0-9]{32}\z/', 'distinct:strict'],
        ];
    }

    private function json(array $payload, int $status = 200): JsonResponse
    {
        return response()->json($payload, $status)->header('Cache-Control', 'private, no-store');
    }
}
