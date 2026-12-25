<?php

namespace App\Modules\Invitations\Domain;

use App\Modules\Features\Feature;

final class SectionCatalog
{
    public function definitions(): array
    {
        $text = fn (string $name, string $label, bool $required = false, int $max = 160) => [
            'name' => $name, 'label' => $label, 'kind' => 'text', 'required' => $required, 'max' => $max,
        ];
        $area = fn (string $name, string $label, bool $required = false) => [
            'name' => $name, 'label' => $label, 'kind' => 'textarea', 'required' => $required, 'max' => 4000,
        ];
        $entries = [[
            'name' => 'names', 'label' => 'Names, one per line', 'kind' => 'list', 'required' => true, 'max' => 160,
        ]];
        $prayer = [$text('title', 'Title (optional)'), $area('arabic', 'Arabic'), $area('meaning', 'Meaning')];
        $event = [
            $text('title', 'Event name', max: 160),
            ['name' => 'date', 'label' => 'Date', 'kind' => 'date', 'required' => true],
            $text('date_label', 'Displayed date wording (optional)', max: 120),
            ['name' => 'time', 'label' => 'Time', 'kind' => 'time', 'required' => false],
            $text('venue', 'Venue', max: 255),
            $area('address', 'Address'),
            ['name'=>'map_url', 'label'=>'Google Maps link', 'kind'=>'url', 'required'=>false, 'max'=>2048],
        ];

        return [
            'hero' => $this->definition('Invitation introduction', [$text('invocation', 'Invocation'), $area('intro', 'Introduction')]),
            'couple_story' => $this->definition('Our journey', [$text('title', 'Heading'), $area('content', 'Story')]),
            'blessings' => $this->definition('With blessings from', [$text('title', 'Heading'), $area('bride_family', 'Bride family'), $area('groom_family', 'Groom family')], Feature::Parents),
            'venue' => $this->definition('Venue location', [], Feature::GoogleMaps),
            'rsvp_block' => $this->definition('RSVP section', [], Feature::Rsvp),
            'closing' => $this->definition('Closing message', [$area('message', 'Message')]),
            'scripture' => $this->definition('Scripture / verse', [$text('title', 'Heading'), $area('verse', 'Verse text'), $text('reference', 'Reference')]),
            'wedding_film' => $this->definition('Wedding film', [], Feature::Video),
            'livestream' => $this->definition('Watch the ceremony', [$text('title', 'Heading'), ['name'=>'url','label'=>'Live ceremony link (HTTPS)','kind'=>'url','required'=>true,'max'=>2048], $area('note', 'Message')], Feature::Video),
            'event' => $this->definition('Wedding event', [...$event, $text('dress_code', 'Dress code'), $text('artwork', 'Artwork: haldi / mehendi / wedding / sangeet')]),
            'bismillah' => $this->definition('Bismillah', $prayer, Feature::Bismillah),
            'invitation_message' => $this->definition('Invitation message', [$area('message', 'Message', true)], Feature::InvitationMessage),
            'nikah' => $this->definition('Nikah details', $event),
            'walima' => $this->definition('Walima details', $event),
            'reception' => $this->definition('Reception details', $event),
            'dua_1' => $this->definition('Dua 1', $prayer, Feature::DuaOne),
            'dua_2' => $this->definition('Dua 2', $prayer, Feature::DuaTwo),
            'countdown' => $this->definition('Countdown', [$text('title', 'Title (optional)')], Feature::Countdown),
            'family_members' => $this->definition('Family members', $entries, Feature::Family),
            'best_compliments' => $this->definition('Best compliments', $entries, Feature::BestCompliments),
            'custom' => $this->definition('Text block', [
                $text('title', 'Title (optional)'), $area('content', 'Content', true),
            ], Feature::CustomSections),
        ];
    }

    public static function withoutGallery(array $sections): array
    {
        return array_values(array_filter($sections, fn (array $section) => $section['type'] !== 'captured_moments'));
    }

    public function visible(array $sections, array $features): array
    {
        $definitions = $this->definitions();
        $visible = [];
        foreach ($sections as $section) {
            $section = InvitationPlaceholders::christianVerse($section);
            if (($section['enabled'] ?? true) === false) { continue; }
            $definition = $definitions[$section['type']] ?? null;
            if ($definition === null || $section['version'] !== $definition['version']) {
                continue;
            }
            $feature = $definition['feature'];
            if ($feature !== null && ! ($features[$feature] ?? false)) {
                continue;
            }
            if (! in_array($section['type'], ['hero','blessings','couple_story','closing','countdown'], true) && $definition['fields'] !== [] && ! array_filter($section['payload'], fn ($value) => filled($value))) {
                continue;
            }
            $label = in_array($section['type'], ['nikah','walima','reception','event'], true) && filled($section['payload']['title'] ?? null) ? $section['payload']['title'] : $definition['label'];
            if ($section['type'] === 'custom' || (in_array($section['type'], ['bismillah','dua_1','dua_2','countdown'], true) && array_key_exists('title', $section['payload']))) {
                $label = $section['payload']['title'] ?? '';
            }
            $visible[] = array_replace($section, ['label' => $label]);
        }

        return $visible;
    }

    public function constrainFeatures(array $sections, array $features, array $excluded = []): array
    {
        foreach (['blessings'=>'parents', 'captured_moments'=>'gallery', 'rsvp_block'=>'rsvp'] as $type=>$feature) {
            $matching = array_filter($sections, fn (array $s) => $s['type'] === $type);
            if ($matching !== [] && ! array_filter($matching, fn (array $s) => ($s['enabled'] ?? true) !== false)) {
                $features[$feature] = false;
            }
        }
        return array_replace($features, array_fill_keys($excluded, false));
    }

    public function allowsMedia(array $sections, string $slot): bool
    {
        $type = match ($slot) { 'video' => 'wedding_film', 'gallery' => 'captured_moments', default => null };
        if ($type === null) { return true; }
        $matching = array_filter($sections, fn (array $section) => $section['type'] === $type);
        return $matching === [] || (bool) array_filter($matching, fn (array $section) => ($section['enabled'] ?? true) !== false);
    }

    private function definition(string $label, array $fields, ?Feature $feature = null): array
    {
        return ['label' => $label, 'version' => 1, 'feature' => $feature?->value, 'fields' => $fields];
    }
}
