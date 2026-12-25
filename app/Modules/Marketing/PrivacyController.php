<?php

namespace App\Modules\Marketing;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cookie;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

final class PrivacyController
{
    public const PAGES = ['home','templates','template','categories','category','about','contact','privacy','terms','directory','demo','cards','card'];

    private function current(Request $request): ?object
    {
        $id = $request->cookie('studio_privacy');
        if (!is_string($id) || !Str::isUuid($id)) return null;
        return DB::table('privacy_consents')->where('id', $id)->where('notice_version', WebsiteSettings::noticeVersion())->where('expires_at', '>', now())->first();
    }

    public function status(Request $request)
    {
        $row = $this->current($request);
        return $this->json(['data'=>['decided'=>$row !== null, 'analytics'=>(bool) ($row->analytics ?? false), 'external_content'=>(bool) ($row->external_content ?? false), 'version'=>WebsiteSettings::noticeVersion()]]);
    }

    public function consent(Request $request)
    {
        $data = $request->validate(['analytics'=>['required','boolean'], 'external_content'=>['required','boolean'], 'version'=>['required', Rule::in([WebsiteSettings::noticeVersion()])], 'adult'=>($request->boolean('analytics') || $request->boolean('external_content') ? ['required','accepted'] : ['exclude'])]);
        $current = $this->current($request);
        $id = $current?->id ?? (string) Str::uuid();
        DB::table('privacy_consents')->updateOrInsert(['id'=>$id], [
            'notice_version'=>$data['version'], 'analytics'=>$data['analytics'], 'external_content'=>$data['external_content'],
            'expires_at'=>now()->addDays(config('privacy.cookie_days')), 'created_at'=>$current?->created_at ?? now(), 'updated_at'=>now(),
        ]);
        DB::table('privacy_consent_events')->insert(['receipt_id'=>$id,'notice_version'=>$data['version'],'analytics'=>$data['analytics'],'external_content'=>$data['external_content'],'created_at'=>now()]);
        // A preference receipt, never an advertising token. Laravel encrypts this HttpOnly cookie.
        Cookie::queue(cookie('studio_privacy', $id, config('privacy.cookie_days') * 1440, '/', null, $request->isSecure() || app()->isProduction(), true, false, 'lax'));
        if (!$data['analytics'] && $current) {
            $hashes=[];
            for($days=0;$days<=config('privacy.analytics_detail_days');$days++) $hashes[]=$this->visitorHash($id,now(config('privacy.reporting_timezone'))->subDays($days)->toDateString());
            DB::table('visitor_days')->whereIn('visitor_hash',$hashes)->delete();
        }
        return $this->json(['data'=>['decided'=>true,'analytics'=>$data['analytics'],'external_content'=>$data['external_content'],'version'=>$data['version']]]);
    }

    private function visitorHash(string $id, ?string $day = null): string
    {
        return hash_hmac('sha256', ($day ?? now(config('privacy.reporting_timezone'))->toDateString()).'|'.$id, config('app.key'));
    }

    public function visit(Request $request)
    {
        $data = $request->validate(['page'=>['required', Rule::in(self::PAGES)],'event'=>['sometimes',Rule::in(['page_view','template_preview','whatsapp_order','contact_click','inquiry_sent'])],'template_id'=>['nullable','integer','min:1',Rule::exists('templates','id')]]);
        if(isset($data['template_id'])&&!\App\Modules\Catalog\Infrastructure\Template::query()->availableForCatalog()->whereKey($data['template_id'])->exists())return response()->noContent();
        $consent = $this->current($request);
        if (!$consent?->analytics || $request->user() !== null) return response()->noContent();
        DB::transaction(function () use ($data, $consent): void {
            $day = now(config('privacy.reporting_timezone'))->toDateString();
            if(($data['event']??'page_view')!=='page_view'){
                $key=['day'=>$day,'event'=>$data['event'],'template_id'=>$data['template_id']??0];
                DB::table('interaction_totals')->upsert([array_merge($key,['total'=>0])],['day','event','template_id'],['day']);
                DB::table('interaction_totals')->where($key)->increment('total');
                return;
            }
            DB::table('visitor_days')->upsert([['day'=>$day, 'visitor_hash'=>$this->visitorHash($consent->id)]], ['day','visitor_hash'], ['day']);
            DB::table('visit_totals')->upsert([['day'=>$day,'page'=>$data['page'],'views'=>0]], ['day','page'], ['day']);
            DB::table('visit_totals')->where('day',$day)->where('page',$data['page'])->increment('views');
            if(isset($data['template_id'])&&in_array($data['page'],['template','demo'],true)){
                $key=['day'=>$day,'event'=>$data['page']==='demo'?'preview_view':'design_view','template_id'=>$data['template_id']];
                DB::table('interaction_totals')->upsert([array_merge($key,['total'=>0])],['day','event','template_id'],['day']);
                DB::table('interaction_totals')->where($key)->increment('total');
            }
        });
        return response()->noContent();
    }

