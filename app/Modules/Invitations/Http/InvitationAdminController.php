<?php

namespace App\Modules\Invitations\Http;

use App\Modules\Catalog\Infrastructure\Template;
use App\Modules\Invitations\Application\CreateInvitation;
use App\Modules\Invitations\Domain\SectionCatalog;
use App\Modules\Invitations\Infrastructure\Invitation;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

final class InvitationAdminController
{
    public function index(Request $request): JsonResponse
    {
        $filters = $request->validate([
            'status' => ['nullable', Rule::in(['draft', 'published', 'disabled'])],
            'page' => ['sometimes', 'integer', 'min:1', 'max:100000000'],
        ]);
        $page = Invitation::query()->with('templateVersion:id,defaults','lead:id')
            ->when($filters['status'] ?? null, fn ($query, $status) => $query->where('status', $status))
            ->orderByDesc('created_at')->orderByDesc('id')->paginate(25);

        return $this->json([
            'data' => $page->getCollection()->map(fn (Invitation $item) => [
                'id' => $item->id, 'reference' => $item->reference, 'lead_reference' => $item->lead?->reference, 'lead_id' => $item->lead_id, 'occasion' => $item->templateVersion->occasion(), 'bride' => $item->content['bride'], 'groom' => $item->content['groom'],
                'wedding_date' => $item->content['wedding_date'], 'status' => $item->status, 'expired'=>$item->hasExpired(),
            ]),
            'meta' => ['page' => $page->currentPage(), 'last_page' => $page->lastPage()],
        ]);
    }

    public function choices(): JsonResponse
    {
        $templates = Template::query()->availableForCatalog()->with(['versions' => fn ($query) =>
            $query->where('schema_version', 1)->orderByDesc('version')
        ])->orderBy('name')->orderBy('id')->get(['id', 'name']);

        return $this->json(['data' => $templates->map(fn (Template $template) => [
            'id' => $template->id,
            'name' => $template->name,
            'versions' => $template->versions->map(fn ($version) => [
                'id' => $version->id, 'version' => $version->version, 'renderer_key' => $version->renderer_key,
                'occasion' => $version->occasion(),
                'excluded_features' => $version->defaults['excluded_features'] ?? [],
                'initial_sections' => $this->starterSections($version),
            ]),
        ])->filter(fn ($template) => $template['versions']->isNotEmpty())->values()]);
    }

    private function starterSections($version):array
    {
        $sections=\App\Modules\Invitations\Domain\InvitationPlaceholders::sections($version->defaults['initial_sections']??[]);
        $today=now($version->defaults['demo']['timezone']??'Asia/Kolkata')->toDateString();
        foreach($sections as &$section){if(in_array($section['type'],['event','nikah','walima','reception'],true)&&filled($section['payload']['date']??null)&&$section['payload']['date']<$today)$section['payload']['date']='';}unset($section);
        return $sections;
    }

    public function counts(): JsonResponse
    {
        $counts = Invitation::query()->selectRaw('status, COUNT(*) AS aggregate')->groupBy('status')->pluck('aggregate', 'status');

        return $this->json(['data' => ['total' => (int) $counts->sum(), 'active' => (int) ($counts['published'] ?? 0)]]);
    }

    public function show(int $invitation): JsonResponse
    {
        return $this->detail(Invitation::query()->findOrFail($invitation));
    }

    public function store(InvitationRequest $request, CreateInvitation $creator): JsonResponse
    {
        return $this->detail(app(\App\Modules\Invitations\Application\SaveInvitationImages::class)->handle($request,fn()=>$creator->handle(
            $request->user()->id, (int) $request->validated('template_version_id'), $request->validated('content'),
            musicEnabled: $request->validated('music_enabled') === null ? null : $request->boolean('music_enabled'),
        )), 201);
    }

    public function convert(InvitationRequest $request, int $lead, CreateInvitation $creator): JsonResponse
    {
        return $this->detail(app(\App\Modules\Invitations\Application\SaveInvitationImages::class)->handle($request,fn()=>$creator->handle(
            $request->user()->id, (int) $request->validated('template_version_id'), $request->validated('content'), $lead,
            musicEnabled: $request->validated('music_enabled') === null ? null : $request->boolean('music_enabled'),
            reuseConversion: ! $request->routeIs('admin.leads.invitations.store'),
        )), $request->routeIs('admin.leads.invitations.store') ? 201 : 200);
    }

    public function update(InvitationRequest $request, int $invitation): JsonResponse
    {
        $record = app(\App\Modules\Invitations\Application\SaveInvitationImages::class)->handle($request,fn()=>$this->mutate($invitation, (int) $request->validated('revision'), [
            'content' => $request->validated('content'),
        ]));

        return $this->detail($record);
    }

    public function sectionTypes(SectionCatalog $catalog): JsonResponse
    {
        return $this->json(['data' => $catalog->definitions()]);
    }

