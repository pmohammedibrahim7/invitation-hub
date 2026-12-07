<?php

namespace App\Modules\Marketing;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

final class BusinessLogoController
{
    public function store(Request $request, BusinessLogo $logo, ?string $variant = null)
    {
        $request->validate(['logo'=>['required','file','image','mimes:png,jpg,jpeg,webp','max:2048','dimensions:min_width=16,min_height=16,max_width=4096,max_height=4096']]);

        return $this->save($logo->store($request->file('logo')->get()), $variant);
    }

    public function destroy(?string $variant = null)
    {
        return $this->save('', $variant);
    }

    private function save(string $url, ?string $variant)
    {
        if ($variant === 'light') {
            DB::table('website_settings')->upsert(
                [['key' => BusinessLogo::LIGHT_SETTING, 'value' => $url]],
                ['key'],
                ['value'],
            );

            return response()->json(['data' => ['light_logo_url' => $url]])->header('Cache-Control','private, no-store');
        }

        DB::transaction(function()use($url){
            $design=SiteDesign::values();$design['navigation_logo']=$url;
            DB::table('website_settings')->updateOrInsert(['key'=>'site_design'],['value'=>json_encode($design,JSON_THROW_ON_ERROR)]);
        });
        return response()->json(['data'=>['logo_url'=>$url]])->header('Cache-Control','private, no-store');
    }
}
