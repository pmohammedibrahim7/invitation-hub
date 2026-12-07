<?php

namespace App\Modules\Marketing;

use Illuminate\Support\Facades\DB;

final class SiteDesign
{
    public static function defaults(): array
    {
        return json_decode(file_get_contents(resource_path('js/public/site-design.json')), true, flags: JSON_THROW_ON_ERROR);
    }

    public static function values(): array
    {
        $saved = DB::table('website_settings')->where('key', 'site_design')->value('value');
        return array_replace(self::defaults(), json_decode($saved ?? '{}', true, flags: JSON_THROW_ON_ERROR));
    }

    public static function rules(): array
    {
        $rules = ['site_design'=>['sometimes','array:'.implode(',',array_keys(self::defaults()))]];
        foreach (self::defaults() as $key => $default) {
            if ($key === 'navigation_links') {
                $rules['site_design.navigation_links'] = ['sometimes','array','list','max:30'];
                $rules['site_design.navigation_links.*'] = ['array:label,href'];
                $rules['site_design.navigation_links.*.label'] = ['required','string','max:80'];
                $rules['site_design.navigation_links.*.href'] = ['required','string','max:500','regex:~\A/(?!/)[^\s\x00-\x1f\x7f\\\\]*\z~u'];
                continue;
            }
            $limits = is_bool($default) ? ['boolean'] : ['nullable','string','max:1000'];
            if (str_starts_with($key, 'theme_') && is_string($default)) {
                $limits = ['required','regex:/\A#[0-9a-fA-F]{6}\z/'];
            } elseif (str_ends_with($key, '_url') || str_contains($key, '_image_') || $key === 'navigation_logo') {
                $limits[] = 'regex:~\A(?:/(?!/)|https://|#)[^\x00-\x20\\\\]+\z~';
            }
            $rules['site_design.'.$key] = ['sometimes', ...$limits];
        }
        return $rules;
    }
}
