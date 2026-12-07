<?php

namespace App\Modules\Media\Domain;

use App\Modules\Features\Feature;

final class MediaSlots
{
    public const INVITATION = [
        'couple' => ['image', null, null],
        'gallery' => ['image', null, Feature::Gallery],
        'music' => ['audio', 1, Feature::Music],
        'video' => ['video', 1, Feature::Video],
        'social' => ['image', 1, null],
    ];

    public const TEMPLATE = [
        'thumbnail' => ['image', 1, null],
        'preview' => ['image', 1, null],
    ];
}
