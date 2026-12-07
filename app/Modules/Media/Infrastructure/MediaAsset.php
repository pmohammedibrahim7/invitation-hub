<?php

namespace App\Modules\Media\Infrastructure;

use Illuminate\Database\Eloquent\Model;

final class MediaAsset extends Model
{
    protected $fillable = ['public_id', 'label', 'kind', 'source_mime'];

    protected $attributes = ['status' => 'pending'];

    protected $hidden = ['source_mime', 'variants'];

    protected function casts(): array
    {
        return ['variants' => 'array'];
    }

    public function prefix(): string
    {
        return 'media/'.$this->public_id;
    }
}