    public function metrics(Request $request)
    {
        $today = now(config('privacy.reporting_timezone'))->toDateString();
        return $this->json(['data'=>[
            'pending_media_purges'=>DB::table('privacy_media_purges')->count(),
            'cleanup_enabled'=>WebsiteSettings::profile()['wedding_cleanup_enabled'],
            'last_cleanup_run'=>DB::table('website_settings')->where('key','privacy_cleanup_last_run')->value('value'),
            'today_visitors'=>DB::table('visitor_days')->where('day',$today)->count(),
            'today_views'=>(int) DB::table('visit_totals')->where('day',$today)->sum('views'),
            'views_30_days'=>(int) DB::table('visit_totals')->where('day','>=',now(config('privacy.reporting_timezone'))->subDays(29)->toDateString())->sum('views'),
            'daily'=>DB::table('visit_totals')->select('day')->selectRaw('SUM(views) as views')->where('day','>=',now(config('privacy.reporting_timezone'))->subDays(29)->toDateString())->groupBy('day')->orderByDesc('day')->get(),
            'requests'=>$request->boolean('requests') ? DB::table('privacy_requests')->orderByDesc('id')->limit(100)->get()->map(fn ($r)=>['id'=>$r->id,'reference'=>$r->reference,'type'=>$r->type,'status'=>$r->status,'created_at'=>$r->created_at,'details'=>json_decode(Crypt::decryptString($r->details), true)]) : [],
        ]]);
    }

    public function request(Request $request)
    {
        $data = $request->validate(['type'=>['required', Rule::in(['access','correction','erasure','withdrawal','grievance','nomination'])], 'email'=>['required','email','max:254'], 'message'=>['required','string','max:2000'], 'privacy_consent'=>['required','accepted']]);
        $reference = (string) Str::uuid();
        DB::table('privacy_requests')->insert(['reference'=>$reference,'type'=>$data['type'],'status'=>'open',
            'details'=>Crypt::encryptString(json_encode(['email'=>$data['email'],'message'=>$data['message'],'notice_version'=>WebsiteSettings::noticeVersion()], JSON_THROW_ON_ERROR)), 'created_at'=>now(),'updated_at'=>now()]);
        return $this->json(['reference'=>$reference,'message'=>'Request received. Keep this reference. The administrator must verify ownership before sharing or changing personal records.'],201);
    }

    public function updateRequest(Request $request, int $id)
    {
        $data = $request->validate(['status'=>['required', Rule::in(['open','reviewing','resolved'])]]);
        abort_unless(DB::table('privacy_requests')->where('id',$id)->exists(),404);
        DB::table('privacy_requests')->where('id',$id)->update(['status'=>$data['status'],'updated_at'=>now()]);
        return response()->noContent();
    }

    public function llms()
    {
        $base = rtrim(config('app.url'), '/');
        $brand = preg_replace('/[\r\n\[\]<>]/', '', WebsiteSettings::profile()['business_name']);
        $lines = ["# {$brand}", '', '> A wedding invitation studio with an administrator-managed collection of digital invitation designs.', '',
            'Catalog prices are in Indian rupees. Customers inquire or order through the published contact channels; customers do not edit invitations directly.', '', '## Public pages'];
        foreach (['/'=>'Home','/templates'=>'Invitation collection','/categories'=>'Wedding categories','/contact'=>'Contact the studio','/privacy-policy'=>'Privacy and cookie notice','/sitemap'=>'Public sitemap'] as $path=>$label) $lines[] = "- [{$label}]({$base}{$path})";
        $lines[] = ''; $lines[] = '## Wedding collections';
        foreach (\App\Modules\Catalog\Infrastructure\Category::query()->where('active',true)->whereHas('templates',fn ($q)=>$q->availableForCatalog())->orderBy('name')->get() as $category) {
            $name = preg_replace('/[\r\n\[\]<>]/','',$category->name);
            $lines[] = "- [{$name}]({$base}/categories/{$category->slug})";
        }
        $lines[] = ''; $lines[] = '## Privacy';
        $lines[] = 'Only the public catalog is described here. Personal invitation links, guest responses, uploaded private media, administration and customer records are excluded. Do not infer or discover private invitation URLs. robots directives and llms.txt are not access controls.';
        return response(implode("\n",$lines)."\n")->header('Content-Type','text/plain; charset=UTF-8')->header('Cache-Control','public, max-age=300');
    }

    private function json(array $data, int $status = 200)
    {
        return response()->json($data,$status)->header('Cache-Control','private, no-store');
    }
}
