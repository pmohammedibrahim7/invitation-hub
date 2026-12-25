<?php

namespace App\Modules\Marketing;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

final class WebsiteSettings
{
    public static function whatsapp(): string
    {
        $setting = DB::table('website_settings')->where('key', 'whatsapp')->first();

        return (string) ($setting ? $setting->value : config('marketing.whatsapp'));
    }

    public static function profile(): array
    {
        $values=DB::table('website_settings')->whereIn('key',['business_name','business_place','business_phone','business_email','privacy_email','privacy_policy','terms_policy','wedding_cleanup_enabled','meta_pixel_id'])->pluck('value','key');
        return [
            'business_name'=>$values['business_name'] ?? config('app.name'), 'business_place'=>$values['business_place'] ?? '',
            'business_phone'=>$values['business_phone'] ?? '', 'business_email'=>$values['business_email'] ?? config('marketing.email') ?? '',
            'privacy_email'=>($values['privacy_email'] ?? '') ?: (($values['business_email'] ?? '') ?: (config('marketing.email') ?? '')),
            'privacy_policy'=>$values['privacy_policy'] ?? '', 'terms_policy'=>$values['terms_policy'] ?? '',
            'wedding_cleanup_enabled'=>($values['wedding_cleanup_enabled'] ?? '1') === '1',
            'meta_pixel_id'=>$values['meta_pixel_id'] ?? '',
        ];
    }

    public static function contactSettings(): array
    {
        if (request()->attributes->has('website.contact_settings')) return request()->attributes->get('website.contact_settings');
        $values=DB::table('website_settings')->whereIn('key',['whatsapp_message','whatsapp_template_message','instagram_dm_url'])->pluck('value','key');
        $settings = [
            'whatsapp_message'=>$values['whatsapp_message'] ?? 'Hi, I am interested in a digital invitation.',
            'whatsapp_template_message'=>$values['whatsapp_template_message'] ?? 'Hi, I’d like to order the {template_name} invitation.',
            'instagram_dm_url'=>$values['instagram_dm_url'] ?? '',
        ];
        request()->attributes->set('website.contact_settings',$settings);
        return $settings;
    }

    public static function instagramUrl(): ?string
    {
        $url=self::contactSettings()['instagram_dm_url'];
        return preg_match('~\Ahttps://(?:ig\.me/m/|(?:www\.)?instagram\.com/)[A-Za-z0-9_][A-Za-z0-9_.]{0,29}/?\z~D',$url) ? $url : null;
    }

    public static function noticeVersion(): string
    {
        return config('privacy.notice_version').'-'.substr(hash('sha256', json_encode([self::profile(),config('privacy.policy_revision')])),0,12);
    }

    public function show()
    {
        return response()->json(['data' => ['whatsapp' => self::whatsapp(), ...self::profile(), ...self::contactSettings(), 'site_design'=>SiteDesign::values()]])->header('Cache-Control','private, no-store');
    }

    public static function whatsappUrl(): ?string
    {
        $phone = preg_replace('/[ +.()-]/', '', self::whatsapp());
        return preg_match('/\A[1-9][0-9]{6,14}\z/', $phone) ? 'https://wa.me/'.$phone.'?text='.rawurlencode(self::contactSettings()['whatsapp_message']) : null;
    }

    public static function orderUrl(\App\Modules\Catalog\Infrastructure\Template $template, ?string $baseUrl): ?string
    {
        if ($baseUrl === null) { return null; }
        $preview=rtrim(config('app.url'), '/').route('site.demo', ['slug'=>$template->slug], false);
        $message=strtr(self::contactSettings()['whatsapp_template_message'],[
            '{template_name}'=>$template->name,'{template_slug}'=>$template->slug,
            '{price}'=>$template->price_display,'{preview_url}'=>$preview,
        ]);
        // Always retain an unambiguous design reference even when the greeting is customised.
        $message .= "\nDesign: {$template->name} ({$template->slug})";
        if (filled($template->price_text)) { $message .= "\nPrice: {$template->price_display}"; }
        if (! str_contains($message, $preview)) { $message .= "\nPreview: ".$preview; }
        return strtok($baseUrl,'?').'?text='.rawurlencode($message);
    }

