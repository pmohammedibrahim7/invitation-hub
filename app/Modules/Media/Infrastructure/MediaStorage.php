<?php

namespace App\Modules\Media\Infrastructure;

use Illuminate\Filesystem\AwsS3V3Adapter;
use Illuminate\Support\Facades\Storage;
use RuntimeException;

final class MediaStorage
{
    private function validateKey(string $key): void
    {
        if(!preg_match('~\Amedia/[a-f0-9]{32}/(?:source|main|thumb|share|poster)\z~',$key))throw new RuntimeException('Invalid media storage key.');
    }

    public function putFile(string $key, string $localPath): void
    {
        $this->validateKey($key);
        $stream = fopen($localPath, 'rb');
        if ($stream === false) {
            throw new RuntimeException('Unable to open media input.');
        }

        try {
            $disk = Storage::disk(config('media.disk'));
            if ($disk instanceof AwsS3V3Adapter) {
                $disk->getClient()->putObject([
                    'Bucket' => $disk->getConfig()['bucket'],
                    'Key' => $disk->path($key),
                    'Body' => $stream,
                ]);
            } elseif (! $disk->put($key, $stream, ['visibility' => 'private'])) {
                throw new RuntimeException('Unable to store media.');
            }
        } finally {
            fclose($stream);
        }
    }

    public function open(string $key, int $offset = 0, ?int $end = null): array
    {
        $this->validateKey($key);
        $disk = Storage::disk(config('media.disk'));
        if ($disk instanceof AwsS3V3Adapter) {
            $request = [
                'Bucket' => $disk->getConfig()['bucket'],
                'Key' => $disk->path($key),
                '@http' => ['stream' => true],
            ];
            if ($offset > 0 || $end !== null) {
                $request['Range'] = 'bytes='.$offset.'-'.($end ?? '');
            }
            $object = $disk->getClient()->getObject($request);
            $stream = $object['Body']->detach();
            if (! is_resource($stream)) {
                throw new RuntimeException('Media object is unavailable.');
            }

            return [$stream, 0];
        }

        $stream = $disk->readStream($key);
        if (! is_resource($stream)) {
            throw new RuntimeException('Media object is unavailable.');
        }

        if ($offset > 0 && stream_get_meta_data($stream)['seekable'] && fseek($stream, $offset) === 0) {
            $offset = 0;
        }

        return [$stream, $offset];
    }

    public function deleteSource(MediaAsset $asset): void
    {
        if (! Storage::disk(config('media.disk'))->delete($asset->prefix().'/source')) {
            throw new RuntimeException('Unable to delete quarantined original.');
        }
    }

    public function deleteAsset(MediaAsset $asset): void
    {
        $this->validateKey($asset->prefix().'/source');
        $disk=Storage::disk(config('media.disk'));
        if ($disk instanceof \Illuminate\Filesystem\LocalFilesystemAdapter) {
            $root=rtrim(str_replace('\\','/',$disk->path('')), '/');
            $target=str_replace('\\','/',$disk->path($asset->prefix()));
            if (!str_starts_with($target, $root.'/media/')) throw new RuntimeException('Media deletion path is outside its storage root.');
        }
        if (! $disk->deleteDirectory($asset->prefix())) {
            throw new RuntimeException('Unable to remove media from storage.');
        }
    }
}
