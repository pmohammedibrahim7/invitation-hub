<?php

namespace App\Modules\Media\Application;

use App\Modules\Media\Infrastructure\MediaAsset;
use App\Modules\Media\Infrastructure\MediaStorage;
use RuntimeException;
use Symfony\Component\Process\Process;

final class MediaProcessor
{
    public const TYPES = [
        'image/jpeg' => ['image', null],
        'image/png' => ['image', null],
        'image/webp' => ['image', null],
        'audio/mpeg' => ['audio', 'mp3'],
        'audio/wav' => ['audio', 'wav'],
        'audio/x-wav' => ['audio', 'wav'],
        'audio/mp4' => ['audio', 'mov'],
        'audio/ogg' => ['audio', 'ogg'],
        'video/mp4' => ['video', 'mov'],
        'video/quicktime' => ['video', 'mov'],
        'video/webm' => ['video', 'matroska'],
    ];

    public const MAX_BYTES = ['image' => 10 * 1024 * 1024, 'audio' => 24 * 1024 * 1024, 'video' => 48 * 1024 * 1024];

    public function __construct(private readonly MediaStorage $storage) {}

    public function process(MediaAsset $asset): array
    {
        $files = [];
        $temp = function () use (&$files): string {
            $path = tempnam(sys_get_temp_dir(), 'inv-media-');
            if ($path === false) {
                throw new RuntimeException('Unable to create a media work file.');
            }
            $files[] = $path;

            return $path;
        };

        try {
            $source = $temp();
            [$input] = $this->storage->open($asset->prefix().'/source');
            $output = fopen($source, 'wb');
            if ($output === false) {
                fclose($input);
                throw new RuntimeException('Unable to open media work file.');
            }
            try {
                $size = stream_copy_to_stream($input, $output, self::MAX_BYTES[$asset->kind] + 1);
            } finally {
                fclose($input);
                fclose($output);
            }
            if ($size === false || $size > self::MAX_BYTES[$asset->kind]) {
                throw new RuntimeException('Invalid media source size.');
            }

            $variants = [];
            $save = function (string $name, string $mime, string $path, array $extra = []) use ($asset, &$variants): void {
                clearstatcache(true, $path);
                $size = filesize($path);
                if ($size === false || $size === 0 || $size > 64 * 1024 * 1024) {
                    throw new RuntimeException('Invalid media output size.');
                }
                $this->storage->putFile($asset->prefix().'/'.$name, $path);
                $variants[$name] = ['mime' => $mime, 'bytes' => $size, 'sha256' => hash_file('sha256', $path)] + $extra;
            };

            if ($asset->kind === 'image') {
                $this->images($source, $asset->source_mime, $temp, $save);
            } else {
                $this->av($asset, $source, $temp, $save);
            }

            return $variants;
        } finally {
            foreach ($files as $path) {
                @unlink($path);
            }
        }
    }

    private function images(string $source, string $mime, callable $temp, callable $save): void
    {
        $info = @getimagesize($source);
        if ($info === false || $info['mime'] !== $mime || $info[0] < 1 || $info[1] < 1
            || max($info[0], $info[1]) > 8192 || $info[0] * $info[1] > 12000000) {
            throw new RuntimeException('Unsupported image dimensions or format.');
        }
        $image = @imagecreatefromstring(file_get_contents($source));
        if ($image === false) {
            throw new RuntimeException('Unable to decode image.');
        }
        if ($mime === 'image/jpeg' && function_exists('exif_read_data')) {
            $orientation = (int) (@exif_read_data($source)['Orientation'] ?? 1);
            if (in_array($orientation, [2, 4, 5, 7], true)) {
                imageflip($image, IMG_FLIP_HORIZONTAL);
            }
            $angle = match ($orientation) { 3, 4 => 180, 5, 8 => 90, 6, 7 => -90, default => 0 };
            if ($angle !== 0) {
                $image = imagerotate($image, $angle, 0) ?: throw new RuntimeException('Unable to orient image.');
            }
        }
        foreach (['thumb' => [480, true], 'main' => [1600, true], 'share' => [1200, false]] as $name => [$limit, $webp]) {
            $ratio = min(1, $limit / max(imagesx($image), imagesy($image)));
            $width = max(1, (int) round(imagesx($image) * $ratio));
            $height = max(1, (int) round(imagesy($image) * $ratio));
            $target = imagecreatetruecolor($width, $height);
            if ($target === false) {
                throw new RuntimeException('Unable to allocate image variant.');
            }
            if ($webp) {
                imagealphablending($target, false);
                imagesavealpha($target, true);
            } else {
                imagefilledrectangle($target, 0, 0, $width - 1, $height - 1, imagecolorallocate($target, 255, 255, 255));
            }
            $path = $temp();
            if (! imagecopyresampled($target, $image, 0, 0, 0, 0, $width, $height, imagesx($image), imagesy($image))) {
                throw new RuntimeException('Unable to resample image variant.');
            }
            if (! ($webp ? imagewebp($target, $path, 82) : imagejpeg($target, $path, 82))) {
                throw new RuntimeException('Unable to encode image variant.');
            }
            $save($name, $webp ? 'image/webp' : 'image/jpeg', $path, ['width' => $width, 'height' => $height]);
        }
    }

