<?php

namespace App\Modules\Catalog\Infrastructure;

use Illuminate\Database\Eloquent\Model;

final class TemplateVersion extends Model
{
    public $timestamps = false;

    protected $fillable = ['version', 'renderer_key', 'schema_version', 'defaults', 'published_at'];

    public function occasion(): string
    {
        return $this->defaults['occasion'] ?? match ($this->defaults['catalog']['category_slug'] ?? null) {
            'engagement' => 'Engagement',
            'birthday', 'birthday-party' => 'Birthday Party',
            default => 'Wedding',
        };
    }

    protected function casts(): array
    {
        return ['defaults' => 'array', 'published_at' => 'immutable_datetime'];
    }
}
