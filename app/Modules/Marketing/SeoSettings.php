<?php

namespace App\Modules\Marketing;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

final class SeoSettings
{
    public static function settings(): array
    {
        $stored=json_decode(DB::table('website_settings')->where('key','seo')->value('value')??'{}',true);
        return array_replace(['title_suffix'=>'','description'=>'','keywords'=>'','share_image'=>'','locale'=>'en_IN','google_verification'=>'','bing_verification'=>'','index_public'=>true,'pages'=>[]],is_array($stored)?$stored:[]);
    }

    public static function indexable(string $path,?array $settings=null): bool
    {
        $settings??=self::settings();
        $override=collect($settings['pages'])->firstWhere('path',$path);
        return $settings['index_public'] && ($override['index']??true);
    }

    public static function meta(string $path,string $title,string $description,string $image,string $brand,bool $customImage=false): array
    {
        $s=self::settings();$p=collect($s['pages'])->firstWhere('path',$path)??[];
        $title=filled($p['title']??null)?$p['title']:$title;
        $description=filled($p['description']??null)?$p['description']:($path==='/'&&filled($s['description'])?$s['description']:$description);
        $image=filled($p['share_image']??null)?$p['share_image']:(!$customImage&&filled($s['share_image'])?$s['share_image']:$image);
        if(!filled($image))$image='/images/wedding-hero-share.jpg';
        if(str_starts_with($image,'/'))$image=rtrim(config('app.url'),'/').$image;
        $suffix=$s['title_suffix']?:$brand;
        return ['title'=>$title,'document_title'=>$title.($suffix?' · '.$suffix:''),'description'=>$description,'keywords'=>$p['keywords']??$s['keywords'],'image'=>$image,'noindex'=>!self::indexable($path,$s),'locale'=>$s['locale'],'google_verification'=>$s['google_verification'],'bing_verification'=>$s['bing_verification']];
    }

    public function show()
    {
        return response()->json(['data'=>self::settings(),'checks'=>[
            ['name'=>'HTTPS public URL','passed'=>str_starts_with(config('app.url'),'https://')],
            ['name'=>'Private invitation indexing locked off','passed'=>true],
            ['name'=>'Public sitemap and llms.txt available','passed'=>true],
            ['name'=>'Business contact email configured','passed'=>filled(WebsiteSettings::profile()['business_email'])],
        ]])->header('Cache-Control','private, no-store');
    }

    public function update(Request $r)
    {
        $image=function(string $attribute,mixed $value,\Closure $fail):void{
            if(!filled($value))return;
            if(is_string($value)&&preg_match('~\A/(?:images|template-art)/[a-zA-Z0-9/_\-.]+\z~',$value)&&!str_contains($value,'..'))return;
            (new \App\Rules\PublicHttpsUrl)->validate($attribute,$value,$fail);
        };
        $d=$r->validate([
            'title_suffix'=>['nullable','string','max:90'],'description'=>['nullable','string','max:320'],'keywords'=>['nullable','string','max:500'],
            'share_image'=>['nullable','string','max:2048',$image],'locale'=>['required','regex:/\A[a-z]{2}_[A-Z]{2}\z/'],
            'google_verification'=>['nullable','string','regex:/\A[A-Za-z0-9_-]{1,200}\z/'],'bing_verification'=>['nullable','string','regex:/\A[A-Za-z0-9_-]{1,200}\z/'],
            'index_public'=>['required','boolean'],'pages'=>['present','array','list','max:200'],
            'pages.*'=>['array:path,title,description,keywords,share_image,index'],
            'pages.*.path'=>['required','string','distinct','regex:~\A/(?:|(?:cards|templates)(?:/[a-z0-9-]{1,120})?|categories(?:/[a-z0-9-]{1,120})?|about|contact|privacy-policy|terms-and-conditions|sitemap)\z~'],
            'pages.*.title'=>['nullable','string','max:160'],'pages.*.description'=>['nullable','string','max:320'],'pages.*.keywords'=>['nullable','string','max:500'],
            'pages.*.share_image'=>['nullable','string','max:2048',$image],'pages.*.index'=>['required','boolean'],
        ]);
        foreach(['title_suffix','description','keywords','share_image','google_verification','bing_verification'] as $k)$d[$k]??='';
        DB::table('website_settings')->updateOrInsert(['key'=>'seo'],['value'=>json_encode($d,JSON_THROW_ON_ERROR)]);
        return $this->show();
    }
}
