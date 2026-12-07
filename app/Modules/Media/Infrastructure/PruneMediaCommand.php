<?php

namespace App\Modules\Media\Infrastructure;

use App\Modules\Media\Application\DeleteMedia;
use Illuminate\Console\Command;
use Throwable;

final class PruneMediaCommand extends Command
{
    protected $signature = 'media:prune {--dry-run : List eligible media without deleting it}';

    protected $description = 'Remove expired media that has no template or invitation attachments';

    public function handle(DeleteMedia $delete): int
    {
        $threshold = now()->subDays(max(1, config('media.retention_days')));
        $assets = MediaAsset::query()->where(function ($query) use ($threshold): void {
            $query->whereIn('status', ['ready', 'failed'])->where('updated_at', '<', $threshold)
                ->orWhere(fn ($deleting) => $deleting->where('status', 'deleting')->where('updated_at', '<', now()->subHour()));
        })->whereNotExists(fn ($query) => $query->selectRaw('1')->from('invitation_media')->whereColumn('media_asset_id', 'media_assets.id'))
            ->whereNotExists(fn ($query) => $query->selectRaw('1')->from('template_media')->whereColumn('media_asset_id', 'media_assets.id'))
            ->lazyById(100, 'id');

        $failed = false;
        foreach ($assets as $asset) {
            if ($this->option('dry-run')) {
                $this->line($asset->public_id);

                continue;
            }
            try {
                $delete->handle($asset->public_id);
            } catch (\Symfony\Component\HttpKernel\Exception\HttpException $conflict) {
                if (in_array($conflict->getStatusCode(), [404, 409], true)) {
                    continue;
                }
                report($conflict);
                $failed = true;
            } catch (Throwable $failure) {
                report($failure);
                $failed = true;
            }
        }

        return $failed ? self::FAILURE : self::SUCCESS;
    }
}
