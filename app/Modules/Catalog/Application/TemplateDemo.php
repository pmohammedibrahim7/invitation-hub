<?php

namespace App\Modules\Catalog\Application;

use App\Modules\Catalog\Infrastructure\TemplateVersion;
use App\Modules\Features\FeatureFlags;
use App\Modules\Invitations\Domain\SectionCatalog;
use Carbon\CarbonImmutable;

final class TemplateDemo
{
    public function render(TemplateVersion $version, bool $embedded = true): array
    {
        $demo = $version->defaults['demo'] ?? [];
        $template=\App\Modules\Catalog\Infrastructure\Template::query()->with('category')->findOrFail($version->template_id);
        $slug=$template->category->slug;
        $kind=str_starts_with($slug,'muslim')?'muslim':((str_starts_with($slug,'hindu')||str_starts_with($slug,'tamil'))?'hindu':'christian');
        $portraits=json_decode(file_get_contents(resource_path('js/cards/sample-portraits.json')),true,512,JSON_THROW_ON_ERROR);
        $sample=$portraits[$kind];

        $demo['sections'] = \App\Modules\Invitations\Domain\InvitationPlaceholders::sections($demo['sections'] ?? []);
        $timezone = $demo['timezone'] ?? 'Asia/Kolkata';
        $date = CarbonImmutable::parse(($demo['wedding_date'] ?? '2027-09-18').' '.($demo['wedding_time'] ?? '12:00'), $timezone);
        $features = array_column(app(FeatureFlags::class)->resolve($version->template_id), 'enabled', 'key');

        $features = app(SectionCatalog::class)->constrainFeatures($demo['sections'] ?? [], $features, $version->defaults['excluded_features'] ?? []);

        return [
            'themeColor' => $demo['theme_color'] ?? null,
            'couplePhoto' => filled($demo['couple_photo']??null)?$demo['couple_photo']:$sample,
            'bride' => $demo['bride'] ?? 'Amara', 'groom' => $demo['groom'] ?? 'Julian',
            'weddingDate' => $date->format('l, j F Y'), 'countdownAt' => $date->toIso8601String(),
            'weddingTime' => $demo['wedding_time'] ?? '', 'timezone' => $timezone,
            'venue' => $demo['venue'] ?? 'The Orchid House', 'accent' => $version->defaults['theme']['accent'] ?? null,
            'embedded' => $embedded, 'features' => $features,
            'sections' => app(SectionCatalog::class)->visible($demo['sections'] ?? [], $features),
            'groomParents' => ($features['parents'] ?? false) ? ($demo['groomParents'] ?? '') : '',
            'brideParents' => ($features['parents'] ?? false) ? ($demo['brideParents'] ?? '') : '',
            'address' => $demo['address'] ?? '',
            'mapUrl' => ($features['google_maps'] ?? false) && filled($demo['venue'] ?? null)
                ? 'https://www.google.com/maps/search/?api=1&query='.rawurlencode(($demo['venue'] ?? '').' '.($demo['address'] ?? '')) : '',
            'musicUrl' => ($features['music'] ?? false) && is_file(public_path('images/templates/'.$version->renderer_key.'/demo-music.mp3'))
                ? '/images/templates/'.$version->renderer_key.'/demo-music.mp3' : null,
            'demo' => true,
            'inquiryUrl' => route('site.contact', ['template' => $template->slug], false),
        ];
    }
}
