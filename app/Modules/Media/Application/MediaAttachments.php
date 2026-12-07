<?php

namespace App\Modules\Media\Application;

use App\Modules\Catalog\Infrastructure\Template;
use App\Modules\Invitations\Infrastructure\Invitation;
use App\Modules\Media\Domain\MediaSlots;
use App\Modules\Media\Infrastructure\MediaAsset;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

final class MediaAttachments
{
    public function slots(Invitation|Template $owner): array
    {
        [$scope, $definitions] = $this->scope($owner);
        $rows = MediaAsset::query()->join($scope.'_media as link', 'link.media_asset_id', '=', 'media_assets.id')
            ->where('link.'.$scope.'_id', $owner->id)->where('media_assets.status', 'ready')
            ->orderBy('link.position')->get(['media_assets.*', 'link.slot']);
        $slots = array_fill_keys(array_keys($definitions), []);
        foreach ($rows as $row) {
            $slots[$row->slot][] = $row;
        }

        return $slots;
    }

    public function replace(Invitation|Template $owner, string $slot, array $publicIds, ?int $revision): Invitation|Template
    {
        [$scope, $definitions] = $this->scope($owner);
        abort_unless(isset($definitions[$slot]), 404);
        [$kind, $limit] = $definitions[$slot];
        if ($limit !== null && count($publicIds) > $limit) {
            throw ValidationException::withMessages(['assets' => 'This slot accepts one asset.']);
        }

        return DB::transaction(function () use ($owner, $slot, $publicIds, $revision, $scope, $kind): Invitation|Template {
            $current = $owner->newQuery()->lockForUpdate()->findOrFail($owner->id);
            if ($current instanceof Invitation) {
                abort_unless((int) $current->revision === $revision, 409, 'This invitation changed. Reopen it before saving.');
            }

            $assets = MediaAsset::query()->whereIn('public_id', $publicIds)->where('kind', $kind)->where('status', 'ready')
                ->orderBy('id')->lockForUpdate()->pluck('id', 'public_id');
            if ($assets->count() !== count($publicIds)) {
                throw ValidationException::withMessages(['assets' => 'Choose ready assets of the required type.']);
            }

            $table = $scope.'_media';
            $key = [$scope.'_id' => $current->id, 'slot' => $slot];
            DB::table($table)->where($key)->delete();
            if ($publicIds !== []) {
                DB::table($table)->insert(array_map(
                    fn (string $publicId, int $position) => $key + ['media_asset_id' => $assets[$publicId], 'position' => $position],
                    $publicIds, array_keys($publicIds),
                ));
            }

            if ($current instanceof Invitation) {
                $current->forceFill(['revision' => $revision + 1])->save();
            }

            return $current;
        });
    }

    public function guestUrl(Invitation $invitation, string $slot, MediaAsset $asset, string $variant, bool $preview = false): string
    {
        return $preview
            ? route('admin.media.show', ['asset' => $asset->public_id, 'variant' => $variant], false)
            : route('invitation.media', [
                'publicId' => $invitation->public_id, 'slot' => $slot, 'asset' => $asset->public_id, 'variant' => $variant,
            ], false);
    }

    private function scope(Invitation|Template $owner): array
    {
        return $owner instanceof Invitation ? ['invitation', MediaSlots::INVITATION] : ['template', MediaSlots::TEMPLATE];
    }
}