    private function av(MediaAsset $asset, string $source, callable $temp, callable $save): void
    {
        $format = self::TYPES[$asset->source_mime][1];
        $input = ['-protocol_whitelist', 'file,pipe', '-f', $format, '-i', $source];
        $probe = new Process([config('media.ffprobe'), '-v', 'error', ...$input,
            '-show_entries', 'format=duration:stream=index,codec_type,width,height:stream_disposition=attached_pic', '-of', 'json']);
        $probe->setTimeout(15)->mustRun();
        $metadata = json_decode($probe->getOutput(), true, 512, JSON_THROW_ON_ERROR);
        $duration = (float) ($metadata['format']['duration'] ?? 0);
        $streams = $metadata['streams'] ?? [];
        $match = array_values(array_filter($streams, fn (array $stream) =>
            $stream['codec_type'] === $asset->kind && ! ($stream['disposition']['attached_pic'] ?? false)
        ));
        $limit = $asset->kind === 'video' ? 180 : 600;
        if ($duration <= 0 || $duration > $limit || $match === []) {
            throw new RuntimeException('Invalid media stream or duration.');
        }

        $output = $temp();
        $map = ['-map', '0:'.$match[0]['index'], '-map_metadata', '-1', '-map_chapters', '-1', '-t', (string) $limit];
        if ($asset->kind === 'audio') {
            $this->ffmpeg([...$input, ...$map, '-vn', '-c:a', 'libmp3lame', '-b:a', '112k', '-ac', '2',
                '-id3v2_version', '0', '-f', 'mp3', $output]);
            $save('main', 'audio/mpeg', $output);

            return;
        }

        $width = (int) ($match[0]['width'] ?? 0);
        $height = (int) ($match[0]['height'] ?? 0);
        if (min($width, $height) < 2 || max($width, $height) > 4096 || $width * $height > 9000000) {
            throw new RuntimeException('Unsupported video dimensions.');
        }

        $scale = "scale=w='min(iw,1280)':h='min(ih,1280)':force_original_aspect_ratio=decrease:force_divisible_by=2";
        $this->ffmpeg([...$input, ...$map, '-map', '0:a:0?', '-vf', $scale.',fps=30', '-c:v', 'libx264',
            '-preset', 'fast', '-threads', '2', '-crf', '24', '-maxrate', '2200k', '-bufsize', '4400k', '-pix_fmt', 'yuv420p',
            '-c:a', 'aac', '-b:a', '112k', '-ac', '2', '-movflags', '+faststart', '-f', 'mp4', $output]);
        $save('main', 'video/mp4', $output);
        $poster = $temp();
        $this->ffmpeg(['-protocol_whitelist', 'file,pipe', '-f', 'mov', '-i', $output, '-frames:v', '1',
            '-vf', "scale=w='min(iw,480)':h=-2", '-c:v', 'libwebp', '-f', 'webp', $poster], 20);
        $save('poster', 'image/webp', $poster);
    }

    private function ffmpeg(array $arguments, int $timeout = 220): void
    {
        $process = new Process([config('media.ffmpeg'), '-v', 'error', '-nostdin', '-y', ...$arguments]);
        $process->setTimeout($timeout)->mustRun();
    }
}
