<?php

namespace App\Modules\Marketing;

use App\Modules\Invitations\Infrastructure\Invitation;
use App\Modules\Media\Application\DeleteMedia;
use App\Modules\Media\Infrastructure\MediaAsset;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\DB;

final class WeddingRetention
{
    public function expires(array $content,bool $website=true): ?CarbonImmutable
    {
        try {
            $zone = $content['timezone'] ?? 'Asia/Kolkata';
            $dates = [$content['wedding_date'] ?? null];
            foreach ($content['sections'] ?? [] as $section) {
                if (in_array($section['type'] ?? '', ['event','nikah','walima','reception'], true) && ($section['enabled'] ?? true) !== false) $dates[] = $section['payload']['date'] ?? null;
            }
            $dates = array_values(array_filter($dates, fn ($date)=>is_string($date) && preg_match('/\A\d{4}-\d{2}-\d{2}\z/', $date)));
            if ($dates === []) return null;
            sort($dates);
            $final=end($dates);
            $parsed=CarbonImmutable::createFromFormat('!Y-m-d', $final, $zone);
            return $parsed->format('Y-m-d') === $final ? ($website?$parsed->endOfDay()->addMonthsNoOverflow(3):$parsed->endOfDay()->addDays(7)) : null;
        } catch (\Throwable) { return null; } // Invalid dates must never cause premature deletion.
    }

    public function run(bool $dryRun = false): array
    {
        $lock=\Illuminate\Support\Facades\Cache::lock('privacy:wedding-cleanup',600);
        if (!$lock->get()) throw new CleanupBusy('Wedding cleanup is already running.');
        try { return $this->purge($dryRun); } finally { $lock->release(); }
    }

    private function purge(bool $dryRun): array
    {
        $counts = ['cards'=>0,'invitations'=>0,'inquiries'=>0,'media'=>0,'held'=>0,'media_pending'=>0];
        if (!WebsiteSettings::profile()['wedding_cleanup_enabled']) return $counts;
        Invitation::query()->lazyById(100)->each(function (Invitation $invitation) use (&$counts, $dryRun): void {
            $expiry = $this->expires($invitation->content);
            if (!$expiry || $expiry->isFuture()) return;
            if ($invitation->content['retention_hold'] ?? false) {
                $counts['held']++;
                if (!$dryRun && $invitation->status === 'published') DB::table('invitations')->where('id',$invitation->id)->where('revision',$invitation->revision)->update(['status'=>'disabled','revision'=>$invitation->revision+1,'updated_at'=>now()]);
                return;
            }
            if ($dryRun) { $counts['invitations']++; return; }
            DB::transaction(function () use ($invitation, &$counts): void {
                // Lock the lead first, matching the order used when adding an invitation.
                $linkedLeads = DB::table('leads')
                    ->where(fn ($lead) => $lead->where('converted_invitation_id', $invitation->id)
                        ->orWhere('id', $invitation->lead_id))
                    ->orderBy('id')->lockForUpdate()->pluck('id');
                $current = Invitation::query()->whereKey($invitation->id)->lockForUpdate()->first();
                if (!$current || ($current->content['retention_hold'] ?? false)) return;
                $expiry = $this->expires($current->content);
                if (!$expiry || $expiry->isFuture()) return;
                foreach (DB::table('invitation_media')->where('invitation_id',$current->id)->pluck('media_asset_id') as $id) {
                    DB::table('privacy_media_purges')->upsert([['media_asset_id'=>$id,'created_at'=>now()]], ['media_asset_id'], ['media_asset_id']);
                }
                DB::table('rsvp_responses')->where('invitation_id',$current->id)->delete();
                DB::table('invitation_media')->where('invitation_id',$current->id)->delete();
                DB::table('invitation_features')->where('invitation_id',$current->id)->delete();
                DB::table('leads')->where('converted_invitation_id', $current->id)->update(['converted_invitation_id' => null]);
                $current->delete();
                $counts['inquiries'] += \App\Modules\Leads\Infrastructure\Lead::query()->whereKey($linkedLeads->all())
                    ->whereNull('converted_invitation_id')->whereDoesntHave('invitations')->delete();
                $counts['invitations']++;
            });
        });
        // Inquiry-only records have no event list; use their stated wedding date.
        $inquiryOnly = \App\Modules\Leads\Infrastructure\Lead::query()
            ->whereNull('converted_invitation_id')->whereDoesntHave('invitations')->whereNotNull('wedding_date');
        (clone $inquiryOnly)->orderBy('id')->lazyById(100)->each(function ($lead) use ($dryRun, &$counts, $inquiryOnly): void {
            $expiry=$this->expires(['wedding_date'=>$lead->wedding_date->toDateString()],false);
            if ($expiry && !$expiry->isFuture()) {
                if ($dryRun) $counts['inquiries']++;
                else $counts['inquiries'] += (clone $inquiryOnly)->whereKey($lead->id)->where('revision',$lead->revision)->delete();
            }
        });
        $cards=\App\Modules\Cards\CardDocument::where('expires_at','<=',now())->where('retention_hold',false);
        $counts['cards']=$cards->count();
        $counts['held']+=\App\Modules\Cards\CardDocument::where('expires_at','<=',now())->where('retention_hold',true)->count();
        if(!$dryRun)$cards->orderBy('id')->lazyById(100)->each(function($card){DB::transaction(function()use($card){$current=\App\Modules\Cards\CardDocument::whereKey($card->id)->lockForUpdate()->first();if(!$current||$current->retention_hold||$current->expires_at->isFuture())return;foreach(DB::table('card_media')->where('card_document_id',$current->id)->pluck('media_asset_id') as $id)DB::table('privacy_media_purges')->upsert([['media_asset_id'=>$id,'created_at'=>now()]],['media_asset_id'],['media_asset_id']);$current->delete();});});
        if ($dryRun) return $counts;
        $delete=app(DeleteMedia::class);
        foreach (DB::table('privacy_media_purges')->orderBy('id')->get() as $item) {
            $asset=MediaAsset::query()->find($item->media_asset_id);
            if (!$asset || $delete->referenced($asset->id)) { DB::table('privacy_media_purges')->where('id',$item->id)->delete(); continue; }
            try { $delete->handle($asset->public_id); DB::table('privacy_media_purges')->where('id',$item->id)->delete(); $counts['media']++; }
            catch (\Throwable $failure) { $counts['media_pending']++; report($failure); } // Durable queue retries storage failures next hour.
        }
        DB::table('website_settings')->updateOrInsert(['key'=>'privacy_cleanup_last_run'],['value'=>now()->toIso8601String()]);
        return $counts;
    }
}
