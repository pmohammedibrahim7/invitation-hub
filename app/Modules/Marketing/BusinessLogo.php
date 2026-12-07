<?php

namespace App\Modules\Marketing;

use GdImage;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\File;
use Illuminate\Validation\ValidationException;

final class BusinessLogo
{
    public const LIGHT_SETTING = 'navigation_light_logo';

    public static function lightUrl(): string
    {
        return (string) DB::table('website_settings')->where('key', self::LIGHT_SETTING)->value('value');
    }

    public function store(string $bytes): string
    {
        $info = @getimagesizefromstring($bytes);
        if (! $info || $info[0] * $info[1] > 16_000_000) {
            throw ValidationException::withMessages(['logo' => 'Choose an image up to 16 megapixels.']);
        }
        $source = @imagecreatefromstring($bytes);
        if ($source === false) {
            throw ValidationException::withMessages(['logo' => 'This image could not be decoded.']);
        }

        $ratio = min(1, 512 / max($info[0], $info[1]));
        $width = max(1, (int) round($info[0] * $ratio));
        $height = max(1, (int) round($info[1] * $ratio));
        $image = imagecreatetruecolor($width, $height);
        imagealphablending($image, false);
        imagefill($image, 0, 0, imagecolorallocatealpha($image, 0, 0, 0, 127));
        imagecopyresampled($image, $source, 0, 0, 0, 0, $width, $height, $info[0], $info[1]);

        $image = $this->trim($image);
        imagesavealpha($image, true);
        ob_start();
        $written = imagepng($image, null, 8);
        $encoded = ob_get_clean();
        if (! $written || ! is_string($encoded) || $encoded === '') {
            throw new \RuntimeException('The logo could not be encoded.');
        }

        $folder = public_path('images/branding');
        File::ensureDirectoryExists($folder, 0755);
        $name = hash('sha256', $encoded).'.png';
        File::replace($folder.'/'.$name, $encoded, 0644);

        return '/images/branding/'.$name;
    }

    public function trimCurrent(): bool
    {
        $settings = DB::table('website_settings')->where('key', 'site_design');
        $original = $settings->value('value');
        $design = json_decode($original ?? '{}', true, flags: JSON_THROW_ON_ERROR);
        $url = $design['navigation_logo'] ?? '';
        if (! is_string($url) || ! preg_match('~\A/images/branding/[a-f0-9]{64}\.png\z~', $url)) {
            return false;
        }

        $file = public_path(ltrim($url, '/'));
        if (! is_file($file) || is_link($file)) {
            throw new \RuntimeException('The saved business logo file could not be found.');
        }
        $updated = $this->store(File::get($file));
        if ($updated === $url) {
            return false;
        }

        $design['navigation_logo'] = $updated;

        return $settings->where('value', $original)->update(['value' => json_encode($design, JSON_THROW_ON_ERROR)]) === 1;
    }

    private function trim(GdImage $image): GdImage
    {
        $width = imagesx($image);
        $height = imagesy($image);
        $corners = [imagecolorat($image, 0, 0), imagecolorat($image, $width - 1, 0),
            imagecolorat($image, 0, $height - 1), imagecolorat($image, $width - 1, $height - 1)];
        $background = $corners[0];
        // Only trim a consistent outer background. Keep multicolour or photographic edges intact.
        foreach ($corners as $corner) {
            if (! $this->matchesBackground($corner, $background)) {
                return $image;
            }
        }

        $left = $width;
        $top = $height;
        $right = $bottom = -1;
        for ($y = 0; $y < $height; $y++) {
            for ($x = 0; $x < $width; $x++) {
                if (! $this->matchesBackground(imagecolorat($image, $x, $y), $background)) {
                    $left = min($left, $x);
                    $top = min($top, $y);
                    $right = max($right, $x);
                    $bottom = max($bottom, $y);
                }
            }
        }
        if ($right < $left || $bottom < $top) {
            return $image;
        }

        $padding = max(2, (int) ceil(max($right - $left + 1, $bottom - $top + 1) * 0.035));
        $left = max(0, $left - $padding);
        $top = max(0, $top - $padding);
        $right = min($width - 1, $right + $padding);
        $bottom = min($height - 1, $bottom + $padding);

        return imagecrop($image, ['x' => $left, 'y' => $top, 'width' => $right - $left + 1, 'height' => $bottom - $top + 1]) ?: $image;
    }

    private function matchesBackground(int $pixel, int $background): bool
    {
        $alpha = ($pixel >> 24) & 127;
        $backgroundAlpha = ($background >> 24) & 127;
        if ($backgroundAlpha >= 125) {
            return $alpha >= 125;
        }

        return abs($alpha - $backgroundAlpha) <= 2
            && abs((($pixel >> 16) & 255) - (($background >> 16) & 255)) <= 8
            && abs((($pixel >> 8) & 255) - (($background >> 8) & 255)) <= 8
            && abs(($pixel & 255) - ($background & 255)) <= 8;
    }
}
