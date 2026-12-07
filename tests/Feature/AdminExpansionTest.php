<?php

namespace Tests\Feature;

use App\Modules\Identity\Application\OperatorDetails;
use App\Modules\Identity\Application\ProvisionOperator;
use App\Modules\Identity\Infrastructure\Permission;
use App\Modules\Identity\Infrastructure\Role;
use App\Modules\Identity\Infrastructure\User;
use App\Modules\Marketing\SeoSettings;
use App\Modules\Marketing\WebsiteSettings;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Foundation\Testing\TestCase;
use Illuminate\Support\Facades\DB;

final class AdminExpansionTest extends TestCase
{
    use RefreshDatabase;

    private function authenticate(User $user): User
    {
        $user->forceFill(['two_factor_secret'=>encrypt('test-secret'),'two_factor_confirmed_at'=>now()])->save();
        $user->refresh();
        $this->actingAs($user)->withSession(['identity.verified_factor'=>hash('sha256',$user->two_factor_secret),'auth.password_confirmed_at'=>time()]);
        $this->withoutVite();
        return $user;
    }
    private function owner(): User
    {
        app(ProvisionOperator::class)->handle(new OperatorDetails('Owner','owner@example.test','StrongPass1234'));
        return $this->authenticate(User::query()->sole());
    }
    private function restricted(array $keys): User
    {
        $user=User::create(['name'=>'Restricted operator','email'=>'restricted@example.test','password'=>'StrongPass1234']);
        $role=Role::create(['key'=>'limited-test','name'=>'Limited test role']);
        $role->permissions()->sync(Permission::whereIn('key',['admin.access',...$keys])->pluck('id'));
        $user->roles()->attach($role);
        return $this->authenticate($user);
    }

    public function test_module_permissions_enforce_direct_requests_and_minimise_analytics_data(): void
    {
        $this->restricted(['dashboard.view','analytics.view','analytics.export']);
        $this->get('/admin/analytics')->assertOk();
        $access=$this->getJson('/api/v1/admin/access')->assertOk();
        $access->assertJsonPath('data.roles',[])->assertJsonPath('data.permissions',[]);
        $this->getJson('/api/v1/admin/analytics')->assertOk()->assertJsonPath('data.operations',[]);
        $this->get('/api/v1/admin/analytics/export')->assertOk()->assertHeader('Content-Type','text/csv; charset=UTF-8');
        foreach(['/api/v1/admin/leads','/api/v1/admin/invitations/1/responses','/api/v1/admin/seo','/api/v1/admin/privacy/metrics?requests=1','/api/v1/admin/audit'] as $path)$this->getJson($path)->assertForbidden();
        $this->putJson('/api/v1/admin/seo',['index_public'=>false])->assertForbidden();
        $this->postJson('/api/v1/admin/roles',['name'=>'Escalation'])->assertForbidden();
        $this->get('/admin/seo')->assertForbidden();
    }

    public function test_lead_reference_and_payment_status_are_independent_of_conversion(): void
    {
        $this->owner();
        $endpoint = '/api/v1/admin/leads';
        $fields = ['name' => 'Demo Lead', 'email' => 'lead@example.test', 'status' => 'new'];

        $this->postJson($endpoint, $fields + ['payment_status'=>'invalid'])
            ->assertUnprocessable()->assertJsonValidationErrors('payment_status');
        $lead = $this->postJson($endpoint, $fields + ['payment_status'=>'advance_paid'])
            ->assertCreated()->assertJsonPath('data.payment_status', 'advance_paid')->json('data');
        self::assertSame('IHL'.str_pad((string) $lead['id'], 6, '0', STR_PAD_LEFT), $lead['reference']);
        $this->getJson($endpoint.'?payment_status=not_paid')->assertJsonCount(0, 'data');
        $this->getJson($endpoint.'?payment_status=advance_paid')->assertJsonPath('data.0.reference', $lead['reference']);

        DB::table('leads')->where('id', $lead['id'])->update(['status'=>'converted']);
        $payment = $endpoint.'/'.$lead['id'].'/payment';
        $this->patchJson($payment, ['payment_status'=>'fully_paid','revision'=>1])->assertNoContent();
        $this->patchJson($payment, ['payment_status'=>'not_paid','revision'=>1])->assertConflict();
        $this->getJson($endpoint.'/'.$lead['id'])->assertJsonPath('data.status', 'converted')
            ->assertJsonPath('data.payment_status', 'fully_paid')->assertJsonPath('data.reference', $lead['reference']);

    }

