<?php

namespace App\Modules\Invitations\Http;

use App\Modules\Features\Feature;
use App\Modules\Features\FeatureFlags;
use App\Modules\Invitations\Domain\SectionCatalog;
use App\Modules\Invitations\Infrastructure\Invitation;
use App\Modules\Media\Application\MediaAttachments;
use App\Modules\Media\Domain\MediaSlots;
use Carbon\CarbonImmutable;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Symfony\Component\HttpFoundation\Response;

final class PublicInvitationController
{
    public function __construct(
        private readonly FeatureFlags $flags,
        private readonly SectionCatalog $sections,
        private readonly MediaAttachments $attachments,
    ) {}

    public function show(string $publicId): Response
    {
        $invitation=$this->published($publicId)->firstOrFail();abort_if($invitation->hasExpired(),404);
        return $this->page($invitation);
    }

    public function preview(int $invitation): Response
    {
        return $this->page(Invitation::query()->findOrFail($invitation), preview: true);
    }

    public function respond(Request $request, string $publicId): Response
    {
        $invitation = $this->published($publicId)->firstOrFail();abort_if($invitation->hasExpired(),404);
        abort_unless($this->formEnabled($invitation), 404);

        $data = $request->validate([
            'privacy_consent' => ['required','accepted'],
            'submission_token' => ['required', 'string', 'regex:/\A[a-f0-9]{32}\z/'],
            'guest_name' => ['required', 'string', 'max:160'],
            'attending' => ['required', 'boolean'],
            'guest_count' => [
                Rule::excludeIf(fn () => in_array($request->input('attending'), [false, 0, '0'], true)),
                'required', 'integer', 'min:1', 'max:20',
            ],
            'message' => ['nullable', 'string', 'max:2000'],
        ]);

        DB::transaction(function () use ($publicId, $data): void {
            $invitation = $this->published($publicId)->lockForUpdate()->firstOrFail();abort_if($invitation->hasExpired(),404);
            $this->flags->lock(Feature::Rsvp, shared: true);
            abort_unless($this->formEnabled($invitation), 404);

            $invitation->responses()->firstOrCreate(['submission_token' => $data['submission_token']], [
                'privacy_notice_version'=>\App\Modules\Marketing\WebsiteSettings::noticeVersion(), 'privacy_consented_at'=>now(),
                'guest_name' => $data['guest_name'],
                'attending' => (bool) $data['attending'],
                'guest_count' => $data['attending'] ? (int) ($data['guest_count'] ?? 0) : 0,
                'message' => $data['message'] ?? null,
            ]);
        });

        if ($request->expectsJson()) {
            return response()->json(['message' => 'RSVP received.'])
                ->header('Cache-Control', 'private, no-store')->header('X-Robots-Tag', 'noindex');
        }

        return redirect()->route('invitation.show', ['publicId' => $publicId], 303)
            ->with('rsvp_received', $publicId)
            ->header('Cache-Control', 'private, no-store')->header('X-Robots-Tag', 'noindex');
    }

    private function published(string $publicId): \Illuminate\Database\Eloquent\Builder
    {
        return Invitation::query()->where('public_id', $publicId)->where('status', 'published');
    }

    private function formEnabled(Invitation $invitation): bool
    {
        return ($this->sections->constrainFeatures($invitation->content['sections'] ?? [], ['rsvp'=>true], $invitation->templateVersion->defaults['excluded_features'] ?? [])['rsvp'] ?? false)
            && ($invitation->content['rsvp']['form'] ?? false)
            && $this->flags->enabled(Feature::Rsvp, $invitation->templateVersion->template_id, $invitation->id);
    }

