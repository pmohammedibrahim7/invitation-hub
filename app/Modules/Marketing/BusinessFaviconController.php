<?php

namespace App\Modules\Marketing;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

final class BusinessFaviconController
{
    private const KEY = 'business_favicon';

    public function store(Request $request)
    {
        $request->validate([
            'favicon' => ['required', 'file', 'image', 'mimes:png,jpg,jpeg,webp', 'max:1024',
                'dimensions:min_width=16,min_height=16,max_width=1024,max_height=1024'],
        ]);

        $bytes = $request->file('favicon')->get();
        $source = $bytes === false ? false : @imagecreatefromstring($bytes);
        if ($source === false) {
            throw ValidationException::withMessages(['favicon' => 'This image could not be decoded.']);
        }

        $size = 64;
        $ratio = $size / max(imagesx($source), imagesy($source));
        $width = max(1, (int) round(imagesx($source) * $ratio));
        $height = max(1, (int) round(imagesy($source) * $ratio));
        $icon = imagecreatetruecolor($size, $size);
        imagealphablending($icon, false);
        imagesavealpha($icon, true);
        imagefill($icon, 0, 0, imagecolorallocatealpha($icon, 0, 0, 0, 127));
        imagecopyresampled($icon, $source, intdiv($size - $width, 2), intdiv($size - $height, 2),
            0, 0, $width, $height, imagesx($source), imagesy($source));

        ob_start();
        $written = imagepng($icon);
        $png = ob_get_clean();
        abort_unless($written && is_string($png) && $png !== '', 500, 'The favicon could not be saved.');

        $encoded = base64_encode($png);
        DB::table('website_settings')->upsert([['key' => self::KEY, 'value' => $encoded]], ['key'], ['value']);

        return response()->json(['data' => ['favicon_url' => self::versionedUrl($encoded)]]);
    }

    public function destroy()
    {
        DB::table('website_settings')->where('key', self::KEY)->delete();

        return response()->json(['data' => ['favicon_url' => '']]);
    }

    public function show(Request $request)
    {
        $encoded = self::stored();
        $png = base64_decode($encoded, true);
        abort_if($png === false || $png === '', 404);

        $response = response($png, 200, ['Content-Type' => 'image/png', 'Cache-Control' => 'public, no-cache']);
        $response->setEtag(hash('sha256', $png));
        $response->isNotModified($request);

        return $response;
    }

    public static function url(): string
    {
        $encoded = self::stored();

        return $encoded === '' ? '' : self::versionedUrl($encoded);
    }

    private static function stored(): string
    {
        return (string) DB::table('website_settings')->where('key', self::KEY)->value('value');
    }

    private static function versionedUrl(string $encoded): string
    {
        return route('site.favicon', ['v' => hash('sha256', $encoded)], false);
    }
}