    public function test_lead_payment_updates_require_update_permission(): void
    {
        $this->restricted(['leads.view']);
        $this->patchJson('/api/v1/admin/leads/1/payment', ['payment_status'=>'not_paid','revision'=>1])->assertForbidden();
    }

    public function test_one_lead_can_have_multiple_invitation_references(): void
    {
        $this->owner();
        $this->travelTo(\Carbon\CarbonImmutable::parse('2026-10-31 20:00:00', 'UTC'));
        $this->artisan('catalog:install-templates', ['keys'=>['garden-muslim-v1']])->assertSuccessful();
        $version = \App\Modules\Catalog\Infrastructure\Template::query()->sole()->latestVersion;
        $lead = \App\Modules\Leads\Infrastructure\Lead::create(['name'=>'Sample lead','email'=>'sample@example.test']);
        $payload = ['template_version_id'=>$version->id,'content'=>[
            'bride'=>'Amara','groom'=>'Julian','wedding_date'=>'2027-09-18','timezone'=>'Asia/Kolkata',
            'rsvp'=>['call'=>false,'whatsapp'=>false,'form'=>false],'sharing'=>['mode'=>'default'],
        ]];
        $leadEndpoint = '/api/v1/admin/leads/'.$lead->id;
        $first = $this->postJson($leadEndpoint.'/invitations',$payload)->assertCreated()
            ->assertJsonPath('data.lead_reference',$lead->reference)->json('data');
        $second = $this->postJson($leadEndpoint.'/invitations',$payload)->assertCreated()
            ->assertJsonPath('data.lead_reference',$lead->reference)->json('data');
        self::assertSame('NOV2026'.$first['id'], $first['reference']);
        self::assertSame('NOV2026'.$second['id'], $second['reference']);
        self::assertNotSame($first['reference'], $second['reference']);
        $this->getJson($leadEndpoint)->assertOk()->assertJsonCount(2,'data.invitations')
            ->assertJsonPath('data.invitations.0.reference',$second['reference']);
        $this->getJson('/api/v1/admin/invitations')->assertOk()->assertJsonPath('data.0.lead_reference',$lead->reference);
        $this->deleteJson('/api/v1/admin/invitations/'.$first['id'], ['revision'=>1])->assertNoContent();
        $this->getJson($leadEndpoint)->assertOk()->assertJsonCount(1,'data.invitations')
            ->assertJsonPath('data.invitations.0.reference',$second['reference']);
        $this->travelBack();
    }

    public function test_configuration_sections_have_independent_permissions_and_field_boundaries(): void
    {
        $this->restricted(['business.view','business.manage','seo.view']);
        $this->getJson('/api/v1/admin/settings/business')->assertOk()->assertJsonMissingPath('data.privacy_policy')->assertJsonMissingPath('data.wedding_cleanup_enabled');
        $this->putJson('/api/v1/admin/settings/business',['business_name'=>'New business','whatsapp'=>''])->assertOk();
        $this->putJson('/api/v1/admin/settings/business',['wedding_cleanup_enabled'=>false,'whatsapp'=>''])->assertUnprocessable();
        $this->getJson('/api/v1/admin/settings/privacy')->assertForbidden();
        $this->putJson('/api/v1/admin/seo',['index_public'=>false])->assertForbidden();
        $this->putJson('/api/v1/admin/website',['whatsapp'=>''])->assertForbidden();
        self::assertTrue(WebsiteSettings::profile()['wedding_cleanup_enabled']);
    }

    public function test_website_editor_requires_section_permissions_for_sensitive_settings(): void
    {
        $this->restricted(['settings.manage']);
        $this->putJson('/api/v1/admin/website', ['site_design'=>['hero_title'=>'Updated homepage']])->assertOk();

        foreach ([
            ['wedding_cleanup_enabled'=>false],
            ['privacy_policy'=>'New policy'],
            ['whatsapp'=>'919999988888'],
            ['site_design'=>['navigation_logo'=>'/images/example.png']],
        ] as $changes) {
            $this->putJson('/api/v1/admin/website', $changes)->assertForbidden();
        }

        self::assertTrue(WebsiteSettings::profile()['wedding_cleanup_enabled']);
    }

