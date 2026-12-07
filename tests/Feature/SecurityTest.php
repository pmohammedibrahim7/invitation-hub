<?php

namespace Tests\Feature;

use App\Modules\Identity\Application\OperatorDetails;
use App\Modules\Identity\Application\ProvisionOperator;
use App\Modules\Identity\Infrastructure\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Foundation\Testing\TestCase;

final class SecurityTest extends TestCase
{
    use RefreshDatabase;
    private function operator(): User
    {
        app(ProvisionOperator::class)->handle(new OperatorDetails('Security Operator','security@example.test','StrongPass1234'));
        $user=User::query()->sole();$user->forceFill(['two_factor_secret'=>encrypt('test-secret'),'two_factor_confirmed_at'=>now()])->save();
        $this->actingAs($user)->withSession(['identity.verified_factor'=>hash('sha256',$user->two_factor_secret)]);
        return $user;
    }
    public function test_messaging_settings_generate_encoded_design_specific_links_and_reject_other_hosts(): void
    {
        $this->withoutVite();$this->operator();
        $settings=['whatsapp'=>'+91 98765 43210','whatsapp_message'=>'Hello & welcome? I need an invitation.','whatsapp_template_message'=>'Interested in {template_name} & {template_slug}: {price}','instagram_dm_url'=>'https://ig.me/m/invitation.hub'];
        $this->putJson('/api/v1/admin/settings/business',$settings)->assertOk()->assertJsonPath('data.instagram_dm_url',$settings['instagram_dm_url']);
        $this->getJson('/api/v1/admin/settings/business')->assertOk()->assertJsonPath('data.whatsapp_message',$settings['whatsapp_message']);
        $this->artisan('catalog:install-templates',['keys'=>['garden-muslim-v1','christian-lily-v1']])->assertSuccessful();
        $home=$this->get('/', ['X-Public-Spa'=>'1'])->assertOk()->assertJsonPath('instagram',$settings['instagram_dm_url'])->json();
        parse_str(parse_url($home['whatsapp'],PHP_URL_QUERY),$general);
        self::assertSame($settings['whatsapp_message'],$general['text']);
        $urls=[];
        foreach($home['templates'] as $card){
            $url=$card['orderUrl'];$urls[]=$url;
            self::assertSame('wa.me',parse_url($url,PHP_URL_HOST));self::assertSame('/919876543210',parse_url($url,PHP_URL_PATH));
            parse_str(parse_url($url,PHP_URL_QUERY),$query);self::assertCount(1,$query);
            self::assertStringContainsString($card['name'],$query['text']);self::assertStringContainsString('('.$card['slug'].')',$query['text']);self::assertStringContainsString('/templates/'.$card['slug'].'/demo',$query['text']);
        }
        self::assertCount(2,array_unique($urls));
        $card = $home['templates'][0];
        $this->get('/contact?template='.$card['slug'], ['X-Public-Spa'=>'1'])->assertOk()
            ->assertJsonPath('whatsapp', $card['orderUrl']);
        $this->get('/contact')->assertOk()->assertSee('class="instagram-float"',false)->assertSee($settings['instagram_dm_url']);
        foreach(['javascript:alert(1)','https://ig.me.evil.com/m/test','https://ig.me@evil.com/m/test','https://ig.me/m/test?redirect=https://evil.com','http://ig.me/m/test'] as $url){
            $this->putJson('/api/v1/admin/settings/business',['instagram_dm_url'=>$url])->assertUnprocessable()->assertJsonValidationErrors('instagram_dm_url');
        }
        $this->putJson('/api/v1/admin/settings/business',['instagram_dm_url'=>'https://www.instagram.com/invitation.hub/'])->assertOk();
        $this->get('/', ['X-Public-Spa'=>'1'])->assertOk()->assertJsonPath('instagram','https://www.instagram.com/invitation.hub/');
        foreach(['https://instagram.com.evil.com/test','https://instagram.com@evil.com/test','https://www.instagram.com/test/?redirect=evil','https://www.instagram.com/p/postid/'] as $url)$this->putJson('/api/v1/admin/settings/business',['instagram_dm_url'=>$url])->assertUnprocessable();
        $this->putJson('/api/v1/admin/settings/business',['whatsapp_message'=>'','whatsapp_template_message'=>str_repeat('x',1001)])->assertUnprocessable()->assertJsonValidationErrors(['whatsapp_message','whatsapp_template_message']);
        $this->putJson('/api/v1/admin/settings/business',['instagram_dm_url'=>'','whatsapp'=>''])->assertOk();
        $this->get('/', ['X-Public-Spa'=>'1'])->assertOk()->assertJsonPath('instagram',null)->assertJsonPath('whatsapp',null)->assertJsonPath('templates.0.orderUrl',null);
        $this->get('/')->assertOk()->assertDontSee('class="instagram-float"',false);
    }

