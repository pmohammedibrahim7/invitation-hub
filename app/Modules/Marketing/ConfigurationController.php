<?php

namespace App\Modules\Marketing;

use Illuminate\Http\Request;

final class ConfigurationController
{
    public const FIELDS=[
        'business'=>['whatsapp','whatsapp_message','whatsapp_template_message','instagram_dm_url','business_name','business_place','business_phone','business_email','meta_pixel_id'],
        'privacy'=>['privacy_email','privacy_policy','terms_policy'],
        'maintenance'=>['wedding_cleanup_enabled'],
    ];
    public function show(Request $r,string $section)
    {
        abort_unless(isset(self::FIELDS[$section]),404);
        $branding = $section === 'business' ? [
            'logo_url' => SiteDesign::values()['navigation_logo'],
            'light_logo_url' => BusinessLogo::lightUrl(),
            'favicon_url' => BusinessFaviconController::url(),
        ] : [];

        return response()->json(['data'=>$branding+array_intersect_key(['whatsapp'=>WebsiteSettings::whatsapp(),...WebsiteSettings::profile(),...WebsiteSettings::contactSettings()],array_flip(self::FIELDS[$section]))])->header('Cache-Control','private, no-store');
    }
    public function update(Request $r,string $section)
    {
        abort_unless(isset(self::FIELDS[$section]),404);
        abort_if(array_diff(array_keys($r->all()),self::FIELDS[$section]),422,'Only fields from this settings section may be changed.');
        app(WebsiteSettings::class)->update($r);
        return $this->show($r,$section);
    }
}
