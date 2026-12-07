<?php

namespace App\Modules\Marketing;

use Illuminate\Support\Facades\DB;

final class PrivacyPruner
{
    public function run(bool $dryRun = false): array
    {
        $queries=[
            'interactions'=>DB::table('interaction_totals')->where('day','<',now(config('privacy.reporting_timezone'))->subDays(config('privacy.analytics_aggregate_days'))->toDateString()),
            'admin_audit'=>DB::table('admin_audit_events')->where('created_at','<',now()->subDays(400)),
            'daily_identifiers'=>DB::table('visitor_days')->where('day','<',now(config('privacy.reporting_timezone'))->subDays(config('privacy.analytics_detail_days'))->toDateString()),
            'aggregate_rows'=>DB::table('visit_totals')->where('day','<',now(config('privacy.reporting_timezone'))->subDays(config('privacy.analytics_aggregate_days'))->toDateString()),
            'consent_receipts'=>DB::table('privacy_consents')->where('updated_at','<',now()->subDays(config('privacy.consent_retention_days'))),
            'consent_events'=>DB::table('privacy_consent_events')->where('created_at','<',now()->subDays(config('privacy.consent_retention_days'))),
        ];
        $counts=[];
        foreach ($queries as $name=>$query) $counts[$name]=$dryRun ? $query->count() : $query->delete();
        return $counts;
    }
}
