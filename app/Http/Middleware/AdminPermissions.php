<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

final class AdminPermissions
{
    public function handle(Request $request,Closure $next)
    {
        $required=$this->required($request);
        foreach($required as $permission)if(!$request->user()?->hasPermission($permission)){$this->audit($request,403);abort(403,'Your role does not allow this action.');}
        try{$response=$next($request);}catch(\Throwable $error){$this->audit($request,$error instanceof \Illuminate\Validation\ValidationException?422:(method_exists($error,'getStatusCode')?$error->getStatusCode():500));throw $error;}
        $this->audit($request,$response->getStatusCode());
        return $response;
    }

    private function audit(Request $r,int $status): void
    {
        if(!$r->is('api/v1/admin/*')||in_array($r->method(),['GET','HEAD','OPTIONS']))return;
        try{DB::table('admin_audit_events')->insert(['actor_id'=>$r->user()?->id,'action'=>$r->route()->uri(),'method'=>$r->method(),'status'=>$status,'changed_fields'=>json_encode(array_slice(array_values(array_filter(array_keys($r->except(['password','current_password','_token','token','code','recovery_code'])),fn($key)=>preg_match('/\A[a-z][a-z0-9_]{0,63}\z/',$key))),0,32)),'created_at'=>now()]);}catch(\Throwable $e){report($e);}
    }

    private function required(Request $r): array
    {
        $action=$r->route()->getActionName();
        if(!str_contains($action,'@')){
            if($r->is('api/v1/session'))return [];
            if($r->is('api/v1/admin/analytics*'))return [$r->is('*/export')?'analytics.export':'analytics.view'];
            if ($r->is(config('fortify.prefix'))) return ['dashboard.view'];
            if ($section = $r->route('section')) return [$section.'.view'];
            $part = $r->segment(2, '');
            $key=match($part){'seo'=>'seo.view','analytics'=>'analytics.view','audit'=>'audit.view','settings'=>'admin.access','website'=>'settings.manage','users','roles','permissions'=>'access.view','invitations'=>'invitations.view',default=>$part.'.view'};
            return [$key];
        }
        [$class,$method]=explode('@',$action);$class=class_basename($class);
        if($class==='CardController')return [match($method){'store'=>'cards.create','update'=>'cards.update','export'=>'cards.export','destroyDesign'=>'cards.delete','status','design','format'=>'cards.manage',default=>'cards.view'}];
        if($class==='SessionController')return [];
        if($class==='AccessController')return $method==='index'?[]:['access.manage'];
        if(in_array($class,['BusinessLogoController','BusinessFaviconController'],true))return ['business.manage'];
        if($class==='ConfigurationController')return [$r->route('section').'.'.($r->isMethod('GET')?'view':'manage')];
        if($class==='SeoSettings')return ['seo.'.($r->isMethod('GET')?'view':'manage')];
        if($class==='AnalyticsController')return [$method==='export'?'analytics.export':'analytics.view'];
        if($class==='AuditController')return ['audit.view'];
        if($class==='WebsiteSettings')return ['settings.manage'];
        if($class==='PrivacyController')return [$method==='metrics'&& !$r->boolean('requests')?'analytics.view':($r->isMethod('GET')?'privacy.view':'privacy.manage')];
        if($class==='CatalogController'){
            if(in_array($method,['categories','createCategory','updateCategory']))return [$method==='categories'?'categories.view':'categories.manage'];
            return [match($method){'createTemplate'=>'templates.create','destroyTemplate'=>'templates.delete','status','updateTemplate'=>'templates.update','publish'=>'templates.publish',default=>'templates.view'}];
        }
        if($class==='InvitationAdminController')return match($method){'destroy'=>['invitations.delete'],'store'=>['invitations.create'],'convert'=>['leads.convert','invitations.create'],'update','updateSections'=>['invitations.update'],'state'=>['invitations.publish'],'duplicate'=>['invitations.duplicate','invitations.create'],'responses'=>['rsvp.view'],default=>['invitations.view']};
        if($class==='PublicInvitationController')return ['invitations.view'];
        if($class==='LeadController')return [match($method){'store'=>'leads.create','update','updatePayment'=>'leads.update','destroy'=>'leads.delete',default=>'leads.view'}];
        if($class==='FeatureController')return array_values(array_filter([$r->isMethod('GET')?'features.view':'features.manage',str_starts_with($method,'set')&&$method!=='setGlobal'?($method==='setTemplate'?'templates.update':'invitations.update'):null]));
        if($class==='MediaDeliveryController')return ['media.view'];
        if($class==='MediaAdminController')return match($method){'upload','retry'=>['media.upload'],'destroy'=>['media.delete'],'replaceInvitation'=>['media.manage','invitations.update'],'replaceTemplate'=>['media.manage','templates.update'],default=>['media.view']};
        if($class==='TestimonialController')return [$r->isMethod('GET')?'testimonials.view':'testimonials.manage'];
        return ['__unmapped_admin_action__']; // New endpoints require an explicit access decision.
    }
}
