<?php

namespace App\Modules\Media\Application;

use App\Modules\Media\Infrastructure\MediaAsset;
use App\Modules\Media\Infrastructure\MediaStorage;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;
use Illuminate\Queue\Middleware\WithoutOverlapping;
use Throwable;

final class ProcessMedia implements ShouldQueue
{
    use Queueable;

    public int $tries = 4;

    public int $timeout = 300;

    public array $backoff = [15, 60, 120];

    public function __construct(public int $assetId)
    {
        $this->onQueue('media');
    }

    public function middleware(): array
    {
        return [(new WithoutOverlapping((string) $this->assetId))->releaseAfter(30)->expireAfter(360)];
    }

    public function handle(MediaProcessor $processor, MediaStorage $storage): void
    {
        $asset = MediaAsset::query()->find($this->assetId);
        if ($asset === null || ! in_array($asset->status, ['pending', 'ready'], true)) {
            return;
        }

        if ($asset->status === 'pending') {
            $asset->forceFill(['status' => 'ready', 'variants' => $processor->process($asset)])->save();
        }
        $storage->deleteSource($asset);
    }

    public function failed(?Throwable $failure): void
    {
        MediaAsset::query()->whereKey($this->assetId)->where('status', 'pending')->update(['status' => 'failed']);
    }
}