    public function test_category_rename_and_visibility_preserve_saved_invitation_links(): void
    {
        $this->withoutVite();$user=$this->operator();
        $this->artisan('catalog:install-templates',['keys'=>['garden-muslim-v1']])->assertSuccessful();
        $template=\App\Modules\Catalog\Infrastructure\Template::query()->where('slug','garden-muslim')->sole();$category=$template->category;
        $invite=app(\App\Modules\Invitations\Application\CreateInvitation::class)->handle($user->id,$template->latestVersion->id,['groom'=>'Saved Groom','bride'=>'Saved Bride','wedding_date'=>'2029-10-20','timezone'=>'Asia/Kolkata','rsvp'=>['call'=>false,'whatsapp'=>false,'form'=>false],'sharing'=>['mode'=>'default']]);$invite->forceFill(['status'=>'published'])->save();
        $content=$invite->content;$slug=$category->slug;
        $this->get('/admin/categories')->assertOk();
        $rows=$this->getJson('/api/v1/admin/categories')->assertOk()->json('data');$row=collect($rows)->firstWhere('id',$category->id);self::assertSame(1,$row['templates_count']);self::assertTrue($row['active']);
        $this->putJson('/api/v1/admin/categories/'.$category->id,['name'=>'Renamed Collection','active'=>false])->assertOk()->assertJsonPath('data.active',false);
        self::assertSame($slug,$category->fresh()->slug);self::assertTrue($template->fresh()->active);
        $this->get('/categories/'.$slug)->assertNotFound();$this->get('/templates/garden-muslim')->assertNotFound();$this->get('/templates/garden-muslim/demo')->assertNotFound();
        self::assertStringNotContainsString('/categories/'.$slug,$this->get('/sitemap.xml')->streamedContent());
        self::assertStringNotContainsString('/templates/garden-muslim',$this->get('/sitemap.xml')->streamedContent());
        $this->get('/invite/'.$invite->public_id)->assertOk()->assertSee('Saved Groom');self::assertSame($content,$invite->fresh()->content);
        $this->getJson('/api/v1/admin/templates/'.$template->id)->assertOk();
        $this->postJson('/api/v1/inquiries',['name'=>'Guest','email'=>'guest@example.test','template_id'=>$template->id])->assertUnprocessable();
        $this->artisan('catalog:install-templates',['keys'=>['garden-muslim-v1']])->assertSuccessful();self::assertFalse($category->fresh()->active);
        $this->putJson('/api/v1/admin/categories/'.$category->id,['name'=>'Renamed Collection','active'=>true])->assertOk();
        $this->get('/categories/'.$slug)->assertOk()->assertSee('Renamed Collection');$this->get('/templates/garden-muslim')->assertOk();
        $this->putJson('/api/v1/admin/categories/'.$category->id,['name'=>'Renamed Collection','slug'=>'break-existing-url'])->assertUnprocessable();
        $this->postJson('/api/v1/admin/categories',['name'=>'Hidden Collection','slug'=>'hidden-collection','active'=>false])->assertCreated()->assertJsonPath('data.active',false);
    }

