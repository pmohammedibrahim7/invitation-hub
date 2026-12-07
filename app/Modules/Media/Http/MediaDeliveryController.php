<?php

namespace App\Modules\Media\Http;

use App\Modules\Catalog\Infrastructure\Template;
use App\Modules\Features\FeatureFlags;
use App\Modules\Invitations\Infrastructure\Invitation;
use App\Modules\Media\Domain\MediaSlots;
use App\Modules\Media\Infrastructure\MediaAsset;
use App\Modules\Media\Infrastructure\MediaStorage;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;
use Throwable;

final readonly class MediaDeliveryController
{
    public function __construct(private MediaStorage $storage, private FeatureFlags $flags) {}

    public function admin(Request $request, string $asset, string $variant): Response
    {
        $record = MediaAsset::query()->where('public_id', $asset)->where('status', 'ready')->firstOrFail();

        return $this->deliver($request, $record, $variant);
    }

    public function invitation(Request $request, string $publicId, string $slot, string $asset, string $variant): Response
    {
        $owner = Invitation::query()->where('public_id', $publicId)->where('status', 'published')->firstOrFail();abort_if($owner->hasExpired(),404);
        $feature = MediaSlots::INVITATION[$slot][2];
        abort_unless(app(\App\Modules\Invitations\Domain\SectionCatalog::class)->allowsMedia($owner->content['sections'] ?? [], $slot), 404);
        abort_if($feature !== null && ! (app(\App\Modules\Invitations\Domain\SectionCatalog::class)->constrainFeatures($owner->content['sections'] ?? [], [$feature->value => true])[$feature->value] ?? false), 404);
        abort_if($feature !== null && ! $this->flags->enabled($feature, $owner->templateVersion->template_id, $owner->id), 404);
        abort_if($slot === 'social' && ($owner->content['sharing']['mode'] ?? '') !== 'custom', 404);

        return $this->deliver($request, $this->attached('invitation', $owner->id, $slot, $asset), $variant);
    }

    public function template(Request $request, string $slug, string $slot, string $asset, string $variant): Response
    {
        $owner = Template::query()->availableForCatalog()->where('slug', $slug)->firstOrFail(['id']);

        return $this->deliver($request, $this->attached('template', $owner->id, $slot, $asset), $variant);
    }

    private function attached(string $scope, int $owner, string $slot, string $asset): MediaAsset
    {
        return MediaAsset::query()->join($scope.'_media as link', 'link.media_asset_id', '=', 'media_assets.id')
            ->where('link.'.$scope.'_id', $owner)->where('link.slot', $slot)
            ->where('media_assets.public_id', $asset)->where('media_assets.status', 'ready')->firstOrFail(['media_assets.*']);
    }

    private function deliver(Request $request, MediaAsset $asset, string $variant): Response
    {
        $metadata = $asset->variants[$variant] ?? null;
        abort_if($metadata === null, 404);
        $length = (int) $metadata['bytes'];
        $headers = [
            'Content-Type' => $metadata['mime'], 'Cache-Control' => 'private, no-store',
            'Accept-Ranges' => 'bytes', 'X-Content-Type-Options' => 'nosniff',
            'X-Robots-Tag' => 'noindex', 'Referrer-Policy' => 'no-referrer',
        ];

        $range = $request->headers->get('Range');
        $bounds = $this->bounds($range, $length);
        if ($bounds === null) {
            return response('', 416, $headers + ['Content-Range' => 'bytes */'.$length]);
        }
        [$start, $end] = $bounds;
        $partial = $range !== null;
        $bytes = $end - $start + 1;
        $headers['Content-Length'] = (string) $bytes;
        if ($partial) {
            $headers['Content-Range'] = "bytes {$start}-{$end}/{$length}";
        }
        if ($request->isMethod('HEAD')) {
            return response('', $partial ? 206 : 200, $headers);
        }

        try {
            [$stream, $skip] = $this->storage->open($asset->prefix().'/'.$variant, $start, $partial ? $end : null);
        } catch (Throwable $failure) {
            report($failure);
            abort(503, 'Media is temporarily unavailable.');
        }

        return response()->stream(static function () use ($stream, $skip, $bytes): void {
            try {
                while ($skip > 0 && ! feof($stream)) {
                    $buffer = fread($stream, min($skip, 65536));
                    if ($buffer === false || $buffer === '') {
                        return;
                    }
                    $skip -= strlen($buffer);
                }
                $remaining = $bytes;
                while ($remaining > 0 && ! feof($stream)) {
                    $buffer = fread($stream, min($remaining, 65536));
                    if ($buffer === false || $buffer === '') {
                        break;
                    }
                    echo $buffer;
                    $remaining -= strlen($buffer);
                }
            } finally {
                fclose($stream);
            }
        }, $partial ? 206 : 200, $headers);
    }

    private function bounds(?string $range, int $length): ?array
    {
        if ($range === null) {
            return [0, $length - 1];
        }
        if (! preg_match('/\Abytes=(\d*)-(\d*)\z/', $range, $matches) || ($matches[1] === '' && $matches[2] === '')) {
            return null;
        }
        if ($matches[1] === '') {
            $suffix = min($length, (int) $matches[2]);

            return $suffix > 0 ? [$length - $suffix, $length - 1] : null;
        }
        $start = (int) $matches[1];
        $end = $matches[2] === '' ? $length - 1 : min($length - 1, (int) $matches[2]);

        return $start <= $end ? [$start, $end] : null;
    }
}
