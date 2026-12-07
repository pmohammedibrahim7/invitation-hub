<?php

namespace App\Modules\Marketing;

use App\Modules\Catalog\Infrastructure\Template;

final class PublicPage
{
    public static function make(string $page, array $data, array $meta): array
    {
        $whatsapp = WebsiteSettings::whatsappUrl();
        $enquiryTemplate = ($data['selectedCard'] ?? null) ? null : ($data['selected'] ?? $data['template'] ?? null);
        $card = static fn (Template $template) => [
            'id'=>$template->id, 'name'=>$template->name, 'slug'=>$template->slug,
            'category'=>$template->category->name, 'categorySlug'=>$template->category->slug,
            'image'=>$template->artworkUrl('thumbnail','thumb'),
            'price'=>$template->price_display,
            'listPrice'=>$template->list_price_display,
            'orderUrl'=>WebsiteSettings::orderUrl($template,$whatsapp),
            'showcaseUrl'=>$template->showcase_url,
        ];
        $parents = collect($data['categories'] ?? []);
        $children = collect($data['occasionChildren'] ?? []);
        $coverIds = $parents->concat($children)->pluck('cover_template_id')->filter()->unique();
        $covers = Template::query()->availableForCatalog()->with(['latestVersion', 'artwork'])
            ->whereIntegerInRaw('id', $coverIds)->get()->keyBy('id');
        $tile = static fn ($category) => [
            'id' => $category->id, 'name' => $category->name, 'slug' => $category->slug,
            'count' => $category->templates_count ?? 0,
            'image' => $covers->get($category->cover_template_id)?->artworkUrl('thumbnail', 'thumb'),
        ];
        $categories = $parents->map(fn ($category) => $tile($category) + [
            'children' => $children->where('parent_id', $category->id)->map($tile)->values()->all(),
        ])->values()->all();
        $templates=$data['featured'] ?? (isset($data['templates']) ? $data['templates']->getCollection() : collect());
        return $meta + [
            'siteDesign'=>SiteDesign::values(),
            'heroTemplate'=>isset($data['heroTemplate']) ? $card($data['heroTemplate']) : null,
            'lightLogo'=>BusinessLogo::lightUrl(),
            'availableOccasions'=>$data['availableOccasions'] ?? [],
            'cardsEnabled'=>\App\Modules\Cards\CardAvailability::enabled(),
            'cardReligions'=>$data['cardReligions']??[], 'cardDesigns'=>$data['cardDesigns']??[], 'cardDesign'=>$data['cardDesign']??null,'cardFormats'=>$data['cardFormats']??[], 'selectedCard'=>isset($data['selectedCard'])?['id'=>$data['selectedCard']->id,'name'=>$data['selectedCard']->name]:null,
            'testimonials'=>collect($data['testimonials']??[])->values()->all(),'sitemapLinks'=>$data['sitemapLinks']??[],
            'business'=>WebsiteSettings::profile(),'page'=>$page,'brand'=>WebsiteSettings::profile()['business_name'],'whatsapp'=>$enquiryTemplate ? WebsiteSettings::orderUrl($enquiryTemplate, $whatsapp) : $whatsapp,'instagram'=>WebsiteSettings::instagramUrl(),'categories'=>$categories,
            'templates'=>$templates->map($card)->values()->all(),
            'pagination'=>isset($data['templates']) ? ['page'=>$data['templates']->currentPage(),'last'=>$data['templates']->lastPage(),'total'=>$data['templates']->total()] : null,
            'category'=>$data['category']->name ?? null,
            'template'=>isset($data['template']) ? $card($data['template']) : null,
            'preview'=>$data['preview'] ?? null,
            'selected'=>isset($data['selected']) ? ['id'=>$data['selected']->id,'name'=>$data['selected']->name] : null,
            'copy'=>in_array($page,['about','privacy','terms'],true) ? view('marketing.info-copy',['testimonials'=>collect($data['testimonials']??[])->values()->all(),'sitemapLinks'=>$data['sitemapLinks']??[],
            'page'=>$page,'brand'=>WebsiteSettings::profile()['business_name']])->render() : null,
        ];
    }
}