    public function test_owner_access_and_system_permissions_are_protected_and_audited_without_values(): void
    {
        $user=$this->owner();
        foreach(['analytics.view','seo.manage','access.manage','rsvp.view','maintenance.manage'] as $key)self::assertTrue($user->hasPermission($key));
        $permission=Permission::where('key','analytics.view')->sole();
        $this->deleteJson('/api/v1/admin/permissions/'.$permission->id)->assertConflict();
        $owner=Role::where('key','operator')->sole();
        $this->deleteJson('/api/v1/admin/roles/'.$owner->id)->assertConflict();
        $this->putJson('/api/v1/admin/settings/business',['business_name'=>'Confidential change value','whatsapp'=>''])->assertOk();
        $this->getJson('/api/v1/admin/audit')->assertOk()->assertDontSee('Confidential change value')->assertSee('business_name');
        $this->assertDatabaseHas('admin_audit_events',['actor_id'=>$user->id,'status'=>200,'action'=>'api/v1/admin/settings/{section}']);
    }

    public function test_seo_metadata_is_server_rendered_and_applies_to_public_navigation_and_sitemaps(): void
    {
        $this->owner();
        $settings=SeoSettings::settings();
        $settings=array_replace($settings,['title_suffix'=>'Wedding Studio','description'=>'A custom home description','keywords'=>'wedding invitations, digital invite','google_verification'=>'verify_test_token','pages'=>[
            ['path'=>'/contact','title'=>'Talk to our studio','description'=>'Plan your invitation','index'=>false],
        ]]);
        $this->putJson('/api/v1/admin/seo',$settings)->assertOk();
        $this->get('/')->assertOk()->assertSee('A custom home description')->assertSee('name="keywords"',false)->assertSee('name="google-site-verification" content="verify_test_token"',false);
        $this->get('/contact')->assertOk()->assertSee('<title>Talk to our studio · Wedding Studio</title>',false)->assertSee('content="noindex, follow"',false);
        $this->withHeader('X-Public-Spa','1')->get('/contact')->assertOk()->assertJsonPath('title','Talk to our studio · Wedding Studio')->assertJsonPath('noindex',true);
        $this->flushHeaders();
        $xml=$this->get('/sitemap.xml')->assertOk()->streamedContent();
        self::assertStringNotContainsString('/contact</loc>',$xml);self::assertStringNotContainsString('/invite/',$xml);
        $settings['index_public']=false;$this->putJson('/api/v1/admin/seo',$settings)->assertOk();
        self::assertStringNotContainsString('<url>',$this->get('/sitemap.xml')->streamedContent());
    }

    public function test_seo_rejects_private_paths_script_tags_as_verification_and_unsafe_images(): void
    {
        $this->owner();$base=SeoSettings::settings();
        foreach(['/invite/'.str_repeat('a',32),'/admin/users','/templates/design/demo'] as $path){
            $this->putJson('/api/v1/admin/seo',array_replace($base,['pages'=>[['path'=>$path,'index'=>true]]]))->assertUnprocessable();
        }
        $this->putJson('/api/v1/admin/seo',array_replace($base,['google_verification'=>'<script>alert(1)</script>']))->assertUnprocessable();
        foreach(['http://example.com/image.jpg','https://127.0.0.1/private','/invite/'.str_repeat('a',32).'/media/photo','/images/../../secret'] as $url)$this->putJson('/api/v1/admin/seo',array_replace($base,['share_image'=>$url]))->assertUnprocessable();
    }

