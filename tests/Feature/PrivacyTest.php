<?php

namespace Tests\Feature;

use App\Modules\Identity\Application\OperatorDetails;
use App\Modules\Identity\Application\ProvisionOperator;
use App\Modules\Identity\Infrastructure\User;
use App\Modules\Marketing\WebsiteSettings;
use App\Modules\Marketing\WeddingRetention;
use App\Modules\Invitations\Application\CreateInvitation;
use App\Modules\Catalog\Infrastructure\Template;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Foundation\Testing\TestCase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

final class PrivacyTest extends TestCase
{
    use RefreshDatabase;

    private function operator(): User
    {
        app(ProvisionOperator::class)->handle(new OperatorDetails('Privacy Operator','privacy@example.test','StrongPass1234'));
        $user=User::query()->sole();
        $user->forceFill(['two_factor_secret'=>encrypt('test-secret'),'two_factor_confirmed_at'=>now()])->save();
        $this->actingAs($user)->withSession(['identity.verified_factor'=>hash('sha256',$user->two_factor_secret)]);
        return $user;
    }

    public function test_preferences_fail_closed_and_statistics_require_explicit_adult_consent(): void
    {
        $this->getJson('/api/v1/privacy/preferences')->assertOk()->assertJsonPath('data.analytics',false)->assertJsonPath('data.external_content',false);
        $this->postJson('/api/v1/privacy/visit',['page'=>'home'])->assertNoContent();
        self::assertSame(0,DB::table('visit_totals')->count());
        $version=WebsiteSettings::noticeVersion();
        $this->putJson('/api/v1/privacy/preferences',['version'=>$version,'analytics'=>true,'external_content'=>false])->assertUnprocessable()->assertJsonValidationErrors('adult');
        $this->putJson('/api/v1/privacy/preferences',['version'=>$version,'analytics'=>true,'external_content'=>false,'adult'=>true])->assertOk()->assertCookie('studio_privacy');
        $receipt=DB::table('privacy_consents')->sole();
        $this->withCredentials()->withCookie('studio_privacy',$receipt->id);
        $this->postJson('/api/v1/privacy/visit',['page'=>'home'])->assertNoContent();
        $this->postJson('/api/v1/privacy/visit',['page'=>'templates'])->assertNoContent();
        self::assertSame(1,DB::table('visitor_days')->count());
        self::assertSame(2,(int)DB::table('visit_totals')->sum('views'));
        $this->postJson('/api/v1/privacy/visit',['page'=>'/invite/'.str_repeat('a',32)])->assertUnprocessable();
        $this->putJson('/api/v1/privacy/preferences',['version'=>$version,'analytics'=>false,'external_content'=>false])->assertOk();
        $this->postJson('/api/v1/privacy/visit',['page'=>'home'])->assertNoContent();
        self::assertSame(2,(int)DB::table('visit_totals')->sum('views'));
        self::assertSame(0,DB::table('visitor_days')->count());
        self::assertSame(2,DB::table('privacy_consent_events')->count());
        self::assertSame(['id','day','visitor_hash'],\Illuminate\Support\Facades\Schema::getColumnListing('visitor_days'));
        $this->getJson('/api/v1/admin/privacy/metrics')->assertUnauthorized();
    }

    public function test_business_policy_editing_updates_public_seo_and_invalidates_old_notice_versions(): void
    {
        $this->withoutVite();$this->operator();$version=WebsiteSettings::noticeVersion();
        $this->putJson('/api/v1/admin/website',['whatsapp'=>'919999988888','business_name'=>'Our Wedding Studio','business_place'=>'Chennai, Tamil Nadu','business_phone'=>'+919999988888','business_email'=>'hello@example.test','privacy_email'=>'privacy@example.test','privacy_policy'=>'Our policy <script>alert(1)</script>','terms_policy'=>'Our custom terms','wedding_cleanup_enabled'=>true])->assertOk();
        self::assertNotSame($version,WebsiteSettings::noticeVersion());
        $this->get('/')->assertOk()->assertSee('property="og:site_name" content="Our Wedding Studio"',false)->assertSee('property="og:image"',false);
        $this->get('/contact')->assertOk()->assertSee('Chennai, Tamil Nadu')->assertSee('hello@example.test');
        $this->get('/privacy-policy')->assertOk()->assertSee('privacy@example.test')->assertSee('Our policy')->assertDontSee('<script>alert(1)</script>',false);
        $this->get('/terms-and-conditions')->assertOk()->assertSee('Our custom terms');
        $this->get('/llms.txt')->assertOk()->assertHeader('Content-Type','text/plain; charset=UTF-8')->assertSee('# Our Wedding Studio');
        $this->putJson('/api/v1/privacy/preferences',['version'=>$version,'analytics'=>false,'external_content'=>false])->assertUnprocessable();
        $this->getJson('/api/v1/admin/privacy/metrics')->assertOk()->assertJsonPath('data.today_visitors',0);
    }