    public function updateSections(UpdateSectionsRequest $request, int $invitation): JsonResponse
    {
        $sections = array_map(fn (array $section) => [
            'id' => strtolower($section['id']),
            'type' => $section['type'],
            'version' => (int) $section['version'],
            'payload' => $section['payload'],
            'enabled' => (bool) ($section['enabled'] ?? true),
            'show_name' => (bool) ($section['show_name'] ?? true),
        ], $request->validated('sections'));

        return $this->detail($this->mutate($invitation, (int) $request->validated('revision'), [
            'content' => ['sections' => $sections, 'authoring_version' => 2],
        ]));
    }

    public function state(Request $request, int $invitation): JsonResponse
    {
        $data = $request->validate([
            'status' => ['required', Rule::in(['published', 'disabled'])],
            'revision' => ['required', 'integer', 'min:1', 'max:2147483646'],
        ]);

        return $this->detail($this->mutate($invitation, (int) $data['revision'], ['status' => $data['status']]));
    }

    public function duplicate(Request $request, int $invitation, CreateInvitation $creator): JsonResponse
    {
        return $this->detail($creator->duplicate(Invitation::query()->findOrFail($invitation), $request->user()->id), 201);
    }

    public function destroy(Request $request,int $invitation): \Symfony\Component\HttpFoundation\Response
    {
        $data=$request->validate(['revision'=>['required','integer','min:1']]);
        DB::transaction(function()use($invitation,$data){
            $leadId = Invitation::query()->whereKey($invitation)->value('lead_id');
            DB::table('leads')->where(fn ($lead) => $lead->where('converted_invitation_id', $invitation)->orWhere('id', $leadId))
                ->orderBy('id')->lockForUpdate()->pluck('id');
            $record=Invitation::lockForUpdate()->findOrFail($invitation);
            abort_unless($record->revision===(int)$data['revision'],409,'The invitation changed. Reload before deleting.');
            abort_if($record->content['retention_hold']??false,409,'Resolve the legal retention hold before deletion.');
            foreach(DB::table('invitation_media')->where('invitation_id',$record->id)->pluck('media_asset_id') as $id)DB::table('privacy_media_purges')->upsert([['media_asset_id'=>$id,'created_at'=>now()]],['media_asset_id'],['media_asset_id']);
            DB::table('invitation_media')->where('invitation_id',$record->id)->delete();
            DB::table('invitation_features')->where('invitation_id',$record->id)->delete();
            DB::table('rsvp_responses')->where('invitation_id',$record->id)->delete();
            DB::table('leads')->where('converted_invitation_id',$record->id)->update(['converted_invitation_id'=>null]);
            $record->delete();
        });
        return response()->noContent();
    }

    public function responses(Request $request, int $invitation): JsonResponse
    {
        $request->validate(['page' => ['sometimes', 'integer', 'min:1', 'max:100000000']]);
        $page = Invitation::query()->with('templateVersion:id,defaults')->findOrFail($invitation)->responses()->latest()->orderByDesc('id')->paginate(25);

        return $this->json([
            'data' => $page->items(),
            'meta' => ['page' => $page->currentPage(), 'last_page' => $page->lastPage()],
        ]);
    }

    private function mutate(int $id, int $revision, array $changes): Invitation
    {
        return DB::transaction(function () use ($id, $revision, $changes): Invitation {
            $invitation = Invitation::query()->lockForUpdate()->findOrFail($id);
            abort_unless((int) $invitation->revision === $revision, 409, 'This invitation changed. Reopen it before saving.');


            if (($changes['status'] ?? null) === 'published' && $invitation->published_at === null) {
                $changes['published_at'] = now();
            }
            if (isset($changes['content'])) {
                $changes['content'] = array_replace($invitation->content, $changes['content']);
            }
            $invitation->forceFill($changes + ['revision' => $revision + 1])->save();

            return $invitation;
        });
    }

    private function detail(Invitation $invitation, int $status = 200): JsonResponse
    {
        $data = $invitation->load('templateVersion','lead:id')->toArray();
        if (isset($data['content']['sections'])) {
            $data['content']['sections'] = SectionCatalog::withoutGallery($data['content']['sections']);
        }

        return $this->json(['data' => $data + [
            'reference' => $invitation->reference,
            'lead_reference' => $invitation->lead?->reference,
            'occasion' => $invitation->templateVersion->occasion(),
            'expires_at'=>app(\App\Modules\Marketing\WeddingRetention::class)->expires($invitation->content)?->toIso8601String(),
            'response_url' => $invitation->status === 'published' && filled($invitation->content['response_email'] ?? null) && ! $invitation->hasExpired() && $invitation->rsvpFormEnabled()
                ? rtrim(config('app.url'), '/').route('customer.rsvp', $invitation->public_id, false) : null,
            'public_url' => $invitation->publicUrl(),
            'preview_url' => route('admin.invitations.preview', ['invitation' => $invitation->id]),
        ]], $status);
    }

    private function json(array $payload, int $status = 200): JsonResponse
    {
        return response()->json($payload, $status)->header('Cache-Control', 'private, no-store');
    }
}
