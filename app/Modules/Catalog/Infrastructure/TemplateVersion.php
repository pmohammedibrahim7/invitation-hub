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

    public function shareArtwork(): ?string
    {
        if (! preg_match('/\A[a-z0-9-]+\z/', (string) $this->renderer_key)) {
            return null;
        }

        foreach (['images/social-covers', 'images/templates', 'images/catalog-covers'] as $directory) {
            foreach (['jpg', 'png', 'webp'] as $extension) {
                $path = "{$directory}/{$this->renderer_key}.{$extension}";
                if (is_file(public_path($path))) {
                    return '/'.$path;
                }
            }
        }

        return null;
    }

    protected function casts(): array
    {
        return ['defaults' => 'array', 'published_at' => 'immutable_datetime'];
    }
}