    public function test_privacy_requests_are_encrypted_and_can_only_be_managed_by_admin(): void
    {
        $this->postJson('/api/v1/privacy/requests',['type'=>'erasure','email'=>'guest@example.test','message'=>'Please remove my response.'])->assertUnprocessable();
        $result=$this->postJson('/api/v1/privacy/requests',['type'=>'erasure','email'=>'guest@example.test','message'=>'Please remove my response.','privacy_consent'=>true])->assertCreated();
        self::assertTrue(Str::isUuid($result->json('reference')));
        $ticket=DB::table('privacy_requests')->sole();
        self::assertStringNotContainsString('guest@example.test',$ticket->details);
        $this->putJson('/api/v1/admin/privacy/requests/'.$ticket->id,['status'=>'resolved'])->assertUnauthorized();
        $this->operator();
        $this->getJson('/api/v1/admin/privacy/metrics?requests=1')->assertOk()->assertJsonPath('data.requests.0.details.email','guest@example.test');
        $this->putJson('/api/v1/admin/privacy/requests/'.$ticket->id,['status'=>'reviewing'])->assertNoContent();
        $this->assertDatabaseHas('privacy_requests',['id'=>$ticket->id,'status'=>'reviewing']);
    }

    public function test_public_inquiries_require_purpose_consent_and_record_the_notice_version(): void
    {
        $this->postJson('/api/v1/inquiries',['name'=>'Guest','email'=>'guest@example.test'])->assertUnprocessable()->assertJsonValidationErrors('privacy_consent');
        $this->postJson('/api/v1/inquiries',['name'=>'Guest','email'=>'guest@example.test','message'=>'Please contact me about an invitation.','privacy_consent'=>true])->assertCreated();
        $this->assertDatabaseHas('leads',['email'=>'guest@example.test','privacy_notice_version'=>WebsiteSettings::noticeVersion()]);
        $this->operator();
        $lead=$this->getJson('/api/v1/admin/leads?status=new')->assertOk()->assertJsonPath('data.0.name','Guest')->assertJsonPath('data.0.status','new')->json('data.0.id');
        $this->getJson('/api/v1/admin/leads/'.$lead)->assertOk()->assertJsonPath('data.email','guest@example.test')->assertJsonPath('data.message','Please contact me about an invitation.');
    }

