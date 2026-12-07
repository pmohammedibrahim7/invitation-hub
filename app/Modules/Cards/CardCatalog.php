<?php
namespace App\Modules\Cards;
use App\Modules\Catalog\Infrastructure\Category;
final class CardCatalog {
    public static function entries(): array {return json_decode(file_get_contents(resource_path('js/cards/designs.json')),true,512,JSON_THROW_ON_ERROR);}
    public static function defaultPrice(array $entry): string {
        if($entry['photo_card']??false)return '69';
        foreach($entry['sample']['blocks'] as $block)if(!empty($block['image_layout'])||!empty($block['image_id'])||!empty($block['photo_role']))return '69';
        return '50';
    }
    public static function install(): void {
        CatalogFormat::firstOrCreate(['key'=>'website'],['name'=>'Invitation Websites','kind'=>'website','active'=>true]);
        $format=CatalogFormat::firstOrCreate(['key'=>'card'],['name'=>'Invitation Cards','kind'=>'card','active'=>true]);
        foreach(self::entries() as $key=>$entry){$category=Category::firstOrCreate(['slug'=>$entry['category_slug']],['name'=>$entry['category_name']]);CardDesign::firstOrCreate(['renderer_key'=>$key],['price_text'=>self::defaultPrice($entry),'name'=>$entry['name'],'slug'=>$entry['slug'],'category_id'=>$category->id,'format_id'=>$format->id,'active'=>true]);}
    }
    public static function payload(CardDesign $design,bool $admin=false): array {
        $entry=self::entries()[$design->renderer_key]??null;abort_unless($entry,404);
        $base=\App\Modules\Marketing\WebsiteSettings::whatsappUrl();
        $message='Hi, I am interested in the invitation CARD: '.$design->name.' ('.$design->slug.").\n".route('site.card',['slug'=>$design->slug]);
        if(filled($design->price_text))$message.="\nPrice: ".\App\Modules\Catalog\Price::display($design->price_text);
        return ['id'=>$design->id,'name'=>$design->name,'slug'=>$design->slug,'renderer_key'=>$design->renderer_key,'category'=>$design->category->name,'category_slug'=>$design->category->slug,'category_id'=>$design->category_id,'format_id'=>$design->format_id,'format'=>$design->format->name,'format_key'=>$design->format->key,'price'=>\App\Modules\Catalog\Price::display($design->price_text),'price_text'=>$design->price_text,'active'=>$design->active,'available'=>$design->active&&$design->category->active&&$design->format->active,'sample'=>$entry['sample'],'order_url'=>$base?strtok($base,'?').'?text='.rawurlencode($message):null];
    }
}
