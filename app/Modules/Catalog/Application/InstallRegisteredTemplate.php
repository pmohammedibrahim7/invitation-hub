<?php

namespace App\Modules\Catalog\Application;

use App\Modules\Catalog\Infrastructure\Category;
use App\Modules\Catalog\Infrastructure\Template;
use App\Modules\Catalog\Infrastructure\TemplateVersion;
use Illuminate\Support\Facades\DB;
use InvalidArgumentException;
use LogicException;

final readonly class InstallRegisteredTemplate
{
    public function __construct(private RendererRegistry $registry, private PublishTemplateVersion $publisher) {}

    public function handle(string $key): Template
    {
        $entry = $this->registry->entries()[$key] ?? null;
        $catalog = $entry['defaults']['catalog'] ?? null;
        if ($catalog === null || ! in_array($key, $this->registry->builtRenderers(), true)) {
            throw new InvalidArgumentException('Choose a built renderer with catalog metadata: '.$key);
        }
        return DB::transaction(function () use ($key, $entry, $catalog): Template {
            $categoryFields = ['name' => $catalog['category_name']];
            if (isset($catalog['parent_category_slug'])) {
                $categoryFields['parent_id'] = Category::query()->where('slug', $catalog['parent_category_slug'])->firstOrFail()->id;
            }
            $category = Category::query()->firstOrCreate(['slug' => $catalog['category_slug']], $categoryFields);
            $template = Template::query()->firstOrCreate(['slug' => $catalog['slug']], [
                'name' => $entry['name'], 'category_id' => $category->id, 'featured_order' => $catalog['featured_order'] ?? null,
                ...array_intersect_key($catalog, ['price_text' => true, 'list_price' => true]),
            ]);
            $version = TemplateVersion::query()->where('renderer_key', $key)->first();
            if ($version === null) {
                $this->publisher->handle($template->id, $key);
                $template->update(['active' => true]);
            } elseif ($version->template_id !== $template->id) {
                throw new LogicException('Renderer already belongs to another template: '.$key);
            }
            return $template;
        });
    }
}
