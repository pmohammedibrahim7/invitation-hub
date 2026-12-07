<?php

namespace App\Modules\Media\Application;

use App\Modules\Media\Infrastructure\MediaAsset;
use App\Modules\Media\Infrastructure\MediaStorage;
use Illuminate\Support\Facades\DB;

final class DeleteMedia
{
    public function __construct(private readonly MediaStorage $storage) {}

    public function handle(string $publicId): void
    {
        $asset = DB::transaction(function () use ($publicId): MediaAsset {
            $asset = MediaAsset::query()->where('public_id', $publicId)->lockForUpdate()->firstOrFail();
            abort_if($asset->status === 'pending', 409, 'Wait for media processing to finish.');
            abort_if($this->referenced($asset->id), 409, 'Remove all attachments before deleting this media.');
            if ($asset->status !== 'deleting') {
                $asset->forceFill(['status' => 'deleting'])->save();
            }

            return $asset;
        });

        $this->storage->deleteAsset($asset);
        $asset->delete();
    }

    public function referenced(int $assetId): bool
    {
        return DB::table('card_media')->where('media_asset_id',$assetId)->exists()
            || DB::table('invitation_media')->where('media_asset_id', $assetId)->exists()
            || DB::table('template_media')->where('media_asset_id', $assetId)->exists();
    }
}