    public function test_cleanup_waits_for_final_event_day_and_preserves_holds_and_shared_media(): void
    {
        $this->withoutVite();$user=$this->operator();
        $this->artisan('catalog:install-templates',['keys'=>['garden-muslim-v1']])->assertSuccessful();
        $version=Template::query()->sole()->latestVersion;
        $content=['groom'=>'Groom','bride'=>'Bride','wedding_date'=>'2026-11-10','timezone'=>'Asia/Kolkata','sections'=>[['id'=>(string)Str::uuid(),'type'=>'event','version'=>1,'payload'=>['title'=>'Valima','date'=>'2026-11-12']]]];
        $expired=app(CreateInvitation::class)->handle($user->id,$version->id,$content);
        $held=app(CreateInvitation::class)->handle($user->id,$version->id,$content+['retention_hold'=>true,'retention_hold_reason'=>'Documented retention obligation']);
        $held->forceFill(['status'=>'published'])->save();
        DB::table('rsvp_responses')->insert(['invitation_id'=>$expired->id,'submission_token'=>str_repeat('a',32),'guest_name'=>'Private Guest','attending'=>true,'guest_count'=>1,'created_at'=>now()]);
        DB::table('leads')->insert(['name'=>'Private Customer','email'=>'customer@example.test','status'=>'converted','revision'=>1,'converted_invitation_id'=>$expired->id,'wedding_date'=>'2026-11-10','created_at'=>now(),'updated_at'=>now()]);
        Storage::fake('media-local');config(['media.disk'=>'media-local']);
        $ids=[];
        foreach (['only','shared'] as $name) {
            $publicId=bin2hex(random_bytes(16));
            $id=DB::table('media_assets')->insertGetId(['public_id'=>$publicId,'label'=>$name,'kind'=>'image','source_mime'=>'image/jpeg','status'=>'ready','created_at'=>now(),'updated_at'=>now()]);
            Storage::disk('media-local')->put('media/'.$publicId.'/main','test bytes');
            DB::table('invitation_media')->insert(['invitation_id'=>$expired->id,'media_asset_id'=>$id,'slot'=>'gallery','position'=>count($ids)]);
            $ids[$name]=[$id,$publicId];
        }
        DB::table('invitation_media')->insert(['invitation_id'=>$held->id,'media_asset_id'=>$ids['shared'][0],'slot'=>'gallery','position'=>0]);
        $this->travelTo(\Carbon\CarbonImmutable::parse('2027-02-12 23:59:58','Asia/Kolkata'));
        self::assertSame(0,app(WeddingRetention::class)->run(true)['invitations']);
        $this->travelTo(\Carbon\CarbonImmutable::parse('2027-02-13 00:00:01','Asia/Kolkata'));
        self::assertSame(1,app(WeddingRetention::class)->run(true)['invitations']);
        $this->assertDatabaseHas('invitations',['id'=>$expired->id]);
        $counts=app(WeddingRetention::class)->run();
        self::assertSame(1,$counts['invitations']);self::assertSame(1,$counts['media']);
        $this->assertDatabaseMissing('invitations',['id'=>$expired->id]);
        $this->assertDatabaseHas('invitations',['id'=>$held->id,'status'=>'disabled']);
        $this->assertDatabaseCount('rsvp_responses',0);$this->assertDatabaseCount('leads',0);
        Storage::disk('media-local')->assertMissing('media/'.$ids['only'][1].'/main');
        Storage::disk('media-local')->assertExists('media/'.$ids['shared'][1].'/main');
        self::assertSame(0,app(WeddingRetention::class)->run()['invitations']);
        self::assertNull(app(WeddingRetention::class)->expires(['wedding_date'=>'2026-99-99']));
        $this->travelBack();
    }
    public function test_cleanup_keeps_a_lead_until_its_last_invitation_expires(): void
    {
        $user = $this->operator();
        $this->artisan('catalog:install-templates', ['keys'=>['garden-muslim-v1']])->assertSuccessful();
        $version = Template::query()->sole()->latestVersion;
        $lead = \App\Modules\Leads\Infrastructure\Lead::create([
            'name'=>'Linked lead','email'=>'sample@example.test','wedding_date'=>'2026-10-01',
        ]);
        $creator = app(CreateInvitation::class);
        $content = ['bride'=>'Amara','groom'=>'Julian','timezone'=>'Asia/Kolkata','sections'=>[]];
        $first = $creator->handle($user->id,$version->id,$content + ['wedding_date'=>'2026-10-01'],$lead->id);
        $second = $creator->handle($user->id,$version->id,$content + ['wedding_date'=>'2026-11-01'],$lead->id,reuseConversion:false);

        $this->travelTo(\Carbon\CarbonImmutable::parse('2027-01-02 12:00','Asia/Kolkata'));
        self::assertSame(0, app(WeddingRetention::class)->run()['inquiries']);
        $this->assertDatabaseMissing('invitations',['id'=>$first->id]);
        $this->assertDatabaseHas('invitations',['id'=>$second->id,'lead_id'=>$lead->id]);
        $this->assertDatabaseHas('leads',['id'=>$lead->id]);

        $this->travelTo(\Carbon\CarbonImmutable::parse('2027-02-02 12:00','Asia/Kolkata'));
        self::assertSame(1, app(WeddingRetention::class)->run()['inquiries']);
        $this->assertDatabaseMissing('invitations',['id'=>$second->id]);
        $this->assertDatabaseMissing('leads',['id'=>$lead->id]);
        $this->travelBack();
    }

}
