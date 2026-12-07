<?php

namespace Tests\Feature;

use App\Modules\Marketing\CleanupBusy;
use App\Modules\Marketing\WeddingRetention;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Foundation\Testing\TestCase;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;

final class CleanupCronTest extends TestCase
{
    use RefreshDatabase;
    private const PATH='/api/v1/cron/privacy-cleanup';
    private const TEST_TOKEN='aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa';

    private function credentials(): void
    {
        config(['privacy.cron_token_hash'=>hash('sha256',self::TEST_TOKEN)]);
        $this->withHeader('Authorization','Bearer '.self::TEST_TOKEN);
    }

    public function test_cleanup_is_disabled_without_configuration_and_requires_a_dedicated_bearer(): void
    {
        config(['privacy.cron_token_hash'=>null]);
        $this->postJson(self::PATH,['dry_run'=>true])->assertStatus(503);
        config(['privacy.cron_token_hash'=>hash('sha256',self::TEST_TOKEN)]);
        $this->postJson(self::PATH,['dry_run'=>true])->assertUnauthorized();
        $this->withHeader('Authorization','Bearer '.str_repeat('b',64))->postJson(self::PATH,['dry_run'=>true])->assertUnauthorized();
        $this->getJson(self::PATH)->assertStatus(405);
        self::assertNull(DB::table('website_settings')->where('key','privacy_cleanup_last_run')->value('value'));
    }

    public function test_cron_is_stateless_and_requires_an_explicit_json_operation(): void
    {
        $this->credentials();$this->app->instance('env','local'); // CSRF is active on web routes in this environment.
        $response=$this->postJson(self::PATH,['dry_run'=>true])->assertOk()->assertJsonPath('dry_run',true)->assertHeader('Cache-Control','no-store, private')->assertHeader('X-Robots-Tag','noindex');
        self::assertSame([],$response->headers->getCookies());
        $this->postJson(self::PATH,[])->assertUnprocessable();
        $this->postJson(self::PATH.'?token=do-not-use-query-tokens',['dry_run'=>true])->assertBadRequest();
        $this->postJson(self::PATH,['dry_run'=>false,'days'=>0])->assertUnprocessable();
        $this->post(self::PATH,['dry_run'=>true],['Accept'=>'application/json'])->assertStatus(415);
        self::assertNull(DB::table('website_settings')->where('key','privacy_cleanup_last_run')->value('value'));
        $this->app->instance('env','testing');
    }

    public function test_dry_run_preserves_data_and_execution_prunes_only_eligible_records(): void
    {
        $this->credentials();
        DB::table('leads')->insert(['name'=>'Expired customer','email'=>'private@example.test','status'=>'new','revision'=>1,'wedding_date'=>'2020-01-01','created_at'=>now(),'updated_at'=>now()]);
        DB::table('visitor_days')->insert(['day'=>'2020-01-01','visitor_hash'=>str_repeat('b',64)]);
        $this->postJson(self::PATH,['dry_run'=>true])->assertOk()->assertJsonPath('weddings.inquiries',1)->assertJsonPath('privacy_records.daily_identifiers',1);
        $this->assertDatabaseCount('leads',1);$this->assertDatabaseCount('visitor_days',1);
        $this->postJson(self::PATH,['dry_run'=>false])->assertOk()->assertJsonPath('weddings.inquiries',1)->assertDontSee('private@example.test');
        $this->assertDatabaseCount('leads',0);$this->assertDatabaseCount('visitor_days',0);
        $this->postJson(self::PATH,['dry_run'=>false])->assertOk()->assertJsonPath('weddings.inquiries',0);
    }

    public function test_http_and_cli_share_the_same_cleanup_lock(): void
    {
        $this->credentials();$lock=Cache::lock('privacy:wedding-cleanup',600);self::assertTrue($lock->get());
        try {
            $this->postJson(self::PATH,['dry_run'=>false])->assertStatus(409)->assertHeader('Retry-After','60');
            try { app(WeddingRetention::class)->run();self::fail('CLI/service cleanup must respect the HTTP lock.'); } catch (CleanupBusy) { self::assertTrue(true); }
        } finally { $lock->release(); }
        $this->postJson(self::PATH,['dry_run'=>true])->assertOk();
    }

    public function test_production_cron_requires_https_and_requests_are_rate_limited(): void
    {
        $this->credentials();$this->app->instance('env','production');
        $this->postJson('http://localhost'.self::PATH,['dry_run'=>true])->assertForbidden();
        $this->postJson('https://localhost'.self::PATH,['dry_run'=>true])->assertOk();
        $this->app->instance('env','testing');
        for($i=0;$i<10;$i++)$this->postJson(self::PATH,['dry_run'=>true])->assertOk();
        $this->postJson(self::PATH,['dry_run'=>true])->assertTooManyRequests();
    }
}
