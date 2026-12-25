<?php

namespace App\Modules\Catalog\Infrastructure;

use App\Modules\Catalog\Price;
use App\Modules\Media\Infrastructure\MediaAsset;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

final class Template extends Model
{
    protected $fillable = ['category_id', 'name', 'slug', 'active', 'featured_order', 'showcase_url', 'price_text', 'list_price'];

    public function setPriceTextAttribute(?string $value):void
    {
        $value = trim($value ?? '');
        $amount = Price::amount($value);
        $this->attributes['price_text'] = $value === '' || ($amount !== null && $amount < 599) ? '599' : $value;
    }

    protected $appends = ['price_display', 'list_price_display'];

    public function getPriceDisplayAttribute(): string
    {
        return Price::display(trim($this->price_text??'')===''?'599':$this->price_text);
    }

    public function getListPriceDisplayAttribute(): ?string
    {
        $final = Price::amount($this->price_display);
        $list = $this->list_price ?? Price::defaultListPrice($final);

        return $final !== null && $list !== null && $list > $final ? '₹'.number_format($list) : null;
    }

    protected $attributes = ['active' => false,'price_text'=>'599'];

    protected function casts(): array
    {
        return ['active' => 'boolean', 'list_price' => 'integer'];
    }

    public function category(): BelongsTo
    {
        return $this->belongsTo(Category::class);
    }

    public function versions(): HasMany
    {
        return $this->hasMany(TemplateVersion::class);
    }

    public function latestVersion(): HasOne
    {
        return $this->hasOne(TemplateVersion::class)->ofMany('version', 'max');
    }

    public function scopeAvailableForCatalog(Builder $query): Builder
    {
        return $query->whereNull('templates.deleted_at')->where('templates.active', true)->whereHas('category',fn($q)=>$q->where('active',true)->whereDoesntHave('parent',fn($parent)=>$parent->where('active',false)))->whereHas('versions');
    }

    public function scopeInWebsiteCategory(Builder $query, int $id): Builder
    {
        return $query->where(fn ($q) => $q->where('category_id',$id)
            ->orWhereIn('category_id',Category::select('id')->where('parent_id',$id)));
    }

    public function artwork(): BelongsToMany
    {
        return $this->belongsToMany(MediaAsset::class, 'template_media')
            ->withPivot('slot')->where('media_assets.status', 'ready');
    }

    public function artworkUrl(string $slot, string $variant = 'main'): ?string
    {
        return $this->uploadedArtworkUrl($slot, $variant) ?? $this->builtInArtwork($variant);
    }

    public function shareArtwork(): ?string
    {
        return $this->uploadedArtworkUrl('preview', 'share')
            ?? $this->uploadedArtworkUrl('thumbnail', 'share')
            ?? $this->latestVersion?->shareArtwork();
    }

    private function uploadedArtworkUrl(string $slot, string $variant): ?string
    {
        $asset = $this->artwork->first(fn (MediaAsset $item) => $item->pivot->slot === $slot && isset($item->variants[$variant]));

        return $asset ? route('template.media', [
            'slug' => $this->slug, 'slot' => $slot, 'asset' => $asset->public_id, 'variant' => $variant,
        ], false) : null;
    }

    private function builtInArtwork(string $variant): ?string
    {
        if ($variant === 'share') return $this->latestVersion?->shareArtwork();
        $key = $this->latestVersion?->renderer_key;
        if (! is_string($key) || ! preg_match('/\A[a-z0-9-]+\z/', $key)) return null;
        if ($variant === 'thumb') {
            foreach (['webp', 'svg'] as $extension) {
                $cover = 'images/catalog-covers/'.$key.'.'.$extension;
                if (is_file(public_path($cover))) return '/'.$cover;
            }
        }
        foreach (['webp','jpg','png','svg'] as $extension) {
            $path = 'images/templates/'.$key.'.'.$extension;
            if (is_file(public_path($path))) return '/'.$path;
        }
        return null;
    }
}