    public function test_security_headers_nonce_and_private_metadata_are_enforced(): void
    {
        $this->withoutVite();
        $page=$this->get('/')->assertOk()->assertHeader('X-Content-Type-Options','nosniff')->assertHeader('X-Frame-Options','SAMEORIGIN')->assertHeader('Referrer-Policy','no-referrer');
        $policy=$page->headers->get('Content-Security-Policy');self::assertStringContainsString("object-src 'none'",$policy);self::assertStringContainsString("script-src-attr 'none'",$policy);self::assertStringNotContainsString("'unsafe-eval'",$policy);
        preg_match("/script-src 'self' 'nonce-([^']+)'/",$policy,$match);self::assertNotEmpty($match[1]);self::assertStringContainsString('nonce="'.$match[1].'"',$page->getContent());
        self::assertNotSame($policy,$this->get('/')->headers->get('Content-Security-Policy'));
        foreach(['/.env','/composer.lock','/build/assets/test.js.map'] as $path)$this->get($path)->assertNotFound();
        $this->get('/api/v1/csrf-token')->assertHeader('X-Robots-Tag','noindex');
    }
    public function test_csrf_and_cross_origin_requests_cannot_mutate_state(): void
    {
        $this->withoutVite();$this->operator();
        $this->putJson('/api/v1/admin/website',['whatsapp'=>'1234567890'],['Origin'=>'https://evil.invalid'])->assertForbidden();
        $this->putJson('/api/v1/admin/website',['whatsapp'=>'1234567890'],['Sec-Fetch-Site'=>'cross-site'])->assertForbidden();
        $this->options('/api/v1/admin/website',[],['Origin'=>'https://evil.invalid','Access-Control-Request-Method'=>'PUT'])->assertHeaderMissing('Access-Control-Allow-Origin');
        // Laravel normally skips CSRF in unit tests; use a non-testing app environment here.
        $this->app->instance('env','local');
        $this->withSession(['_token'=>'known-session-token']);
        $this->putJson('/api/v1/admin/website',['whatsapp'=>'1234567890'])->assertStatus(419);
        $this->putJson('/api/v1/admin/website',['whatsapp'=>'1234567890'],['X-CSRF-TOKEN'=>'wrong'])->assertStatus(419);
        $this->putJson('/api/v1/admin/website',['whatsapp'=>'1234567890'],['X-CSRF-TOKEN'=>'known-session-token'])->assertOk();
        $this->postJson('/api/v1/inquiries',['name'=>'Guest','email'=>'guest@example.test','privacy_consent'=>true])->assertStatus(419);
        $this->postJson('/api/v1/inquiries',['name'=>'Guest','email'=>'guest@example.test','privacy_consent'=>true],['X-CSRF-TOKEN'=>'wrong'])->assertStatus(419);
        $this->postJson('/api/v1/inquiries',['name'=>'Guest','email'=>'guest@example.test','privacy_consent'=>true],['X-CSRF-TOKEN'=>'known-session-token'])->assertCreated();
        $this->app->instance('env','testing');
    }
    public function test_form_payloads_are_validated_and_sql_text_is_stored_as_data(): void
    {
        $this->withoutVite();
        $this->postJson('/api/v1/inquiries',['name'=>['nested'],'email'=>'invalid','message'=>str_repeat('x',4001),'privacy_consent'=>false])->assertUnprocessable()->assertJsonValidationErrors(['name','email','message','privacy_consent']);
        $name="O'Connor'); DROP TABLE users; --";
        $this->postJson('/api/v1/inquiries',['name'=>$name,'email'=>'guest@example.test','privacy_consent'=>true,'status'=>'closed','operator_id'=>999])->assertCreated();
        $lead=\App\Modules\Leads\Infrastructure\Lead::query()->sole();
        self::assertSame($name,$lead->name);self::assertSame('new',$lead->status->value);
        self::assertTrue(\Illuminate\Support\Facades\Schema::hasTable('users'));
        $this->operator();
        $this->getJson('/api/v1/admin/templates?sort=name%3BDROP%20TABLE%20users&direction=desc')->assertUnprocessable();
        $this->getJson('/api/v1/admin/templates?sort=name&direction=desc%3BDROP')->assertUnprocessable();
        self::assertSame(1,User::query()->count());
    }
    public function test_unauthorized_operators_cannot_read_or_modify_objects(): void
    {
        $this->withoutVite();
        foreach(['/api/v1/admin/invitations/1','/api/v1/admin/media','/api/v1/admin/templates/1','/api/v1/admin/testimonials'] as $path)$this->getJson($path)->assertUnauthorized();
        $user=User::query()->create(['name'=>'No Access','email'=>'none@example.test','password'=>'StrongPass1234']);$user->forceFill(['active'=>true,'two_factor_secret'=>encrypt('test-secret'),'two_factor_confirmed_at'=>now()])->save();
        $this->actingAs($user)->withSession(['identity.verified_factor'=>hash('sha256',$user->two_factor_secret)]);
        foreach(['/api/v1/admin/invitations/1','/api/v1/admin/media','/api/v1/admin/templates/1','/api/v1/admin/testimonials'] as $path)$this->getJson($path)->assertForbidden();
        $this->putJson('/api/v1/admin/invitations/1/state',['revision'=>1,'status'=>'published'])->assertForbidden();
    }
    public function test_public_https_urls_and_storage_keys_reject_internal_targets(): void
    {
        $rule=new \App\Rules\PublicHttpsUrl;
        foreach(['https://127.0.0.1/a','https://[::1]/','https://169.254.169.254/latest/meta-data','https://localhost/','https://service.internal/','https://user:pass@youtube.com/','https://youtube.com:8443/','file:///etc/passwd','javascript:alert(1)','https://2130706433/','https://foo.test/'] as $url){
            self::assertTrue(\Illuminate\Support\Facades\Validator::make(['url'=>$url],['url'=>['url:https',$rule]])->fails(),$url);
        }
        self::assertFalse(\Illuminate\Support\Facades\Validator::make(['url'=>'https://www.youtube.com/watch?v=abc'],['url'=>['url:https',$rule]])->fails());
        try{app(\App\Modules\Media\Infrastructure\MediaStorage::class)->open('../.env');self::fail('Unsafe storage path was accepted');}catch(\RuntimeException $e){self::assertSame('Invalid media storage key.',$e->getMessage());}
    }
    public function test_upload_validation_blocks_active_and_oversized_image_formats_before_storage(): void
    {
        $this->withoutVite();$this->operator();\Illuminate\Support\Facades\Storage::fake('media-local');
        \Illuminate\Support\Facades\Queue::fake();
        foreach([['x.svg','<svg xmlns="http://www.w3.org/2000/svg" onload="alert(1)"></svg>'],['x.php','<?php echo 1;'],['x.jpg','<html>fake image</html>']] as [$name,$body])$this->post('/api/v1/admin/media',['label'=>'unsafe','file'=>\Illuminate\Http\UploadedFile::fake()->createWithContent($name,$body)],['Accept'=>'application/json'])->assertUnprocessable();
        $this->post('/api/v1/admin/media',['label'=>'too wide','file'=>\Illuminate\Http\UploadedFile::fake()->image('wide.png',8193,2)],['Accept'=>'application/json'])->assertUnprocessable();
        self::assertSame(0,\App\Modules\Media\Infrastructure\MediaAsset::query()->count());
        $this->post('/api/v1/admin/media',['label'=>'valid','file'=>\Illuminate\Http\UploadedFile::fake()->image('valid.png',64,64)],['Accept'=>'application/json'])->assertStatus(202);
        \Illuminate\Support\Facades\Queue::assertPushed(\App\Modules\Media\Application\ProcessMedia::class);
    }
    public function test_production_cookie_defaults_and_log_redaction_protect_secrets(): void
    {
        $this->withoutVite();$this->app->instance('env','production');
        $this->get('https://localhost/')->assertOk()->assertHeader('Strict-Transport-Security','max-age=31536000');
        self::assertFalse(config('app.debug'));self::assertTrue(config('session.secure'));self::assertTrue(config('session.http_only'));self::assertTrue(config('session.encrypt'));
        $clean=(new \App\Logging\RedactSensitiveLogs)->clean(['password'=>'secret-pass','headers'=>['Authorization'=>'Bearer raw-token','Cookie'=>'session=abc'],'exception'=>new \RuntimeException('SQL with password=supersecret'),'url'=>'https://site.com/reset?token=private&email=person@example.test']);
        $json=json_encode($clean);foreach(['secret-pass','raw-token','session=abc','supersecret','person@example.test'] as $secret)self::assertStringNotContainsString($secret,$json);
        $this->app->instance('env','testing');
    }
    public function test_prayer_titles_are_editable_hidden_and_escaped_for_each_invitation(): void
    {
        $this->withoutVite();$user=$this->operator();
        $this->artisan('catalog:install-templates',['keys'=>['garden-muslim-v1']])->assertSuccessful();
        $version=\App\Modules\Catalog\Infrastructure\TemplateVersion::query()->where('renderer_key','garden-muslim-v1')->sole();
        $invite=app(\App\Modules\Invitations\Application\CreateInvitation::class)->handle($user->id,$version->id,['groom'=>'Groom','bride'=>'Bride','wedding_date'=>'2029-10-20','timezone'=>'Asia/Kolkata','rsvp'=>['call'=>false,'whatsapp'=>false,'form'=>false],'sharing'=>['mode'=>'default']]);
        $sections=$invite->content['sections'];foreach($sections as &$s){if($s['type']==='dua_1')$s['payload']['title']='Our prayer for tomorrow';if($s['type']==='dua_2')$s['payload']['title']=null;}unset($s);
        $saved=$this->putJson('/api/v1/admin/invitations/'.$invite->id.'/sections',['revision'=>1,'sections'=>$sections])->assertOk();
        $invite->refresh()->forceFill(['status'=>'published'])->save();$path='/invite/'.$invite->public_id;
        $page=$this->get($path)->assertOk()->assertSee('Our prayer for tomorrow')->assertDontSee('<h2>Dua 2</h2>',false);
        self::assertNotEmpty(collect($page->viewData('render')['sections'])->firstWhere('type','dua_2')['payload']['arabic']);
        foreach($sections as &$s){if($s['type']==='dua_1'){$s['payload']['title']='<script>alert(1)</script>';$s['show_name']=false;}}unset($s);
        $this->putJson('/api/v1/admin/invitations/'.$invite->id.'/sections',['revision'=>$saved->json('data.revision'),'sections'=>$sections])->assertOk();
        $this->get($path)->assertOk()->assertDontSee('<script>alert(1)</script>',false);
        self::assertFalse(collect($this->get($path)->viewData('render')['sections'])->firstWhere('type','dua_1')['show_name']);
    }
}