    public function test_consent_interaction_counts_are_aggregate_only_and_do_not_increase_page_views(): void
    {
        $this->postJson('/api/v1/privacy/visit',['page'=>'templates','event'=>'template_preview'])->assertNoContent();
        $this->assertDatabaseCount('interaction_totals',0);
        $this->putJson('/api/v1/privacy/preferences',['analytics'=>true,'external_content'=>false,'adult'=>true,'version'=>WebsiteSettings::noticeVersion()])->assertOk();
        $id=DB::table('privacy_consents')->sole()->id;
        $this->withCredentials()->withCookie('studio_privacy',$id);
        $this->postJson('/api/v1/privacy/visit',['page'=>'templates','event'=>'template_preview'])->assertNoContent();
        $this->assertDatabaseHas('interaction_totals',['event'=>'template_preview','total'=>1,'template_id'=>0]);
        $this->assertDatabaseCount('visit_totals',0);$this->assertDatabaseCount('visitor_days',0);
        $this->postJson('/api/v1/privacy/visit',['page'=>'templates','event'=>'guest_name'])->assertUnprocessable();
        $this->postJson('/api/v1/privacy/visit',['page'=>'invite','event'=>'template_preview'])->assertUnprocessable();
    }

    public function test_access_manager_cannot_self_assign_the_protected_owner_role(): void
    {
        $owner=$this->owner();$limited=$this->restricted(['access.view','access.manage']);
        $ownerRole=Role::where('key','operator')->sole();
        $this->putJson('/api/v1/admin/operator',['name'=>'Restricted operator','email'=>'restricted@example.test','role_ids'=>[$ownerRole->id]])->assertForbidden();
        $this->getJson('/api/v1/admin/access')->assertJsonPath('data.can_manage_access', false);
        $customRole = $limited->roles()->sole();
        $this->putJson('/api/v1/admin/roles/'.$customRole->id, [
            'name' => $customRole->name, 'permission_ids' => [],
        ])->assertForbidden();
        $this->postJson('/api/v1/admin/roles', ['key'=>'example', 'name'=>'Example', 'permission_ids'=>[]])->assertForbidden();
        self::assertFalse($limited->fresh()->roles()->where('key','operator')->exists());
        self::assertTrue($owner->fresh()->hasPermission('seo.manage'));
    }

    public function test_analytics_ranges_inventory_and_csv_are_aggregate_and_permission_checked(): void
    {
        $this->owner();$day=now(config('privacy.reporting_timezone'))->toDateString();
        DB::table('visit_totals')->insert(['day'=>$day,'page'=>'home','views'=>4]);
        DB::table('interaction_totals')->insert(['day'=>$day,'event'=>'whatsapp_order','template_id'=>0,'total'=>2]);
        DB::table('leads')->insert(['name'=>'Never disclose this guest','email'=>'guest-secret@example.test','status'=>'new','revision'=>1,'created_at'=>now(),'updated_at'=>now()]);
        $this->getJson('/api/v1/admin/analytics?from='.$day.'&to='.$day)->assertOk()->assertJsonPath('data.views',4)->assertJsonPath('data.interactions.0.total',2)->assertJsonPath('data.operations.media_summary.processed_variant_bytes',0)->assertDontSee('guest-secret@example.test')->assertDontSee('Never disclose this guest');
        $csv=$this->get('/api/v1/admin/analytics/export?from='.$day.'&to='.$day)->assertOk()->assertDownload()->streamedContent();
        self::assertStringContainsString($day.',4',$csv);self::assertStringNotContainsString('guest-secret@example.test',$csv);
        $this->getJson('/api/v1/admin/analytics?from=2020-01-01&to=2022-01-01')->assertUnprocessable();
        $this->getJson('/api/v1/admin/analytics?from=2026-12-01&to=2026-01-01')->assertUnprocessable();
    }

    public function test_privacy_settings_cannot_materialise_or_change_business_contact_settings(): void
    {
        $this->restricted(['privacy.view','privacy.manage']);
        config(['marketing.whatsapp'=>'+91 99999 88888']);
        $before=DB::table('website_settings')->where('key','whatsapp')->first();
        $this->putJson('/api/v1/admin/settings/privacy',['privacy_policy'=>'New policy clause'])->assertOk();
        self::assertEquals($before,DB::table('website_settings')->where('key','whatsapp')->first());
        $this->assertDatabaseHas('website_settings',['key'=>'privacy_policy','value'=>'New policy clause']);
        $this->putJson('/api/v1/admin/settings/privacy',['whatsapp'=>'919000000000'])->assertUnprocessable();
    }
}
