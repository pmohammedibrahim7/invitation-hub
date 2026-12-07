<?php

namespace App\Modules\Catalog\Infrastructure;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

final class Category extends Model
{
    protected $fillable = ['name', 'slug','active','parent_id'];

    protected $attributes=['active'=>true];
    protected function casts(): array { return ['active'=>'boolean']; }

    public function parent()
    {
        return $this->belongsTo(self::class, 'parent_id');
    }

    public function children(): HasMany
    {
        return $this->hasMany(self::class, 'parent_id');
    }

    protected static function booted(): void
    {
        static::creating(function (self $category) {
            if (!array_key_exists('parent_id', $category->getAttributes()) &&
                in_array($category->slug, ['muslim-wedding','christian-weddings','hindu-weddings'], true)) {
                $parent = self::where('slug','wedding-invitation-websites')->value('id');
                if ($parent !== null) $category->parent_id = $parent;
            }
        });
    }

    public function templates(): HasMany
    {
        return $this->hasMany(Template::class);
    }
}