    private function page(Invitation $invitation, bool $preview = false): Response
    {
        $content = $invitation->content;
        $version = $invitation->templateVersion;
        $features = array_column($this->flags->resolve($version->template_id, $invitation->id), 'enabled', 'key');
        $features = $this->sections->constrainFeatures($content['sections'] ?? [], $features, $version->defaults['excluded_features'] ?? []);
        $date = CarbonImmutable::createFromFormat('!Y-m-d', $content['wedding_date'], $content['timezone'])->format('l, j F Y');
        $countdown = CarbonImmutable::createFromFormat(
            '!Y-m-d H:i',
            $content['wedding_date'].' '.($content['wedding_time'] ?? '00:00'),
            $content['timezone'],
        )->toIso8601String();
        $names = $content['groom'].' & '.$content['bride'];
        $sharing = $content['sharing'];
        $media = $this->attachments->slots($invitation);
        foreach (MediaSlots::INVITATION as $slot => [$kind, $limit, $feature]) {
            if (! $this->sections->allowsMedia($content['sections'] ?? [], $slot) || ($feature !== null && ! ($features[$feature->value] ?? false))) {
                $media[$slot] = [];
            }
        }
        $mediaUrl = fn (string $slot, $asset, string $variant) => $this->attachments->guestUrl($invitation, $slot, $asset, $variant, $preview);
        $shareAsset = $media['social'][0] ?? null;
        $shareImage = null;
        if (! $preview) {
            $artwork = $sharing['mode'] === 'custom' && isset($shareAsset?->variants['share'])
                ? $mediaUrl('social', $shareAsset, 'share')
                : $version->shareArtwork();
            $shareImage = rtrim(config('app.url'), '/').($artwork ?? '/images/wedding-hero-share.jpg');
        }
        [$shareTitle, $shareDescription] = match ($sharing['mode']) {
            'generic' => [$version->occasion().' invitation', $version->occasion()==='Wedding' ? 'You are invited to a wedding.' : 'You are invited to celebrate with us.'],
            'custom' => [$sharing['title'], $sharing['description'] ?? ''],
            default => [$names, $date],
        };
        $render = [
            'authoringVersion' => $content['authoring_version'] ?? 1, 'themeColor' => $content['theme_color'] ?? null, 'preview' => $preview,
            'couplePhoto' => isset($media['couple'][0]) ? $mediaUrl('couple', $media['couple'][0], 'main') : null,
            'bride' => $content['bride'],
            'groom' => $content['groom'],
            'weddingDate' => $date,
            'venue' => $content['venue'] ?? null,
            'accent' => $version->defaults['theme']['accent'] ?? null,
            'countdownAt' => $countdown,
            'timezone' => $content['timezone'],
            'weddingTime' => $content['wedding_time'] ?? '',
            'address' => $content['address'] ?? '',
            'mapUrl' => ($features['google_maps'] ?? false) ? ($content['map_url'] ?? '') : '',
            'groomParents' => ($features['parents'] ?? false) ? implode(' & ', array_filter([$content['groom_father'] ?? '', $content['groom_mother'] ?? ''])) : '',
            'brideParents' => ($features['parents'] ?? false) ? implode(' & ', array_filter([$content['bride_father'] ?? '', $content['bride_mother'] ?? ''])) : '',
            'musicUrl' => isset($media['music'][0]) ? $mediaUrl('music', $media['music'][0], 'main') : null,
            'rsvp' => ($features['rsvp'] ?? false) ? $content['rsvp'] : null,
            'features' => $features,
            'sections' => $this->sections->visible($content['sections'] ?? [], $features),
        ];

        $previewContact = [];
        if ($preview) {
            $template = \App\Modules\Catalog\Infrastructure\Template::query()->findOrFail($version->template_id);
            $previewContact = ['template'=>$template, 'whatsappUrl'=>\App\Modules\Marketing\WebsiteSettings::orderUrl($template, \App\Modules\Marketing\WebsiteSettings::whatsappUrl())];
        }

        return response()->view('invitation', [
            'invitation' => $invitation, 'preview' => $preview, 'content' => $content,
            'shareTitle' => $shareTitle, 'shareDescription' => $shareDescription,
            'occasion' => $version->occasion(), 'renderer' => $version->renderer_key, 'render' => $render, 'rsvp' => $content['rsvp'], 'features' => $features,
            'sections' => $this->sections->visible($content['sections'] ?? [], $features),
            'countdown' => $countdown,
            'media' => $media, 'mediaUrl' => $mediaUrl, 'shareImage' => $shareImage,
            'submissionToken' => bin2hex(random_bytes(16)),
            ...$previewContact,
        ])->header('Cache-Control', 'private, no-store')->header('X-Robots-Tag', 'noindex')->header('Referrer-Policy', 'no-referrer');
    }
}