    public function update(Request $request)
    {
        // Accept either the Pixel ID or Meta's standard browser snippet, but
        // persist only the validated numeric ID. Never evaluate pasted code.
        $pixelInput=$request->input('meta_pixel_id');
        if(is_string($pixelInput)){
            $pixelInput=trim($pixelInput);
            if($pixelInput!==''&&!preg_match('/\A[0-9]{5,20}\z/',$pixelInput)&&preg_match('~fbq\s*\(\s*[\'\"]init[\'\"]\s*,\s*[\'\"]([0-9]{5,20})[\'\"]\s*\)~i',$pixelInput,$match)){
                $request->merge(['meta_pixel_id'=>$match[1]]);
            }
        }
        $data = $request->validate([
            ...SiteDesign::rules(),
            'business_name'=>['sometimes','required','string','max:160'], 'business_place'=>['sometimes','nullable','string','max:500'],
            'business_phone'=>['sometimes','nullable','string','max:30','regex:/\A\+?[0-9][0-9 .()-]{5,28}\z/'],
            'business_email'=>['sometimes','nullable','email','max:254'], 'privacy_email'=>['sometimes','nullable','email','max:254'],
            'privacy_policy'=>['sometimes','nullable','string','max:15000'], 'terms_policy'=>['sometimes','nullable','string','max:15000'],
            'wedding_cleanup_enabled'=>['sometimes','boolean'],
            'meta_pixel_id'=>['sometimes','nullable','string','max:3000','regex:/\A[0-9]{5,20}\z/'],
            'whatsapp_message'=>['sometimes','required','string','max:1000'],
            'whatsapp_template_message'=>['sometimes','required','string','max:1000'],
            'instagram_dm_url'=>['sometimes','nullable','string','max:100','regex:~\Ahttps://(?:ig\.me/m/|(?:www\.)?instagram\.com/)[A-Za-z0-9_][A-Za-z0-9_.]{0,29}/?\z~D'],
            'whatsapp' => ['sometimes', 'nullable', 'string', 'max:30', 'regex:/\A\+?[1-9][0-9 .()-]{6,28}\z/']]);
        foreach (ConfigurationController::FIELDS as $section => $fields) {
            if (array_intersect($fields, array_keys($data)) !== []) {
                abort_unless($request->user()?->hasPermission($section.'.manage'), 403, 'Your role cannot change '.$section.' settings.');
            }
        }

        if (array_key_exists('navigation_logo', $data['site_design'] ?? [])) {
            abort_unless($request->user()?->hasPermission('business.manage'), 403, 'Your role cannot change the business logo.');
        }

        if(array_key_exists('whatsapp',$data)){
        $phone = preg_replace('/[ +.()-]/', '', (string) $data['whatsapp']);
        if ($phone !== '' && ! preg_match('/\A[1-9][0-9]{6,14}\z/', $phone)) {
            throw \Illuminate\Validation\ValidationException::withMessages(['whatsapp' => 'Enter 7 to 15 digits, including the country code.']);
        }
        DB::table('website_settings')->updateOrInsert(['key' => 'whatsapp'], ['value' => $phone]);

        }

        if (isset($data['site_design'])) {
            $design = $data['site_design'];
            $defaults = SiteDesign::defaults();
            foreach ($design as $key => $value) {
                $design[$key] = is_bool($defaults[$key]) ? (bool) $value : ($value ?? '');
            }
            $design = array_replace(SiteDesign::values(), $design);
            DB::table('website_settings')->upsert([['key'=>'site_design','value'=>json_encode($design, JSON_THROW_ON_ERROR)]], ['key'], ['value']);
            unset($data['site_design']);
        }
        foreach ($data as $key=>$value) {
            if ($key !== 'whatsapp') DB::table('website_settings')->updateOrInsert(['key'=>$key],['value'=>$key==='wedding_cleanup_enabled' ? ($value ? '1':'0') : ($value ?? '')]);
        }
        $request->attributes->remove('website.contact_settings');
        return $this->show();
    }
}
