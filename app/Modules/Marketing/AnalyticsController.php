<?php

namespace App\Modules\Marketing;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

final class AnalyticsController
{
    private function report(Request $r): array
    {
        $d=$r->validate(['from'=>['nullable','date_format:Y-m-d'],'to'=>['nullable','date_format:Y-m-d']]);
        $to=\Carbon\CarbonImmutable::parse($d['to']??now(config('privacy.reporting_timezone'))->toDateString(),config('privacy.reporting_timezone'))->endOfDay();
        $from=\Carbon\CarbonImmutable::parse($d['from']??$to->subDays(29)->toDateString(),config('privacy.reporting_timezone'))->startOfDay();
        abort_if($from->greaterThan($to),422,'The end date must be on or after the start date.');
        abort_if($to->diffInDays($from,true)>365,422,'Choose a date range of at most 366 days.');
        $range=fn($table,$column='day')=>DB::table($table)->whereBetween($column,[$column==='day'?$from->toDateString():$from->utc(),$column==='day'?$to->toDateString():$to->utc()]);
        $data=['from'=>$from->toDateString(),'to'=>$to->toDateString(),'timezone'=>config('privacy.reporting_timezone'),
            'views'=>(int)$range('visit_totals')->sum('views'), 'visitor_days'=>$range('visitor_days')->count(),
            'daily'=>$range('visit_totals')->select('day')->selectRaw('SUM(views) as views')->groupBy('day')->orderBy('day')->get(),
            'pages'=>$range('visit_totals')->select('page')->selectRaw('SUM(views) as views')->groupBy('page')->orderByDesc('views')->get(),
            'interactions'=>$range('interaction_totals')->select('event')->selectRaw('SUM(total) as total')->groupBy('event')->orderByDesc('total')->get(),
            'top_templates'=>$range('interaction_totals')->leftJoin('templates','templates.id','=','interaction_totals.template_id')->select('interaction_totals.template_id','templates.name')->selectRaw('SUM(total) as total')->where('interaction_totals.template_id','>',0)->groupBy('interaction_totals.template_id','templates.name')->orderByDesc('total')->limit(20)->get(),
            'template_views' => $range('interaction_totals')
                ->leftJoin('templates', 'templates.id', '=', 'interaction_totals.template_id')
                ->where('interaction_totals.template_id', '>', 0)
                ->whereIn('event', ['design_view', 'preview_view'])
                ->select('interaction_totals.template_id', 'templates.name')
                ->selectRaw('SUM(CASE WHEN event = ? THEN total ELSE 0 END) AS detail_views', ['design_view'])
                ->selectRaw('SUM(CASE WHEN event = ? THEN total ELSE 0 END) AS preview_views', ['preview_view'])
                ->groupBy('interaction_totals.template_id', 'templates.name')
                ->orderByDesc('preview_views')->orderByDesc('detail_views')->orderBy('interaction_totals.template_id')->get(),
            'operations'=>[], 'notes'=>['Visits and interactions include consenting browsers only; administrator and personal invitation visits are excluded.','Visitor-days add daily browsers, so they are not unique people over the selected period. Daily browser identifiers are retained only 31 days; older ranges have partial visitor-day coverage.','Operational counts use retained records and may fall after privacy cleanup. Interactions are not completed orders or revenue.'],
        ];
        $daily=collect($data['daily'])->keyBy('day');$points=[];
        for($date=$from;$date->lessThanOrEqualTo($to);$date=$date->addDay()){$day=$date->toDateString();$points[]=['day'=>$day,'views'=>(int)($daily[$day]->views??0)];}
        $data['daily']=$points;
        $user=$r->user();
        if($user->hasPermission('invitations.view'))$data['operations']['invitations']=DB::table('invitations')->select('status')->selectRaw('COUNT(*) as total')->groupBy('status')->get();
        if($user->hasPermission('leads.view'))$data['operations']['leads']=$range('leads','created_at')->select('status')->selectRaw('COUNT(*) as total')->groupBy('status')->get();
        if($user->hasPermission('rsvp.view'))$data['operations']['rsvp']=['responses'=>$range('rsvp_responses','created_at')->count(),'attending'=>$range('rsvp_responses','created_at')->where('attending',true)->count(),'guests'=>(int)$range('rsvp_responses','created_at')->where('attending',true)->sum('guest_count')];
        if($user->hasPermission('media.view'))$data['operations']['media_summary']=['processed_variant_bytes'=>\App\Modules\Media\Infrastructure\MediaAsset::query()->select('id','variants')->lazyById(100)->sum(fn($asset)=>array_sum(array_map(fn($variant)=>(int)($variant['bytes']??0),$asset->variants??[])))];
        if($user->hasPermission('media.view'))$data['operations']['media']=DB::table('media_assets')->select('status')->selectRaw('COUNT(*) as total')->groupBy('status')->get();
        if($user->hasPermission('templates.view'))$data['operations']['catalog']=['templates'=>DB::table('templates')->whereNull('deleted_at')->count(),'enabled'=>DB::table('templates')->whereNull('deleted_at')->where('active',true)->count(),'unpriced'=>DB::table('templates')->whereNull('deleted_at')->where(fn($q)=>$q->whereNull('price_text')->orWhere('price_text',''))->count()];
        if($user->hasPermission('privacy.view'))$data['operations']['privacy']=['open_requests'=>DB::table('privacy_requests')->whereIn('status',['open','reviewing'])->count(),'pending_media_purges'=>DB::table('privacy_media_purges')->count()];
        return $data;
    }
    public function show(Request $r){return response()->json(['data'=>$this->report($r)])->header('Cache-Control','private, no-store');}
    public function export(Request $r)
    {
        $data=$this->report($r);
        return response()->streamDownload(function()use($data){$file=fopen('php://output','w');fputcsv($file,['date','page_views']);foreach($data['daily'] as $row)fputcsv($file,[$row['day'],(int)$row['views']]);fclose($file);},'analytics-'.$data['from'].'-'.$data['to'].'.csv',['Content-Type'=>'text/csv; charset=UTF-8','Cache-Control'=>'private, no-store']);
    }
}
