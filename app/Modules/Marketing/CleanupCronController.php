<?php

namespace App\Modules\Marketing;

use Illuminate\Http\Request;

final class CleanupCronController
{
    public function __invoke(Request $request, WeddingRetention $retention, PrivacyPruner $pruner)
    {
        if ($request->query() !== []) return response()->json(['message'=>'Use an Authorization header and JSON body; query parameters are not accepted.'],400);
        if (!$request->isJson()) return response()->json(['message'=>'Send application/json.'],415);
        if (strlen($request->getContent())>4096) return response()->json(['message'=>'Request body is too large.'],413);
        $data=$request->validate(['dry_run'=>['required','boolean']]);
        if (array_diff(array_keys($request->json()->all()), ['dry_run'])) return response()->json(['message'=>'Only dry_run may be supplied. Retention periods and legal holds cannot be overridden here.'],422);
        try {
            $dryRun=(bool)$data['dry_run'];
            $counts=$retention->run($dryRun);
            $pruned=$pruner->run($dryRun);
            return response()->json(['dry_run'=>$dryRun,'cleanup_enabled'=>WebsiteSettings::profile()['wedding_cleanup_enabled'], 'weddings'=>$counts,'privacy_records'=>$pruned,'retry_required'=>$counts['media_pending']>0],$counts['media_pending']>0 ? 503 : 200);
        } catch (CleanupBusy) {
            return response()->json(['message'=>'Wedding cleanup is already running. Retry later.'],409)->header('Retry-After','60');
        } catch (\Throwable $failure) {
            report($failure);
            return response()->json(['message'=>'Cleanup could not finish. Retry later and check protected server logs.'],503);
        }
    }
}
