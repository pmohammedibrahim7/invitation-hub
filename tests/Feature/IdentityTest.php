<?php

namespace Tests\Feature;

use App\Modules\Identity\Application\OperatorDetails;
use App\Modules\Identity\Application\ProvisionOperator;
use App\Modules\Identity\Infrastructure\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Foundation\Testing\TestCase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use LogicException;
use PragmaRX\Google2FA\Google2FA;

final class IdentityTest extends TestCase
{
    public function test_reference_weddings_are_repeatably_installed_and_personalized_without_demo_details(): void
    {
        $this->withoutVite();
        $operator = $this->provisionOperator();
        $keys = ['sujjad-v1','nabeel-v1','tashiq-v1','fs-garden-v1','fouzan-jasmine-v1','burgundy-velvet-v1','pearl-garden-v1','emerald-courtyard-v1','midnight-moon-v1','palace-hindu-v1','palace-muslim-v1'];
        $this->artisan('catalog:install-templates', ['keys' => $keys])->assertSuccessful();
        $this->artisan('catalog:install-templates', ['keys' => $keys])->assertSuccessful();
        $this->artisan('catalog:install-templates', ['keys' => ['missing-v1']])->assertFailed();
        foreach (['sujjad-navy-gold','nabeel-blush-seal','tashiq-midnight','fs-floral-garden','fouzan-jasmine-sage','burgundy-velvet','pearl-garden','emerald-courtyard','midnight-moon','palace-hindu','palace-muslim'] as $slug) {
            $template = \App\Modules\Catalog\Infrastructure\Template::query()->where('slug', $slug)->sole();
            self::assertSame(1, $template->versions()->count());
            $this->get('/templates/'.$slug.'/demo')->assertOk()->assertHeader('X-Robots-Tag', 'noindex');
            $version = $template->latestVersion;
            $invite = app(\App\Modules\Invitations\Application\CreateInvitation::class)->handle($operator->id,$version->id,[
                'groom'=>'Customer Groom','bride'=>'Customer Bride','wedding_date'=>'2029-10-20','wedding_time'=>'14:30',
                'timezone'=>'Asia/Kolkata','venue'=>'Customer Venue','address'=>'Customer Address',
                'rsvp'=>['call'=>false,'whatsapp'=>false,'form'=>true,'name'=>'','mobile'=>''], 'sharing'=>['mode'=>'default'],
            ]);
            $invite->forceFill(['status'=>'published'])->save();
            $path='/invite/'.$invite->public_id;
            $this->get($path)->assertOk()->assertSee('Customer Groom')->assertSee('Send RSVP')->assertDontSee('Sujjad')->assertDontSee('Ashfiya')->assertDontSee('Tashiq');
            $stored = json_encode($invite->content);
            self::assertStringNotContainsString('Pernambut',$stored);
            self::assertDoesNotMatchRegularExpression('/2026-\d{2}-\d{2}/',$stored);
            self::assertDoesNotMatchRegularExpression('/2025-\d{2}-\d{2}/',$stored);
            $template->update(['active'=>false]);
            app(\App\Modules\Catalog\Application\InstallRegisteredTemplate::class)->handle($version->renderer_key);
            self::assertFalse($template->fresh()->active);
            $this->get('/templates/'.$slug.'/demo')->assertNotFound();
            $this->get($path)->assertOk();
        }
        DB::table('features')->whereIn('key',['dua_1','countdown','rsvp','music'])->update(['enabled'=>false]);
        $render=$this->get($path)->assertOk()->assertDontSee('Send RSVP')->viewData('render');
        self::assertNotContains('dua_1',array_column($render['sections'],'type'));
        self::assertNotContains('countdown',array_column($render['sections'],'type'));
        self::assertNull($render['musicUrl']);
    }

    public function test_studio_designs_install_with_safe_dynamic_data_and_independent_versions(): void
    {
        $this->withoutVite();
        $operator = $this->provisionOperator();
        $this->artisan('catalog:install-studio-designs')->assertSuccessful();
        $this->artisan('catalog:install-studio-designs')->assertSuccessful();
        foreach (['engagement-rings', 'nikah-storybook'] as $slug) {
            $template = \App\Modules\Catalog\Infrastructure\Template::query()->where('slug', $slug)->sole();
            self::assertSame(1, $template->versions()->count());
            $this->get('/templates/'.$slug.'/demo')->assertOk()->assertHeader('X-Robots-Tag', 'noindex');
            $this->get('/')->assertOk()->assertSee('/templates/'.$slug.'/demo');
            $version = $template->latestVersion;
            $invitation = app(\App\Modules\Invitations\Application\CreateInvitation::class)->handle($operator->id, $version->id, [
                'groom' => '<script>alert(1)</script>', 'bride' => 'A New Bride', 'wedding_date' => '2029-05-12',
                'wedding_time' => '16:00', 'timezone' => 'Asia/Kolkata', 'venue' => 'Customer venue',
                'groom_father' => 'Customer father', 'groom_mother' => 'Customer mother',
                'rsvp' => ['call' => false, 'whatsapp' => false, 'form' => true, 'name' => '', 'mobile' => ''],
                'sharing' => ['mode' => 'default'],
            ]);
            $invitation->forceFill(['status' => 'published'])->save();
            $path = '/invite/'.$invitation->public_id;
            $response = $this->get($path)->assertOk()->assertSee('A New Bride')->assertDontSee('<script>alert(1)</script>', false);
            $render = $response->viewData('render');
            self::assertSame('Customer father & Customer mother', $render['groomParents']);
            self::assertSame('Customer venue', $render['venue']);
            self::assertTrue($render['rsvp']['form']);
            self::assertStringNotContainsString('Rahman', json_encode($invitation->content));
            self::assertStringNotContainsString('Aryan', json_encode($invitation->content));
            self::assertStringNotContainsString('2027-', json_encode($invitation->content));
            $template->update(['active' => false]);
            $this->get('/templates/'.$slug.'/demo')->assertNotFound();
            $this->get($path)->assertOk();
        }
        DB::table('features')->whereIn('key', ['parents','rsvp'])->update(['enabled' => false]);
        $render = $this->get($path)->assertOk()->viewData('render');
        self::assertSame('', $render['groomParents']);
        self::assertNull($render['rsvp']);
    }

    public function test_fouzan_template_is_reusable_private_and_respects_feature_flags(): void
    {
        $this->withoutVite();
        $operator = $this->provisionOperator();
        $this->artisan('catalog:install-fouzan')->assertSuccessful();
        $this->artisan('catalog:install-fouzan')->assertSuccessful();
        $template = \App\Modules\Catalog\Infrastructure\Template::query()->where('slug', 'fouzan-blush-gold')->sole();
        self::assertSame(1, $template->versions()->count());
        $version = $template->latestVersion;
        $this->get('/')->assertOk()->assertSee('/templates/fouzan-blush-gold/demo');
        $this->get('/templates/fouzan-blush-gold/demo')->assertOk()->assertHeader('X-Robots-Tag', 'noindex')->assertSee('fouzan-v1');
        $content = [
            'groom' => 'New Groom', 'bride' => 'New Bride', 'wedding_date' => '2028-06-10', 'wedding_time' => '14:00',
            'timezone' => 'Asia/Kolkata', 'venue' => 'New Venue', 'address' => '',
            'rsvp' => ['call' => false, 'whatsapp' => false, 'form' => true, 'name' => '', 'mobile' => ''],
            'sharing' => ['mode' => 'default'],
        ];
        $invitation = app(\App\Modules\Invitations\Application\CreateInvitation::class)->handle($operator->id, $version->id, $content);
        foreach ($invitation->content['sections'] as $section) {
            self::assertTrue(\Illuminate\Support\Str::isUuid($section['id']));
            if (in_array($section['type'], ['nikah', 'walima'], true)) {
                self::assertSame('2028-06-10', $section['payload']['date']);
                self::assertSame('New Venue', $section['payload']['venue']);
            }
        }
        $invitation->forceFill(['status' => 'published'])->save();
        $path = '/invite/'.$invitation->public_id;
        $this->get($path)->assertOk()->assertHeader('X-Robots-Tag', 'noindex')
            ->assertSee('New Groom')->assertSee('New Bride')->assertSee('2028-06-10T14:00:00+05:30')
            ->assertDontSee('V Mohammed Fouzan')->assertDontSee('Chowk Masjid')->assertSee('Send RSVP');
        DB::table('features')->whereIn('key', ['bismillah', 'countdown', 'dua_1', 'google_maps', 'rsvp'])->update(['enabled' => false]);
        $render = $this->get($path)->assertOk()->assertDontSee('Send RSVP')->viewData('render');
        self::assertFalse($render['features']['google_maps']);
        self::assertNotContains('bismillah', array_column($render['sections'], 'type'));
        self::assertNotContains('countdown', array_column($render['sections'], 'type'));
        $template->update(['active' => false]);
        $this->get('/templates/fouzan-blush-gold/demo')->assertNotFound();
        $this->get($path)->assertOk()->assertSee('New Groom');
        self::assertSame('fouzan-v1', $invitation->fresh()->templateVersion->renderer_key);
    }

    public function test_website_whatsapp_is_admin_managed_and_publicly_reflected(): void
    {
        $this->withoutVite();
        config(['marketing.whatsapp' => '+91 98765 43210']);
        $this->getJson('/api/v1/admin/website')->assertUnauthorized();
        $this->putJson('/api/v1/admin/website', ['whatsapp' => '919999999999'])->assertUnauthorized();
        $this->get('/')->assertOk()->assertSee('https://wa.me/919876543210')->assertSee('whatsapp-float');
        $operator = $this->provisionOperator();
        $this->actingAs($operator);
        $this->putJson('/api/v1/admin/website', ['whatsapp' => '919999999999'])->assertForbidden();
        $operator->forceFill(['two_factor_secret' => encrypt('test-secret'), 'two_factor_confirmed_at' => now()])->save();
        $this->withSession(['identity.verified_factor' => hash('sha256', $operator->two_factor_secret)]);
        $this->putJson('/api/v1/admin/website', ['whatsapp' => '+91 91234 56789'])->assertOk()
            ->assertJsonPath('data.whatsapp', '919123456789');
        $this->getJson('/api/v1/admin/website')->assertOk()->assertJsonPath('data.whatsapp', '919123456789');
        $this->putJson('/api/v1/admin/website', ['site_design'=>[
            'hero_title'=>'Your celebration starts here', 'theme_accent'=>'#734c31',
            'hero_image_main'=>'/images/templates/moonlit-pavilion-v1.jpg', 'faq_show'=>false,
        ]])->assertOk()->assertJsonPath('data.site_design.hero_title','Your celebration starts here');
        $this->get('/')->assertOk()->assertSee('Your celebration starts here')->assertDontSee('<h2>Good to know.</h2>', false);
        $this->getJson('/', ['X-Public-Spa'=>'1'])->assertJsonPath('siteDesign.theme_accent','#734c31')
            ->assertJsonPath('siteDesign.faq_show',false);
        $this->putJson('/api/v1/admin/website', ['site_design'=>['hero_button_url'=>'javascript:alert(1)']])
            ->assertUnprocessable()->assertJsonValidationErrors('site_design.hero_button_url');

        $menu = [['label'=>'Anniversaries', 'href'=>'/categories?occasion=Wedding%20Anniversary'], ['label'=>'Collection', 'href'=>'/templates']];
        $this->putJson('/api/v1/admin/website', ['site_design'=>['navigation_links'=>$menu]])->assertOk();
        $this->getJson('/', ['X-Public-Spa'=>'1'])->assertJsonPath('siteDesign.navigation_links', $menu);
        foreach (['//outside.test','/\outside.test','javascript:alert(1)'] as $unsafe) {
            $this->putJson('/api/v1/admin/website', ['site_design'=>['navigation_links'=>[['label'=>'Test','href'=>$unsafe]]]])
                ->assertUnprocessable()->assertJsonValidationErrors('site_design.navigation_links.0.href');
        }
        $this->putJson('/api/v1/admin/website', ['site_design'=>['navigation_links'=>[]]])->assertOk();
        $this->getJson('/', ['X-Public-Spa'=>'1'])->assertJsonPath('siteDesign.navigation_links', []);

        $this->get('/')->assertOk()->assertSee('https://wa.me/919123456789')->assertDontSee('https://wa.me/919876543210');
        $this->putJson('/api/v1/admin/website', ['whatsapp' => 'javascript:alert(1)'])->assertUnprocessable();
        $this->putJson('/api/v1/admin/website', ['whatsapp' => '+1 ------'])->assertUnprocessable();
        $this->putJson('/api/v1/admin/website', ['whatsapp' => '1234567890123456'])->assertUnprocessable();
        $this->putJson('/api/v1/admin/website', ['whatsapp' => ''])->assertOk();
        $this->get('/')->assertOk()->assertDontSee('whatsapp-float')->assertDontSee('https://wa.me/');
    }

    public function test_local_login_prefills_operator_only_on_loopback(): void
    {
        $this->withoutVite();
        $operator = $this->provisionOperator();
        $this->app->instance('env', 'local');
        $attribute = 'data-operator-email="'.$operator->email.'"';

        $this->get('http://127.0.0.1/admin/login')->assertOk()->assertSee($attribute, false);
        $this->get('http://example.test/admin/login')->assertOk()->assertDontSee($attribute, false);
        $this->withServerVariables(['REMOTE_ADDR' => '203.0.113.7'])
            ->get('http://127.0.0.1/admin/login')->assertOk()->assertDontSee($attribute, false);
    }

    public function test_local_terminal_recovery_updates_the_operator_password(): void
    {
        $operator = $this->provisionOperator();
        $this->app->instance('env', 'local');
        $this->artisan('identity:reset-operator-password')
            ->expectsOutput('Operator email: '.$operator->email)
            ->expectsQuestion('New password (12 to 72 printable ASCII characters)', 'Terminal1234')
            ->expectsQuestion('Confirm new password', 'Terminal1234')
            ->assertSuccessful();
        $this->app->instance('env', 'testing');

        $this->postJson('/admin/login', ['email' => $operator->email, 'password' => 'Terminal1234'])
            ->assertOk()->assertJsonPath('two_factor', false);
    }

    public function test_operator_can_reset_password_with_single_use_email_link(): void
    {
        $this->withoutVite();
        config(['mail.default' => 'smtp']);
        \Illuminate\Support\Facades\Notification::fake();
        $operator = $this->provisionOperator();
        $operator->forceFill(['two_factor_confirmed_at' => now()])->save();

        $this->get('/admin/forgot-password')->assertOk()->assertSee('Request reset link');
        $message = 'If this email matches an active operator account';
        $this->post('/admin/forgot-password', ['email' => 'unknown@example.test'])->assertOk()->assertSee($message);
        \Illuminate\Support\Facades\Notification::assertNothingSent();
        $this->post('/admin/forgot-password', ['email' => strtoupper($operator->email)])->assertOk()->assertSee($message);
        $notice = \Illuminate\Support\Facades\Notification::sent($operator, \Illuminate\Auth\Notifications\ResetPassword::class)->sole();
        $path = '/admin/reset-password/'.$notice->token;
        $this->get($path.'?email='.$operator->email)->assertOk()->assertHeader('Referrer-Policy', 'no-referrer');
        $credentials = ['email' => $operator->email, 'password' => 'Recovery1234', 'password_confirmation' => 'Recovery1234'];
        $this->post($path, $credentials)->assertOk()->assertSee('Password updated.');
        self::assertTrue(Hash::check($credentials['password'], $operator->fresh()->password));
        self::assertNotNull($operator->fresh()->two_factor_confirmed_at);
        $this->post($path, $credentials)->assertUnprocessable();
        $this->postJson('/admin/login', ['email' => $operator->email, 'password' => 'correct-horse-battery'])
            ->assertUnprocessable();
        $this->postJson('/admin/login', ['email' => $operator->email, 'password' => $credentials['password']])
            ->assertOk();
    }

    use RefreshDatabase;

    protected function beforeRefreshingDatabase(): void
    {
        $name = DB::connection()->getDatabaseName();

        if ($name !== ':memory:' && ! str_ends_with($name, '_test')) {
            self::fail('Use an isolated database whose name ends in _test.');
        }

        config(['app.key' => 'base64:'.base64_encode(random_bytes(32))]);
    }

    public function test_operator_provisioning_is_atomic_and_cannot_be_repeated(): void
    {
        $operator = $this->provisionOperator();
        self::assertTrue($operator->hasPermission('admin.access'));
        self::assertTrue(Hash::check('correct-horse-battery', $operator->password));

        try {
            app(ProvisionOperator::class)->handle(
                new OperatorDetails('Another Operator', 'another@example.test', 'correct-horse-battery')
            );
            self::fail('Provisioning succeeded twice.');
        } catch (LogicException) {
            $this->assertDatabaseCount('users', 1);
            $this->assertDatabaseCount('roles', 5);
            self::assertSame(1, \App\Modules\Identity\Infrastructure\Role::query()->where('key','operator')->count());
        }
    }

    public function test_enrollment_requires_a_fresh_second_factor_login_and_permissions_remain_live(): void
    {
        $operator = $this->provisionOperator();
        $this->getJson('/api/v1/session')->assertUnauthorized();
        $this->getJson('/api/v1/admin/access')->assertUnauthorized();
        $this->postJson('/admin/register')->assertNotFound();
        $this->postJson('/admin/login', ['email' => 'OPERATOR@example.test', 'password' => 'incorrect'])
            ->assertUnprocessable();
        $this->postJson('/admin/login', ['email' => 'OPERATOR@example.test', 'password' => 'correct-horse-battery'])
            ->assertOk()->assertJson(['two_factor' => false]);
        $this->getJson('/api/v1/session')->assertForbidden();
        $this->postJson('/admin/user/confirm-password', ['password' => 'correct-horse-battery'])
            ->assertSuccessful();
        $this->postJson('/admin/user/two-factor-authentication')->assertSuccessful();
        $secret = $this->getJson('/admin/user/two-factor-secret-key')->assertOk()->json('secretKey');
        $recoveryCode = $this->getJson('/admin/user/two-factor-recovery-codes')->assertOk()->json('0');
        $this->postJson('/admin/user/confirmed-two-factor-authentication', [
            'code' => app(Google2FA::class)->getCurrentOtp($secret),
        ])->assertSuccessful();

        $this->getJson('/api/v1/session')->assertForbidden();
        $this->getJson('/admin/user/two-factor-recovery-codes')->assertForbidden();
        $this->postJson('/admin/logout')->assertSuccessful();
        $this->postJson('/admin/login', ['email' => 'operator@example.test', 'password' => 'correct-horse-battery'])
            ->assertOk()->assertJson(['two_factor' => true]);
        $this->getJson('/api/v1/session')->assertUnauthorized();
        $this->postJson('/admin/two-factor-challenge', ['recovery_code' => $recoveryCode])->assertNoContent();
        $this->getJson('/api/v1/session')->assertOk()->assertExactJson(['data' => [
            'id' => $operator->id,
            'name' => $operator->name,
            'email' => $operator->email,
        ]]);
        self::assertNotContains($recoveryCode, $operator->fresh()->recoveryCodes());

        $this->verifyAccessManagement($operator);
        $this->verifyLeadManagement();
        $version = $this->verifyTemplateManagement();
        $this->verifyInvitations($version);

        $operator->roles()->detach();
        $this->getJson('/api/v1/session')->assertForbidden();
        $this->getJson('/api/v1/admin/access')->assertForbidden();
        $this->getJson('/api/v1/admin/leads')->assertForbidden();
        $this->getJson('/api/v1/admin/features')->assertForbidden();
    }

    private function verifyAccessManagement(User $operator): void
    {
        $base = '/api/v1/admin';
        $builtIn = $this->getJson($base.'/access')->assertOk()->json('data');
        $roleId = collect($builtIn['roles'])->firstWhere('key','operator')['id'];
        $permissionId = collect($builtIn['permissions'])->firstWhere('key','admin.access')['id'];
        $this->deleteJson($base.'/roles/'.$roleId)->assertStatus(423);
        $this->postJson('/admin/user/confirm-password', ['password' => 'correct-horse-battery'])->assertSuccessful();
        $this->deleteJson($base.'/roles/'.$roleId)->assertConflict();
        $this->deleteJson($base.'/permissions/'.$permissionId)->assertConflict();

        $this->postJson($base.'/permissions', ['key' => 'catalog.read', 'name' => 'View catalog'])->assertNoContent();
        $permission = collect($this->getJson($base.'/access')->assertOk()->json('data.permissions'))->firstWhere('key','catalog.read')['id'];
        $this->postJson($base.'/roles', ['key' => 'editor', 'name' => 'Editor', 'permission_ids' => [$permission]])
            ->assertNoContent();
        $role = collect($this->getJson($base.'/access')->assertOk()->json('data.roles'))->firstWhere('key','editor')['id'];
        $this->putJson($base.'/roles/'.$role, ['name' => 'Catalog editor', 'permission_ids' => [$permission]])
            ->assertNoContent();
        $this->putJson($base.'/permissions/'.$permission, ['name' => 'Read catalog'])->assertNoContent();

        $profile = ['name' => 'Updated Operator', 'email' => 'OPERATOR@example.test'];
        $this->putJson($base.'/operator', $profile + ['role_ids' => [$role]])->assertNoContent();
        self::assertTrue($operator->fresh()->hasPermission('catalog.read'));
        self::assertTrue($operator->fresh()->hasPermission('admin.access'));
        $this->deleteJson($base.'/roles/'.$role)->assertConflict();
        $this->deleteJson($base.'/permissions/'.$permission)->assertConflict();
        $this->putJson($base.'/operator', $profile + ['role_ids' => []])->assertNoContent();
        $this->deleteJson($base.'/roles/'.$role)->assertNoContent();
        $this->deleteJson($base.'/permissions/'.$permission)->assertNoContent();
        $this->assertDatabaseHas('users', ['email' => 'operator@example.test', 'name' => 'Updated Operator']);
    }

    private function verifyLeadManagement(): void
    {
        $endpoint = '/api/v1/admin/leads';
        $fields = [
            'name' => 'Wedding inquiry', 'email' => 'couple@example.test', 'mobile' => null, 'whatsapp' => null,
            'wedding_date' => '2027-02-14', 'interested_template' => 'Royal Gold', 'message' => 'Please contact us.',
        ];

        $this->getJson($endpoint.'/counts')->assertOk()->assertExactJson(['data' => ['total' => 0, 'new' => 0]]);
        $this->postJson($endpoint, $fields + ['status' => 'new', 'source' => 'other'])
            ->assertUnprocessable()->assertJsonValidationErrors('source_details');
        $id = $this->postJson($endpoint, $fields + ['status' => 'new', 'source' => 'other', 'source_details' => 'Local exhibition'])
            ->assertCreated()->assertJsonPath('data.source_details', 'Local exhibition')->json('data.id');
        $this->getJson($endpoint.'/counts')->assertOk()->assertExactJson(['data' => ['total' => 1, 'new' => 1]]);
        $this->getJson($endpoint.'?status=new')->assertOk()->assertJsonPath('data.0.id', $id)
            ->assertJsonPath('data.0.wedding_date', '2027-02-14')->assertJsonPath('data.0.source', 'other')->assertJsonMissingPath('data.0.email');
        $this->getJson($endpoint.'/'.$id)->assertOk()->assertJsonPath('data.email', $fields['email']);
        $this->putJson($endpoint.'/'.$id, $fields + ['status' => 'converted', 'revision' => 1])->assertUnprocessable();
        $this->putJson($endpoint.'/'.$id, $fields + ['status' => 'contacted', 'revision' => 1, 'source' => 'instagram'])->assertNoContent();
        $this->getJson($endpoint.'/'.$id)->assertOk()->assertJsonPath('data.source', 'instagram')->assertJsonPath('data.source_details', null);
        $this->putJson($endpoint.'/'.$id, $fields + ['status' => 'closed', 'revision' => 1])->assertConflict();
        $this->getJson($endpoint.'?status=new')->assertOk()->assertJsonCount(0, 'data');
        $this->getJson($endpoint.'/counts')->assertOk()->assertExactJson(['data' => ['total' => 1, 'new' => 0]]);
        $this->deleteJson($endpoint.'/'.$id, ['revision' => 1])->assertConflict();
        $this->deleteJson($endpoint.'/'.$id, ['revision' => 2])->assertNoContent();
        $this->getJson($endpoint.'/'.$id)->assertNotFound();
        $this->assertDatabaseMissing('leads', ['id' => $id]);
    }

    public function test_public_inquiries_are_validated_and_do_not_expose_leads(): void
    {
        $inquiries = '/api/v1/inquiries';
        $this->getJson('/api/v1/admin/leads')->assertUnauthorized();
        $this->getJson('/api/v1/admin/leads/counts')->assertUnauthorized();
        $this->postJson($inquiries, ['name' => 'Missing contact'])->assertUnprocessable()->assertJsonValidationErrors('mobile');
        $this->app->instance('env', 'local');
        $data = ['privacy_consent'=>true, 'name' => 'New inquiry', 'whatsapp' => '+91 99999 88888', 'status' => 'converted', 'revision' => 20, 'source' => 'whatsapp', 'source_details' => 'Untrusted input', 'payment_status' => 'fully_paid'];
        $this->postJson($inquiries, $data)->assertStatus(419);
        $token = $this->getJson('/api/v1/csrf-token')->assertOk()->json('data.token');
        $this->withHeader('X-CSRF-TOKEN', $token);
        $this->postJson($inquiries, $data)->assertCreated()->assertExactJson(['message' => 'Inquiry received.']);
        $this->assertDatabaseHas('leads', ['name' => 'New inquiry', 'status' => 'new', 'revision' => 1, 'source' => 'website', 'source_details' => null, 'payment_status' => 'not_paid']);
        for ($attempt = 0; $attempt < 3; $attempt++) {
            $this->postJson($inquiries, $data)->assertCreated();
        }
        $this->postJson($inquiries, $data)->assertTooManyRequests();
    }

    public function test_public_website_uses_catalog_visibility_and_accepts_template_inquiries(): void
    {
        $this->withoutVite();
        config([
            'app.url' => 'https://studio.example.test',
            'marketing.whatsapp' => '+91 98765 43210', 'marketing.instagram' => '@invitation.studio',
            'marketing.email' => 'hello@example.test',
        ]);
        $category = \App\Modules\Catalog\Infrastructure\Category::query()->create(['name' => 'Traditional', 'slug' => 'traditional']);
        $active = \App\Modules\Catalog\Infrastructure\Template::query()->create([
            'category_id' => $category->id, 'name' => 'Royal Gold', 'slug' => 'royal-gold', 'active' => true, 'featured_order' => 1,
            'showcase_url' => 'https://example.test/live-wedding',
        ]);
        $inactive = \App\Modules\Catalog\Infrastructure\Template::query()->create([
            'category_id' => $category->id, 'name' => 'Hidden design', 'slug' => 'hidden-design', 'active' => false,
        ]);
        $publisher = app(\App\Modules\Catalog\Application\PublishTemplateVersion::class);
        $publisher->handle($active->id, 'royal-gold-v1');
        $publisher->handle($inactive->id, 'royal-gold-v2');

        $this->get('/')->assertOk()->assertSee('Invitation website showcase')->assertSee('Royal Gold')->assertDontSee('Hidden design')
            ->assertSee('href="https://example.test/live-wedding"', false)
            ->assertSee('palace-muslim-v1')->assertSee('https://wa.me/919876543210', false)
            ->assertSee('https://www.instagram.com/invitation.studio/', false)->assertSee('mailto:hello@example.test', false);
        $this->get('/templates?page=1&utm_source=test')->assertOk()
            ->assertSee('<link rel="canonical" href="https://studio.example.test/templates">', false);
        $this->get('/templates?page=bad')->assertNotFound();
        $this->get('/templates?page=2')->assertNotFound();
        $this->get('/categories')->assertOk()->assertSee('Traditional');
        $this->get('/categories/traditional')->assertOk()->assertSee('Royal Gold')->assertDontSee('Hidden design');
        $this->get('/templates/royal-gold')->assertOk()->assertSee('royal-gold-v1')
            ->assertSee('BreadcrumbList')->assertSee('property="og:title" content="Royal Gold"', false);
        $this->get('/templates/hidden-design')->assertNotFound();
        $this->get('/about')->assertOk();
        $this->get('/privacy-policy')->assertOk()->assertSee('Inquiries and RSVPs');
        $this->get('/terms-and-conditions')->assertOk()->assertSee('Information you provide');
        $this->get('/robots.txt')->assertOk()->assertSee('Sitemap: https://studio.example.test/sitemap.xml')
            ->assertDontSee('Disallow: /invite');
        $sitemap = $this->get('/sitemap.xml')->assertOk()->streamedContent();
        self::assertStringNotContainsString('https://studio.example.test/templates/royal-gold', $sitemap);
        self::assertStringContainsString('https://studio.example.test/templates</loc>', $sitemap);
        self::assertStringContainsString('https://studio.example.test/categories/traditional', $sitemap);
        self::assertStringNotContainsString('hidden-design', $sitemap);
        self::assertStringNotContainsString('/invite/', $sitemap);

        $this->get('/contact?template=royal-gold')->assertOk()->assertSee('name="template_id" value="'.$active->id.'"', false);
        $this->app->instance('env', 'local');
        $this->post('/contact', ['name' => 'Site visitor', 'email' => 'visitor@example.test'])->assertStatus(419);
        $token = $this->getJson('/api/v1/csrf-token')->assertOk()->json('data.token');
        $this->post('/contact', ['_token' => $token, 'name' => ['bad input']])
            ->assertRedirect(route('site.contact'))->assertSessionHasErrors('name');
        $this->get('/contact')->assertOk();
        $this->post('/contact', ['privacy_consent'=>true, '_token' => $token, 'name' => 'Site visitor', 'email' => 'visitor@example.test', 'template_id' => $active->id])
            ->assertStatus(303)->assertRedirect(route('site.contact'));
        $this->get('/contact')->assertOk()->assertSee('Thank you for your inquiry.');
        $this->assertDatabaseHas('leads', ['name' => 'Site visitor', 'template_id' => $active->id, 'status' => 'new']);
    }

    private function verifyTemplateManagement(): int
    {
        $base = '/api/v1/admin';
        $category = $this->postJson($base.'/categories', ['name' => 'Traditional', 'slug' => 'traditional'])
            ->assertCreated()->json('data.id');
        $record = ['name' => 'Royal Gold', 'slug' => 'royal-gold', 'category_id' => $category];
        $id = $this->postJson($base.'/templates', $record)->assertCreated()->assertJsonPath('data.active', false)->json('data.id');
        unset($record['slug']);
        $endpoint = $base.'/templates/'.$id;
        $this->putJson($endpoint, $record + ['active' => true])->assertConflict();
        $this->postJson($endpoint.'/versions', ['renderer_key' => 'unshipped-v1'])->assertUnprocessable();
        $first = $this->postJson($endpoint.'/versions', ['renderer_key' => 'royal-gold-v1'])
            ->assertCreated()->assertJsonPath('data.version', 1)->json('data.id');
        $this->postJson($endpoint.'/versions', ['renderer_key' => 'royal-gold-v2'])
            ->assertCreated()->assertJsonPath('data.version', 2);
        $this->postJson($endpoint.'/versions', ['renderer_key' => 'royal-gold-v1'])->assertUnprocessable();
        $this->getJson($base.'/templates')->assertOk()->assertJsonPath('data.0.latest_version.renderer_key', 'royal-gold-v2');
        $this->getJson($endpoint.'/versions')->assertOk()->assertJsonPath('data.1.id', $first)
            ->assertJsonPath('data.1.defaults.theme.accent', '#e6be74');
        $this->putJson($endpoint, $record + ['active' => true])->assertOk()->assertJsonPath('data.active', true);
        $this->postJson('/api/v1/inquiries', ['privacy_consent'=>true, 'name' => 'Catalog inquiry', 'email' => 'lead@example.test', 'template_id' => $id])
            ->assertCreated();
        $this->assertDatabaseHas('leads', ['name' => 'Catalog inquiry', 'template_id' => $id]);
        $this->getJson($base.'/templates/choices')->assertOk()->assertJsonPath('data.0.id', $id);
        $this->putJson($endpoint, $record + ['active' => false])->assertOk();
        $this->getJson($base.'/templates/choices')->assertOk()->assertJsonCount(0, 'data');
        $this->getJson($base.'/templates/counts')->assertOk()->assertJsonPath('data.total', 1);
        $this->postJson('/api/v1/inquiries', ['name' => 'Inactive catalog inquiry', 'email' => 'lead@example.test', 'template_id' => $id])
            ->assertUnprocessable()->assertJsonValidationErrors('template_id');
        $this->assertDatabaseHas('template_versions', ['id' => $first, 'renderer_key' => 'royal-gold-v1']);
        $this->putJson($endpoint, $record + ['active' => true])->assertOk();

        return $first;
    }

    private function verifyInvitations(int $version): void
    {
        $this->withoutVite();
        $lead = \App\Modules\Leads\Infrastructure\Lead::query()->where('name', 'Catalog inquiry')->firstOrFail();
        $base = '/api/v1/admin/invitations';
        $this->getJson($base.'/choices')->assertOk()->assertJsonPath('data.0.versions.1.id', $version);
        $conversion = '/api/v1/admin/leads/'.$lead->id.'/convert';
        $content = [
            'response_email' => 'organiser@example.test', 'bride' => 'Amara', 'groom' => 'Julian', 'wedding_date' => '2027-09-18',
            'timezone' => 'UTC', 'venue' => 'Orchid House', 'map_url' => 'https://www.google.com/maps/place/Orchid',
            'rsvp' => ['call' => true, 'whatsapp' => true, 'form' => true, 'name' => 'Amara', 'mobile' => '+919876543210'],
            'sharing' => ['mode' => 'default'],
        ];
        $draft = $this->postJson($conversion, ['content' => $content, 'template_version_id' => $version])
            ->assertOk()->assertJsonPath('data.status', 'draft')->assertJsonPath('data.template_version.renderer_key', 'royal-gold-v1')
            ->json('data');
        self::assertMatchesRegularExpression('/\A[a-f0-9]{32}\z/', $draft['public_id']);
        $id = $draft['id'];
        $public = '/invite/'.$draft['public_id'];
        $this->postJson($conversion, ['content' => $content, 'template_version_id' => $version])
            ->assertOk()->assertJsonPath('data.id', $id);
        $this->assertDatabaseCount('invitations', 1);
        $this->assertDatabaseHas('leads', ['id' => $lead->id, 'status' => 'converted', 'converted_invitation_id' => $id]);
        $this->get($public)->assertNotFound()->assertHeader('X-Robots-Tag', 'noindex');
        $this->get('/admin/invitations/'.$id.'/preview')->assertOk()->assertSee('Admin preview')->assertDontSee('Send RSVP');
        $draftCopy = $this->postJson($base.'/'.$id.'/duplicate')->assertCreated()
            ->assertJsonPath('data.status', 'draft')->assertJsonPath('data.template_version_id', $version)->json('data');
        self::assertNotSame($draft['public_id'], $draftCopy['public_id']);
        $this->putJson($base.'/'.$id.'/state', ['status' => 'published', 'revision' => 1])->assertOk();
        $this->get($public)->assertOk()->assertHeader('X-Robots-Tag', 'noindex')->assertHeader('Cache-Control', 'no-store, private')
            ->assertSee('Julian & Amara')->assertSee('Saturday, 18 September 2027')
            ->assertSee('royal-gold-v1')->assertSee('https://wa.me/919876543210', false);
        $this->getJson($base.'/counts')->assertOk()->assertExactJson(['data' => ['total' => 2, 'active' => 1]]);

        $guest = ['privacy_consent'=>true,'submission_token' => str_repeat('a', 32), 'guest_name' => 'Guest One', 'attending' => true, 'guest_count' => 2];
        $this->app->instance('env', 'local');
        $this->postJson($public.'/rsvp', $guest)->assertStatus(419)->assertHeader('X-Robots-Tag', 'noindex');
        $token = $this->getJson('/api/v1/csrf-token')->assertOk()->json('data.token');
        $this->withHeader('X-CSRF-TOKEN', $token);
        $this->postJson($public.'/rsvp', $guest)->assertOk();
        $this->postJson($public.'/rsvp', $guest)->assertOk();
        $this->assertDatabaseCount('rsvp_responses', 1);
        $this->getJson($base.'/'.$id.'/responses')->assertOk()->assertJsonPath('data.0.guest_name', 'Guest One')
            ->assertJsonMissingPath('data.0.submission_token');
        $this->postJson($public.'/rsvp', [
            'privacy_consent'=>true, 'submission_token' => str_repeat('b', 32), 'guest_name' => 'Guest Two', 'attending' => false,
        ])->assertOk();
        $this->assertDatabaseHas('rsvp_responses', ['guest_name' => 'Guest Two', 'attending' => false, 'guest_count' => 0]);
        $this->getJson($base.'/'.$draftCopy['id'].'/responses')->assertOk()->assertJsonCount(0, 'data');
        $this->putJson($base.'/'.$id, ['content' => $content, 'template_version_id' => $version, 'revision' => 2])->assertUnprocessable();

        $content['sharing'] = ['mode' => 'generic'];
        $content['rsvp']['form'] = false;
        $this->putJson($base.'/'.$id, ['content' => $content, 'revision' => 2])->assertOk();
        $this->get($public)->assertOk()->assertSee('content="Wedding invitation"', false)->assertDontSee('Send RSVP');
        $this->postJson($public.'/rsvp', $guest)->assertNotFound();
        $this->putJson($base.'/'.$id.'/state', ['status' => 'disabled', 'revision' => 2])->assertConflict();
        $this->putJson($base.'/'.$id.'/state', ['status' => 'disabled', 'revision' => 3])->assertOk();
        $this->get($public)->assertNotFound();
        $this->putJson($base.'/'.$id.'/state', ['status' => 'published', 'revision' => 4])->assertOk();
        $this->get($public)->assertOk();
        $this->verifyFeatureFlags($id, $public, $lead->fresh()->template_id, $content);
        $this->verifyDynamicSections($id, $public, $content);
        $this->verifyMedia($id, $public, $lead->fresh()->template_id, $content);
        $this->app->instance('env', 'testing');
    }

    private function verifyFeatureFlags(int $id, string $public, int $templateId, array $content): void
    {
        $this->withServerVariables(['REMOTE_ADDR' => '203.0.113.24']);
        $base = '/api/v1/admin';
        $global = $base.'/features';
        $template = $base.'/templates/'.$templateId.'/features';
        $invitation = $base.'/invitations/'.$id.'/features';

        $content['rsvp']['form'] = true;
        $content['bride_father'] = 'Parent Name';
        $this->putJson($base.'/invitations/'.$id, ['content' => $content, 'revision' => 5])->assertOk();
        $this->getJson($global)->assertOk()->assertJsonCount(15, 'data');
        $this->putJson($global.'/unknown', ['enabled' => true])->assertNotFound();
        $this->putJson($global.'/rsvp', ['enabled' => null])->assertUnprocessable();
        $this->get($public)->assertSee('Parent Name')->assertSee('Open Google Maps')->assertSee('Send RSVP');

        $this->putJson($global.'/rsvp', ['enabled' => false])->assertNoContent();
        $this->putJson($template.'/rsvp', ['enabled' => true])->assertNoContent();
        $this->putJson($invitation.'/rsvp', ['enabled' => true])->assertNoContent();
        $this->getJson($invitation)->assertJsonFragment(['key' => 'rsvp', 'global' => false, 'template' => true, 'invitation' => true, 'enabled' => false, 'denied_by' => 'global']);
        $this->get($public)->assertDontSee('Send RSVP')->assertDontSee('RSVP on WhatsApp');
        $guest = ['privacy_consent'=>true,'submission_token' => str_repeat('c', 32), 'guest_name' => 'Guest Three', 'attending' => false];
        $this->postJson($public.'/rsvp', $guest)->assertNotFound();

        $this->putJson($global.'/rsvp', ['enabled' => true])->assertNoContent();
        $this->putJson($template.'/rsvp', ['enabled' => false])->assertNoContent();
        $this->getJson($invitation)->assertJsonFragment(['key' => 'rsvp', 'enabled' => false, 'denied_by' => 'template']);
        $this->postJson($public.'/rsvp', $guest)->assertNotFound();

        $this->putJson($template.'/rsvp', ['enabled' => null])->assertNoContent();
        $this->putJson($invitation.'/rsvp', ['enabled' => false])->assertNoContent();
        $this->getJson($invitation)->assertJsonFragment(['key' => 'rsvp', 'template' => null, 'invitation' => false, 'denied_by' => 'invitation']);
        $this->postJson($public.'/rsvp', $guest)->assertNotFound();
        $this->putJson($invitation.'/parents', ['enabled' => false])->assertNoContent();
        $this->putJson($template.'/google_maps', ['enabled' => false])->assertNoContent();
        $this->get($public)->assertDontSee('Parent Name')->assertDontSee('Open Google Maps')->assertDontSee('Send RSVP');
        $copy = $this->postJson($base.'/invitations/'.$id.'/duplicate')->assertCreated()->json('data.id');
        $this->getJson($base.'/invitations/'.$copy.'/features')
            ->assertJsonFragment(['key' => 'rsvp', 'invitation' => false, 'denied_by' => 'invitation']);

        $this->putJson($invitation.'/rsvp', ['enabled' => null])->assertNoContent();
        $this->putJson($invitation.'/parents', ['enabled' => null])->assertNoContent();
        $this->putJson($template.'/google_maps', ['enabled' => null])->assertNoContent();
        $this->get($public)->assertSee('Parent Name')->assertSee('Open Google Maps')->assertSee('Send RSVP');
        $this->postJson($public.'/rsvp', $guest)->assertOk();
    }

    private function verifyDynamicSections(int $id, string $public, array $content): void
    {
        $admin = '/api/v1/admin';
        $resource = $admin.'/invitations/'.$id;
        $endpoint = $resource.'/sections';
        $section = fn (string $type, array $payload) => [
            'id' => (string) \Illuminate\Support\Str::uuid(), 'type' => $type, 'version' => 1, 'payload' => $payload,
        ];
        $items = [
            $section('custom', ['title' => 'Travel note', 'content' => '<script>alert(1)</script>']),
            $section('bismillah', ['arabic' => 'بِسْمِ اللَّهِ', 'meaning' => 'In the name of Allah']),
            $section('nikah', ['date' => '2027-09-17', 'time' => '16:00', 'venue' => 'Wedding Hall']),
            $section('countdown', []),
            $section('best_compliments', ['names' => ['Abdul Rahman', 'Mohamed Ali', 'Fathima Beevi']]),
        ];

        $this->getJson($admin.'/invitations/section-types')->assertOk()->assertJsonPath('data.custom.version', 1);
        $this->putJson($endpoint, ['revision' => 6, 'sections' => [$items[0], $items[0]]])
            ->assertUnprocessable()->assertJsonValidationErrors('sections.0.id');
        $this->putJson($endpoint, ['revision' => 6, 'sections' => [$section('custom', ['title' => 'Missing content'])]])
            ->assertUnprocessable()->assertJsonValidationErrors('sections.0.payload.content');
        $this->putJson($endpoint, ['revision' => 6, 'sections' => [$section('bismillah', ['arabic' => ' ', 'meaning' => ' '])]])
            ->assertUnprocessable();
        $this->putJson($endpoint, ['revision' => 6, 'sections' => [$section('custom', ['title' => 'Note', 'content' => 'Text', 'html' => 'ignored'])]])
            ->assertUnprocessable()->assertJsonValidationErrors('sections.0.payload');
        $this->putJson($endpoint, ['revision' => 6, 'sections' => [array_replace($items[0], ['version' => 2])]])
            ->assertUnprocessable()->assertJsonValidationErrors('sections.0.version');
        $this->putJson($endpoint, ['revision' => 6, 'sections' => [$section('custom', ['title' => 'Large', 'content' => str_repeat('x', 262144)])]])
            ->assertStatus(413);
        $this->putJson($endpoint, ['revision' => 6, 'sections' => $items])->assertOk()
            ->assertJsonPath('data.content.sections.0.id', $items[0]['id'])->assertJsonPath('data.revision', 7);
        $this->putJson($endpoint, ['revision' => 6, 'sections' => []])->assertConflict();
        $this->get($public)->assertOk()->assertSeeInOrder(['Travel note', 'Bismillah', 'Nikah details', 'Countdown', 'Best compliments'])
            ->assertSee('بِسْمِ اللَّهِ')->assertSee('Fathima Beevi')->assertSee('dir="rtl"', false)
            ->assertSee('data-countdown="2027-09-18T00:00:00+00:00"', false)
            ->assertDontSee('<script>alert(1)</script>', false);
        $this->putJson($admin.'/invitations/'.$id.'/features/custom_sections', ['enabled' => false])->assertNoContent();
        $this->get($public)->assertDontSee('Travel note')->assertSee('Bismillah');
        $this->putJson($admin.'/invitations/'.$id.'/features/custom_sections', ['enabled' => null])->assertNoContent();
        $this->get($public)->assertSee('Travel note');
        $this->putJson($resource, ['revision' => 7, 'content' => $content])->assertOk()
            ->assertJsonPath('data.content.sections.0.id', $items[0]['id']);
        $this->putJson($endpoint, ['revision' => 8, 'sections' => array_reverse($items)])->assertOk();
        $this->get($public)->assertSeeInOrder(['Best compliments', 'Countdown', 'Nikah details', 'Bismillah', 'Travel note']);
        $this->putJson($endpoint, ['revision' => 9, 'sections' => []])->assertOk();
        $this->get($public)->assertDontSee('Travel note')->assertSee('Amara');
    }

    private function verifyMedia(int $id, string $public, int $templateId, array $content): void
    {
        config(['media.disk' => 'media-local']);
        $disk = \Illuminate\Support\Facades\Storage::fake('media-local');
        \Illuminate\Support\Facades\Queue::fake();
        $base = '/api/v1/admin';
        $this->post($base.'/media', [
            'label' => 'Wrong file',
            'file' => \Illuminate\Http\UploadedFile::fake()->createWithContent('picture.jpg', '<html>Not an image</html>'),
        ], ['Accept' => 'application/json'])->assertUnprocessable();
        $asset = $this->post($base.'/media', [
            'label' => 'Couple portrait', 'file' => \Illuminate\Http\UploadedFile::fake()->image('couple.png', 960, 640),
        ], ['Accept' => 'application/json'])->assertStatus(202)->assertJsonPath('data.status', 'pending')->json('data');
        $key = $asset['public_id'];
        $prefix = 'media/'.$key;
        $disk->assertExists($prefix.'/source');
        $this->get($base.'/media/'.$key.'/main')->assertNotFound();
        $job = new \App\Modules\Media\Application\ProcessMedia($asset['id']);
        $this->app->call([$job, 'handle']);
        $this->app->call([$job, 'handle']);
        $disk->assertMissing($prefix.'/source');
        $disk->assertExists([$prefix.'/main', $prefix.'/thumb', $prefix.'/share']);
        self::assertSame(480, getimagesizefromstring($disk->get($prefix.'/thumb'))[0]);
        $this->get($base.'/media/'.$key.'/main')->assertOk()->assertHeader('Content-Type', 'image/webp');

        $gallery = $base.'/invitations/'.$id.'/media/gallery';
        $image = $public.'/media/gallery/'.$key.'/main';
        $this->get($image)->assertNotFound();
        $this->putJson($gallery, ['revision' => 10, 'assets' => [$key]])->assertOk()->assertJsonPath('revision', 11);
        $this->putJson($gallery, ['revision' => 10, 'assets' => []])->assertConflict();
        $this->get($public)->assertDontSee('<h2>Gallery</h2>', false)->assertDontSee($image, false);
        $this->get($image, ['Range' => 'bytes=0-11'])->assertStatus(206)->assertHeader('Content-Length', '12')
            ->assertHeader('X-Robots-Tag', 'noindex');
        $this->get($image, ['Range' => 'bytes=99999999-'])->assertStatus(416);
        $this->putJson($base.'/features/gallery', ['enabled' => false])->assertNoContent();
        $this->get($image)->assertNotFound();
        $this->get($public)->assertDontSee('Wedding gallery photo');
        $this->putJson($base.'/features/gallery', ['enabled' => true])->assertNoContent();
        $this->deleteJson($base.'/media/'.$key)->assertConflict();

        $this->putJson($base.'/templates/'.$templateId.'/media/thumbnail', ['assets' => [$key]])->assertOk();
        $this->get('/template-art/royal-gold/thumbnail/'.$key.'/thumb')->assertOk();
        $templateShareImage = rtrim(config('app.url'), '/').'/template-art/royal-gold/thumbnail/'.$key.'/share';
        $this->get('/templates/royal-gold/demo')->assertOk()
            ->assertSee('property="og:image" content="'.$templateShareImage.'"', false);
        $social = $base.'/invitations/'.$id.'/media/social';
        $shareImage = $public.'/media/social/'.$key.'/share';
        $this->putJson($social, ['revision' => 11, 'assets' => [$key]])->assertOk();
        $this->get($shareImage)->assertNotFound();
        $content['sharing'] = ['mode' => 'custom', 'title' => 'Wedding invitation'];
        $this->putJson($base.'/invitations/'.$id, ['revision' => 12, 'content' => $content])->assertOk();
        $this->get($public)->assertSee('property="og:image"', false)->assertSee($shareImage, false);
        $this->get($shareImage)->assertOk()->assertHeader('Content-Type', 'image/jpeg');

        $copy = $this->postJson($base.'/invitations/'.$id.'/duplicate')->assertCreated()->json('data.id');
        $this->getJson($base.'/invitations/'.$copy.'/media')->assertJsonPath('data.gallery.0.public_id', $key);
        $this->putJson($base.'/invitations/'.$id.'/state', ['revision' => 13, 'status' => 'disabled'])->assertOk();
        $this->get($image)->assertNotFound();
        $this->putJson($base.'/invitations/'.$id.'/state', ['revision' => 14, 'status' => 'published'])->assertOk();
        $this->get($image)->assertOk();

        $unused = \App\Modules\Media\Infrastructure\MediaAsset::query()->create([
            'public_id' => str_repeat('d', 32), 'label' => 'Old orphan', 'kind' => 'image', 'source_mime' => 'image/png',
        ]);
        $unused->forceFill(['status' => 'failed', 'updated_at' => now()->subDays(45)])->save();
        $disk->put($unused->prefix().'/source', 'orphan');
        $this->artisan('media:prune', ['--dry-run' => true])->expectsOutput($unused->public_id)->assertSuccessful();
        $disk->assertExists($unused->prefix().'/source');
        $this->artisan('media:prune')->assertSuccessful();
        $disk->assertMissing($unused->prefix().'/source');
        $disk->assertExists($prefix.'/main');
    }

    public function test_login_requires_a_csrf_token_and_is_rate_limited(): void
    {
        $this->app->instance('env', 'local');

        $credentials = ['email' => 'operator@example.test', 'password' => 'incorrect'];
        $this->postJson('/admin/login', $credentials)->assertStatus(419);
        $token = $this->getJson('/api/v1/csrf-token')->assertOk()->json('data.token');
        $this->withHeader('X-CSRF-TOKEN', $token);

        for ($attempt = 0; $attempt < 5; $attempt++) {
            $this->postJson('/admin/login', $credentials)->assertUnprocessable();
        }

        $this->postJson('/admin/login', $credentials)->assertTooManyRequests();
    }

    public function test_music_can_be_chosen_at_creation_and_changed_without_overriding_parent_disables(): void
    {
        $this->withoutVite();
        $operator = $this->provisionOperator();
        $operator->forceFill(['two_factor_secret' => encrypt('test-secret'), 'two_factor_confirmed_at' => now()])->save();
        $this->actingAs($operator)->withSession(['identity.verified_factor' => hash('sha256', $operator->two_factor_secret)]);
        $this->artisan('catalog:install-templates', ['keys' => ['midnight-moon-v1']])->assertSuccessful();
        $version = \App\Modules\Catalog\Infrastructure\TemplateVersion::query()->where('renderer_key', 'midnight-moon-v1')->sole();
        $content = ['groom'=>'Customer Groom','bride'=>'Customer Bride','wedding_date'=>'2029-10-20','wedding_time'=>'14:30',
            'timezone'=>'Asia/Kolkata','venue'=>'Customer Venue','rsvp'=>['call'=>false,'whatsapp'=>false,'form'=>false], 'sharing'=>['mode'=>'default']];
        $musicId = DB::table('features')->where('key', 'music')->value('id');
        foreach ([false, true] as $on) {
            $id = $this->postJson('/api/v1/admin/invitations', ['template_version_id'=>$version->id,'content'=>$content,'music_enabled'=>$on])->assertCreated()->json('data.id');
            $this->assertDatabaseHas('invitation_features', ['invitation_id'=>$id,'feature_id'=>$musicId,'enabled'=>$on]);
            self::assertSame($on, app(\App\Modules\Features\FeatureFlags::class)->resolve($version->template_id,$id)['music']['enabled']);
        }
        $this->putJson('/api/v1/admin/invitations/'.$id.'/features/music', ['enabled'=>false])->assertNoContent();
        self::assertFalse(app(\App\Modules\Features\FeatureFlags::class)->resolve($version->template_id,$id)['music']['enabled']);
        $this->putJson('/api/v1/admin/invitations/'.$id.'/features/music', ['enabled'=>true])->assertNoContent();
        DB::table('template_features')->insert(['template_id'=>$version->template_id,'feature_id'=>$musicId,'enabled'=>false]);
        self::assertSame('template', app(\App\Modules\Features\FeatureFlags::class)->resolve($version->template_id,$id)['music']['denied_by']);
        DB::table('features')->where('id',$musicId)->update(['enabled'=>false]);
        self::assertSame('global', app(\App\Modules\Features\FeatureFlags::class)->resolve($version->template_id,$id)['music']['denied_by']);
        $this->postJson('/api/v1/admin/invitations', ['template_version_id'=>$version->id,'content'=>$content,'music_enabled'=>'invalid'])->assertUnprocessable();
    }

    public function test_hindu_tamil_sections_colors_and_event_names_are_persisted_and_hidden_server_side(): void
    {
        $this->withoutVite();
        $operator=$this->provisionOperator();
        $operator->forceFill(['two_factor_secret'=>encrypt('test-secret'),'two_factor_confirmed_at'=>now()])->save();
        $this->actingAs($operator)->withSession(['identity.verified_factor'=>hash('sha256',$operator->two_factor_secret)]);
        $keys=['hindu-royal-v1','hindu-rose-v1','tamil-silk-v1','tamil-kolam-v1'];
        $this->artisan('catalog:install-templates',['keys'=>$keys])->assertSuccessful();
        $this->artisan('catalog:install-templates',['keys'=>$keys])->assertSuccessful();
        foreach ($keys as $key) {
            $version=\App\Modules\Catalog\Infrastructure\TemplateVersion::query()->where('renderer_key',$key)->sole();
            self::assertSame(1,\App\Modules\Catalog\Infrastructure\Template::query()->findOrFail($version->template_id)->versions()->count());
            $content=['response_email'=>'customer@example.test','groom'=>'Customer Groom','bride'=>'Customer Bride','groom_father'=>'Private parent','wedding_date'=>'2029-10-20','wedding_time'=>'14:30','timezone'=>'Asia/Kolkata','venue'=>'Customer Venue','theme_color'=>'emerald','rsvp'=>['call'=>false,'whatsapp'=>false,'form'=>true],'sharing'=>['mode'=>'default']];
            $record=$this->postJson('/api/v1/admin/invitations',['template_version_id'=>$version->id,'content'=>$content])->assertCreated()->json('data');
            $id=$record['id'];
            $items=$record['content']['sections'];
            foreach($items as &$item){if($item['type']==='event'){self::assertSame('2029-10-20',$item['payload']['date']);self::assertSame('Customer Venue',$item['payload']['venue']);$item['payload']['title']='Custom Wedding Name';}if(in_array($item['type'],['hero','blessings','captured_moments','rsvp_block','couple_story']))$item['enabled']=false;}
            unset($item);
            $this->putJson('/api/v1/admin/invitations/'.$id.'/sections',['revision'=>1,'sections'=>$items])->assertOk()->assertJsonPath('data.content.theme_color','emerald');
            $this->putJson('/api/v1/admin/invitations/'.$id.'/state',['revision'=>2,'status'=>'published'])->assertOk();
            $path='/invite/'.\App\Modules\Invitations\Infrastructure\Invitation::query()->findOrFail($id)->public_id;
            $response=$this->get($path)->assertOk()->assertDontSee('Private parent')->assertDontSee('Send RSVP')->assertSee('Custom Wedding Name');
            $render=$response->viewData('render');self::assertSame('emerald',$render['themeColor']);self::assertArrayNotHasKey('gallery',$render);self::assertNull($render['rsvp']);self::assertNotContains('captured_moments',array_column($render['sections'],'type'));self::assertFalse($render['features']['parents']);
            self::assertNotContains('hero',array_column($render['sections'],'type'));
            $this->postJson($path.'/rsvp',[])->assertNotFound();
            $this->putJson('/api/v1/admin/invitations/'.$id,['revision'=>3,'content'=>array_replace($content,['theme_color'=>'javascript:alert(1)'])])->assertUnprocessable();
            foreach($items as &$item){$item['enabled']=true;if($item['type']==='event')$item['show_name']=false;}unset($item);
            $this->putJson('/api/v1/admin/invitations/'.$id.'/sections',['revision'=>3,'sections'=>$items])->assertOk();
            $restored=$this->get($path)->assertOk()->assertSee('Private parent')->assertSee('Send RSVP')->viewData('render');
            self::assertContains('hero',array_column($restored['sections'],'type'));
            foreach($restored['sections'] as $item){if($item['type']==='event')self::assertFalse($item['show_name']);}
        }
    }

    public function test_placeholders_preserve_muslim_prayers_and_saved_customer_sections(): void
    {
        $this->withoutVite();
        $operator=$this->provisionOperator();
        $placeholder=\App\Modules\Invitations\Domain\InvitationPlaceholders::PRAYER;
        $this->artisan('catalog:install-templates',['keys'=>['fouzan-jasmine-v1','hindu-rose-v1','tamil-silk-v1']])->assertSuccessful();
        foreach(['fouzan-jasmine-v1','hindu-rose-v1','tamil-silk-v1'] as $key){
            $version=\App\Modules\Catalog\Infrastructure\TemplateVersion::query()->where('renderer_key',$key)->sole();
            $demo=app(\App\Modules\Catalog\Application\TemplateDemo::class)->render($version);
            $type=$key==='fouzan-jasmine-v1'?'bismillah':'hero';$field=$type==='hero'?'invocation':'arabic';
            $sample=collect($demo['sections'])->firstWhere('type',$type);
            $expectedDemo=$type==='bismillah'?collect($version->defaults['demo']['sections'])->firstWhere('type',$type)['payload'][$field]:$placeholder;
            $expectedStarter=$type==='bismillah'?collect($version->defaults['initial_sections'])->firstWhere('type',$type)['payload'][$field]:$placeholder;
            self::assertSame($expectedDemo,$sample['payload'][$field]);
            $invite=app(\App\Modules\Invitations\Application\CreateInvitation::class)->handle($operator->id,$version->id,['groom'=>'Customer','bride'=>'Partner','wedding_date'=>'2029-10-20','timezone'=>'Asia/Kolkata','rsvp'=>['call'=>false,'whatsapp'=>false,'form'=>false],'sharing'=>['mode'=>'default']]);
            if($type==='bismillah'){foreach(['bismillah','dua_1','dua_2'] as $prayerType){$originalDemo=collect($version->defaults['demo']['sections'])->firstWhere('type',$prayerType);if($originalDemo)self::assertSame($originalDemo['payload'],collect($demo['sections'])->firstWhere('type',$prayerType)['payload']);$originalStarter=collect($version->defaults['initial_sections'])->firstWhere('type',$prayerType);if($originalStarter)self::assertSame($originalStarter['payload'],collect($invite->content['sections'])->firstWhere('type',$prayerType)['payload']);}}
            $content=$invite->content;foreach($content['sections'] as &$section){if($section['type']===$type){self::assertSame($expectedStarter,$section['payload'][$field]);$section['payload'][$field]='Our saved personal prayer';}}unset($section);
            $invite->forceFill(['content'=>$content,'status'=>'published'])->save();
            $render=$this->get('/invite/'.$invite->public_id)->assertOk()->viewData('render');
            self::assertSame('Our saved personal prayer',collect($render['sections'])->firstWhere('type',$type)['payload'][$field]);
            $copy=app(\App\Modules\Invitations\Application\CreateInvitation::class)->duplicate($invite,$operator->id);
            self::assertSame('Our saved personal prayer',collect($copy->content['sections'])->firstWhere('type',$type)['payload'][$field]);
            self::assertNotSame($placeholder,collect($version->defaults['initial_sections'])->firstWhere('type',$type)['payload'][$field]);
        }
    }

    public function test_palace_updates_publish_new_versions_without_changing_pinned_invitations(): void
    {
        $this->withoutVite();$operator=$this->provisionOperator();
        foreach (['hindu','muslim'] as $faith) {
            $this->artisan('catalog:install-templates',['keys'=>['palace-'.$faith.'-v1']])->assertSuccessful();
            $template=\App\Modules\Catalog\Infrastructure\Template::query()->where('slug','palace-'.$faith)->sole();
            $old=$template->latestVersion;
            $invite=app(\App\Modules\Invitations\Application\CreateInvitation::class)->handle($operator->id,$old->id,['groom'=>'Customer','bride'=>'Partner','wedding_date'=>'2029-10-20','timezone'=>'Asia/Kolkata','rsvp'=>['call'=>false,'whatsapp'=>false,'form'=>false],'sharing'=>['mode'=>'default']]);
            $invite->forceFill(['status'=>'published'])->save();$original=$invite->content;$url='/invite/'.$invite->public_id;
            $this->artisan('catalog:install-templates',['keys'=>['palace-'.$faith.'-v2']])->assertSuccessful();
            $this->artisan('catalog:install-templates',['keys'=>['palace-'.$faith.'-v2']])->assertSuccessful();
            self::assertSame(2,$template->versions()->count());self::assertSame('palace-'.$faith.'-v2',$template->fresh()->latestVersion->renderer_key);
            $this->get('/templates/palace-'.$faith.'/demo')->assertOk()->assertSee('palace-'.$faith.'-v2');
            $this->get($url)->assertOk()->assertSee('data-invitation-template="palace-'.$faith.'-v1"',false);
            self::assertSame($old->id,$invite->fresh()->template_version_id);self::assertSame($original,$invite->fresh()->content);
        }
    }

    public function test_christian_collection_sections_links_and_customer_defaults(): void
    {
        $this->withoutVite();
        $operator=$this->provisionOperator();
        $operator->forceFill(['two_factor_secret'=>encrypt('test-secret'),'two_factor_confirmed_at'=>now()])->save();
        $this->actingAs($operator)->withSession(['identity.verified_factor'=>hash('sha256',$operator->two_factor_secret)]);
        $keys=['christian-lily-v1','christian-rose-v1','christian-cathedral-v1','christian-cloister-v1'];
        $this->artisan('catalog:install-templates',['keys'=>$keys])->assertSuccessful();
        $this->artisan('catalog:install-templates',['keys'=>$keys])->assertSuccessful();
        $category=\App\Modules\Catalog\Infrastructure\Category::query()->where('slug','christian-weddings')->sole();
        self::assertSame('Christian Weddings',$category->name);
        foreach($keys as $key){
            $version=\App\Modules\Catalog\Infrastructure\TemplateVersion::query()->where('renderer_key',$key)->sole();
            $template=\App\Modules\Catalog\Infrastructure\Template::query()->findOrFail($version->template_id);
            self::assertSame($category->id,$template->category_id);self::assertSame(1,$template->versions()->count());
            $this->get('/templates/'.$template->slug.'/demo')->assertOk()->assertHeader('X-Robots-Tag','noindex');
            $content=['response_email'=>'customer@example.test','groom'=>'Customer Groom','bride'=>'Customer Bride','groom_father'=>'Private Christian Parent','wedding_date'=>'2029-10-20','wedding_time'=>'14:30','timezone'=>'Asia/Kolkata','venue'=>'Customer Church','address'=>'Customer Address','theme_color'=>'rose','rsvp'=>['call'=>false,'whatsapp'=>false,'form'=>true],'sharing'=>['mode'=>'default']];
            $record=$this->postJson('/api/v1/admin/invitations',['template_version_id'=>$version->id,'content'=>$content,'music_enabled'=>false])->assertCreated()->json('data');
            $id=$record['id'];$sections=$record['content']['sections'];
            self::assertStringNotContainsString('Bengaluru',json_encode($sections));
            self::assertStringNotContainsString('Nathan',json_encode($sections));
            foreach($sections as &$section){
                if($section['type']==='event'){self::assertSame('2029-10-20',$section['payload']['date']);self::assertSame('Customer Church',$section['payload']['venue']);$section['payload']['title']='Our Custom Ceremony';$section['show_name']=false;}
                if($section['type']==='scripture')$section['payload']['verse']='Our personal Bible verse';
                if($section['type']==='livestream'){$section['enabled']=true;$section['payload']['url']='https://www.youtube.com/watch?v=sample-ceremony';}
            }unset($section);
            $this->putJson('/api/v1/admin/invitations/'.$id.'/sections',['revision'=>1,'sections'=>$sections])->assertOk();
            $this->putJson('/api/v1/admin/invitations/'.$id.'/state',['revision'=>2,'status'=>'published'])->assertOk();
            $invitation=\App\Modules\Invitations\Infrastructure\Invitation::query()->findOrFail($id);$path='/invite/'.$invitation->public_id;
            $film=\App\Modules\Media\Infrastructure\MediaAsset::query()->create(['public_id'=>bin2hex(random_bytes(16)),'label'=>'Customer film','kind'=>'video','source_mime'=>'video/mp4']);
            $film->forceFill(['status'=>'ready','variants'=>['main'=>['bytes'=>10,'mime'=>'video/mp4'],'poster'=>['bytes'=>1,'mime'=>'image/jpeg']]])->save();
            DB::table('invitation_media')->insert(['invitation_id'=>$id,'media_asset_id'=>$film->id,'slot'=>'video','position'=>0]);
            $filmPath=$path.'/media/video/'.$film->public_id.'/main';
            $this->head($filmPath)->assertOk();
            $render=$this->get($path)->assertOk()->assertSee('Our personal Bible verse')->assertSee('https://www.youtube.com/watch?v=sample-ceremony')->assertSee('Send RSVP')->viewData('render');
            self::assertSame('rose',$render['themeColor']);self::assertNull($render['musicUrl']);
            foreach($render['sections'] as $s)if($s['type']==='event')self::assertFalse($s['show_name']);
            foreach(['javascript:alert(1)','http://example.test/live'] as $unsafe){
                $invalid=$sections;foreach($invalid as &$s)if($s['type']==='livestream')$s['payload']['url']=$unsafe;unset($s);
                $this->putJson('/api/v1/admin/invitations/'.$id.'/sections',['revision'=>3,'sections'=>$invalid])->assertUnprocessable();
            }
            DB::table('features')->where('key','video')->update(['enabled'=>false]);
            $withoutVideo=$this->get($path)->assertOk()->assertDontSee('https://www.youtube.com/watch?v=sample-ceremony')->viewData('render');
            self::assertNotContains('livestream',array_column($withoutVideo['sections'],'type'));
            DB::table('features')->where('key','video')->update(['enabled'=>true]);
            foreach($sections as &$section)if($section['type']==='wedding_film')$section['enabled']=false;unset($section);
            $this->putJson('/api/v1/admin/invitations/'.$id.'/sections',['revision'=>3,'sections'=>$sections])->assertOk();
            $this->get($path)->assertOk()->assertSee('https://www.youtube.com/watch?v=sample-ceremony')->assertDontSee('aria-label="Wedding video"',false);
            $this->head($filmPath)->assertNotFound();
            foreach($sections as &$section)$section['enabled']=false;unset($section);
            $this->putJson('/api/v1/admin/invitations/'.$id.'/sections',['revision'=>4,'sections'=>$sections])->assertOk();
            $hidden=$this->get($path)->assertOk()->assertDontSee('Our personal Bible verse')->assertDontSee('Private Christian Parent')->assertDontSee('Send RSVP')->viewData('render');
            self::assertSame([],$hidden['sections']);self::assertNotContains('captured_moments',array_column($hidden['sections'],'type'));self::assertNull($hidden['rsvp']);
            $this->postJson($path.'/rsvp',[])->assertNotFound();
            // Hiding never deletes edited content, and duplicates preserve the chosen visibility.
            $saved=$invitation->fresh();self::assertSame('Our personal Bible verse',collect($saved->content['sections'])->firstWhere('type','scripture')['payload']['verse']);
            $copy=app(\App\Modules\Invitations\Application\CreateInvitation::class)->duplicate($saved,$operator->id);
            self::assertSame($saved->content['sections'],$copy->content['sections']);
        }
    }

    public function test_template_prices_and_whatsapp_orders_follow_admin_settings(): void
    {
        $this->withoutVite();
        $operator=$this->provisionOperator();
        $operator->forceFill(['two_factor_secret'=>encrypt('test-secret'),'two_factor_confirmed_at'=>now()])->save();
        $this->actingAs($operator)->withSession(['identity.verified_factor'=>hash('sha256',$operator->two_factor_secret)]);
        $category=\App\Modules\Catalog\Infrastructure\Category::query()->create(['name'=>'Wedding collection','slug'=>'wedding-collection']);
        $base='/api/v1/admin';
        $this->putJson($base.'/website',['whatsapp'=>'+91 91234 56789'])->assertOk();
        $one=$this->postJson($base.'/templates',['name'=>'Rose & Gold','slug'=>'order-rose','category_id'=>$category->id,'featured_order'=>1,'price_text'=>'₹1,499'])->assertCreated()->assertJsonPath('data.price_text','₹1,499')->json('data');
        $two=$this->postJson($base.'/templates',['name'=>'Garden','slug'=>'order-garden','category_id'=>$category->id,'featured_order'=>2,'price_text'=>'From ₹2,500'])->assertCreated()->json('data');
        app(\App\Modules\Catalog\Application\PublishTemplateVersion::class)->handle($one['id'],'royal-gold-v1');
        app(\App\Modules\Catalog\Application\PublishTemplateVersion::class)->handle($two['id'],'royal-gold-v2');
        $fields=['name'=>$one['name'],'category_id'=>$category->id,'active'=>true,'price_text'=>'₹1,499'];
        $this->putJson($base.'/templates/'.$one['id'],$fields)->assertOk();
        $this->putJson($base.'/templates/'.$two['id'],['name'=>'Garden','category_id'=>$category->id,'active'=>true,'price_text'=>'From ₹2,500'])->assertOk();
        $this->getJson($base.'/templates')->assertOk()->assertJsonFragment(['price_text'=>'₹1,499'])->assertJsonFragment(['price_text'=>'From ₹2,500']);
        $this->putJson($base.'/templates/'.$one['id'],array_replace($fields,['price_text'=>str_repeat('x',81)]))->assertUnprocessable();
        $this->putJson($base.'/templates/'.$one['id'],array_replace($fields,['price_text'=>['invalid']]))->assertUnprocessable();
        $message='Hi, I’d like to order the Rose & Gold invitation.'."\nDesign: Rose & Gold (order-rose)\nPrice: ₹1,499\nPreview: ".route('site.demo',['slug'=>'order-rose']);
        foreach(['/','/templates','/categories/wedding-collection','/templates/order-rose','/templates/order-rose/demo'] as $path){
            $this->get($path)->assertOk()->assertSee('₹1,499')->assertSee('WhatsApp to order')->assertSee('https://wa.me/919123456789')->assertSee('text='.rawurlencode($message),false)->assertSee('id="site-whatsapp"',false);
        }
        $this->get('/templates')->assertSee('From ₹2,500')->assertSee(rawurlencode('Hi, I’d like to order the Garden invitation.'),false);
        $this->get('/')->assertSee('id="site-whatsapp" class="whatsapp-float" href="https://wa.me/919123456789?text='.rawurlencode('Hi, I am interested in a digital invitation.').'"',false);
        $version=\App\Modules\Catalog\Infrastructure\TemplateVersion::query()->where('template_id',$one['id'])->sole();
        $invitation=app(\App\Modules\Invitations\Application\CreateInvitation::class)->handle($operator->id,$version->id,['groom'=>'Customer','bride'=>'Partner','wedding_date'=>'2029-10-20','timezone'=>'Asia/Kolkata','rsvp'=>['call'=>false,'whatsapp'=>false,'form'=>false],'sharing'=>['mode'=>'default']]);
        $this->get('/admin/invitations/'.$invitation->id.'/preview')->assertOk()->assertSee('id="site-whatsapp"',false)->assertSee('₹1,499')->assertSee('text='.rawurlencode($message),false);
        $invitation->forceFill(['status'=>'published'])->save();
        $this->get('/invite/'.$invitation->public_id)->assertOk()->assertDontSee('id="site-whatsapp"',false)->assertDontSee('WhatsApp to order');
        $this->putJson($base.'/templates/'.$one['id'],array_replace($fields,['price_text'=>'₹1,799']))->assertOk();
        $this->get('/templates/order-rose/demo')->assertSee('₹1,799')->assertDontSee('₹1,499');
        $this->putJson($base.'/website',['whatsapp'=>'+44 7700 900123'])->assertOk();
        $this->get('/templates/order-rose/demo')->assertSee('https://wa.me/447700900123')->assertDontSee('https://wa.me/919123456789');
        $this->putJson($base.'/templates/'.$one['id'],array_replace($fields,['price_text'=>'']))->assertOk()->assertJsonPath('data.price_text','599');
        $this->get('/templates/order-rose')->assertSee('₹599');
        $this->putJson($base.'/website',['whatsapp'=>''])->assertOk();
        foreach(['/','/templates','/templates/order-rose/demo'] as $path)$this->get($path)->assertOk()->assertDontSee('id="site-whatsapp"',false)->assertDontSee('https://wa.me/');
        $this->get('/templates')->assertSee('₹599')->assertSee('aria-disabled="true"',false);
    }

    public function test_react_public_navigation_returns_only_live_catalog_data_and_preview_metadata(): void
    {
        $this->withoutVite();
        $this->artisan('catalog:install-templates',['keys'=>['christian-lily-v1','palace-muslim-v2']])->assertSuccessful();
        $template=\App\Modules\Catalog\Infrastructure\Template::query()->where('slug','christian-lily')->sole();
        $template->forceFill(['price_text'=>'₹1,999'])->save();
        DB::table('website_settings')->updateOrInsert(['key'=>'whatsapp'],['value'=>'919123456789']);
        $this->get('/')->assertOk()->assertSee('id="public-app"',false)->assertSee('id="public-page-data"',false);
        $this->withHeader('X-Public-Spa','1');
        $home=$this->get('/')->assertOk()->assertHeader('Vary','X-Public-Spa')->assertHeader('Cache-Control','no-store, private')->assertJsonPath('page','home')->assertJsonPath('whatsapp','https://wa.me/919123456789?text='.rawurlencode('Hi, I am interested in a digital invitation.'))->json();
        self::assertCount(2,$home['templates']);self::assertCount(1,$home['categories']);
        self::assertSame(2,collect($home['categories'])->firstWhere('slug','wedding-invitation-websites')['count']);
        $this->get('/templates')->assertOk()->assertJsonPath('page','templates')->assertJsonPath('pagination.total',2);
        $this->get('/categories/christian-weddings')->assertOk()->assertJsonPath('page','category')->assertJsonCount(1,'templates')->assertJsonPath('templates.0.price','₹1,999');
        $detail=$this->get('/templates/christian-lily')->assertOk()->assertJsonPath('page','template')->assertJsonPath('template.name','Lily & Vow')->json();
        self::assertStringContainsString('/919123456789?text=',$detail['template']['orderUrl']);
        self::assertSame('christian-lily-v1',$detail['preview']['rendererKey']);
        self::assertArrayNotHasKey('created_by',$detail['template']);
        $this->get('/templates/christian-lily/demo')->assertOk()->assertHeader('X-Robots-Tag','noindex')->assertJsonPath('page','demo')->assertJsonPath('noindex',true)->assertJsonPath('preview.data.demo',true);
        $this->get('/contact?template=christian-lily')->assertOk()->assertJsonPath('page','contact')->assertJsonPath('selected.id',$template->id);
        $this->get('/privacy-policy')->assertOk()->assertJsonPath('page','privacy');
        $this->get('/about')->assertOk()->assertJsonPath('page','about');
        $template->forceFill(['active'=>false])->save();
        $this->get('/templates')->assertOk()->assertJsonPath('pagination.total',1);
        $this->get('/templates/christian-lily/demo')->assertNotFound();
        $this->get('/templates?page=invalid')->assertNotFound();
        $this->get('/admin/templates')->assertRedirect('/admin/login');
    }

    public function test_invitation_styles_load_in_head_with_a_progressive_loading_shell(): void
    {
        $this->withoutVite();
        $operator=$this->provisionOperator();
        $this->artisan('catalog:install-templates',['keys'=>['christian-lily-v1','palace-hindu-v2']])->assertSuccessful();
        $registry=app(\App\Modules\Catalog\Application\RendererRegistry::class);
        $christian=$registry->stylesFor('christian-lily-v1');
        $palace=$registry->stylesFor('palace-hindu-v2');
        self::assertNotEmpty($christian);self::assertNotEmpty($palace);
        self::assertSame(count($christian),count(array_unique($christian)));
        self::assertTrue((bool) array_filter($christian,fn($css)=>str_contains($css,'ChristianWedding')));
        self::assertFalse((bool) array_filter($christian,fn($css)=>str_contains($css,'Palace')));
        self::assertSame([],$registry->stylesFor('../../missing'));
        foreach(['christian-lily'=>['christian-lily-v1',$christian],'palace-hindu'=>['palace-hindu-v2',$palace]] as $slug=>[$key,$styles]){
            $response=$this->get('/templates/'.$slug.'/demo')->assertOk()->assertSee('id="invitation-boot-loader"',false)->assertSee('invitation-booting')->assertSee('id="public-fallback"',false);
            $head=explode('</head>',$response->getContent())[0];
            foreach($styles as $css){self::assertStringContainsString(asset('build/'.$css),$head);self::assertFileExists(public_path('build/'.$css));}
            self::assertLessThan(strpos($head,'data-invitation-style'),strpos($head,'invitation-booting'));
            $version=\App\Modules\Catalog\Infrastructure\TemplateVersion::query()->where('renderer_key',$key)->sole();
            $invitation=app(\App\Modules\Invitations\Application\CreateInvitation::class)->handle($operator->id,$version->id,['groom'=>'Customer','bride'=>'Partner','wedding_date'=>'2029-10-20','timezone'=>'Asia/Kolkata','rsvp'=>['call'=>false,'whatsapp'=>false,'form'=>false],'sharing'=>['mode'=>'default']]);
            $invitation->forceFill(['status'=>'published'])->save();
            $public=$this->get('/invite/'.$invitation->public_id)->assertOk()->assertHeader('X-Robots-Tag','noindex')->assertSee('id="invitation-boot-loader"',false)->assertSee('Customer')->assertSee('Partner');
            $publicHead=explode('</head>',$public->getContent())[0];
            foreach($styles as $css)self::assertStringContainsString(asset('build/'.$css),$publicHead);
        }
        $this->get('/')->assertOk()->assertSee('Opening the studio')->assertSee('id="public-fallback"',false);
    }

    public function test_music_remains_available_without_a_full_width_player_in_the_scripted_page(): void
    {
        $this->withoutVite();$operator=$this->provisionOperator();
        $this->artisan('catalog:install-templates',['keys'=>['christian-lily-v1']])->assertSuccessful();
        $version=\App\Modules\Catalog\Infrastructure\TemplateVersion::query()->where('renderer_key','christian-lily-v1')->sole();
        $invitation=app(\App\Modules\Invitations\Application\CreateInvitation::class)->handle($operator->id,$version->id,['groom'=>'Customer','bride'=>'Partner','wedding_date'=>'2029-10-20','timezone'=>'Asia/Kolkata','rsvp'=>['call'=>false,'whatsapp'=>false,'form'=>false],'sharing'=>['mode'=>'default']],musicEnabled:true);
        $invitation->forceFill(['status'=>'published'])->save();
        $asset=\App\Modules\Media\Infrastructure\MediaAsset::query()->create(['public_id'=>bin2hex(random_bytes(16)),'label'=>'Wedding music','kind'=>'audio','source_mime'=>'audio/mpeg']);
        $asset->forceFill(['status'=>'ready','variants'=>['main'=>['mime'=>'audio/mpeg','bytes'=>10]]])->save();
        DB::table('invitation_media')->insert(['invitation_id'=>$invitation->id,'media_asset_id'=>$asset->id,'slot'=>'music','position'=>0]);
        $url='/invite/'.$invitation->public_id;
        $response=$this->get($url)->assertOk();
        self::assertNotNull($response->viewData('render')['musicUrl']);
        self::assertTrue($response->viewData('render')['features']['music']);
        $scripted=preg_replace('/<noscript\b[^>]*>.*?<\/noscript>/si','',$response->getContent());
        self::assertStringNotContainsString('<audio controls',$scripted);
        self::assertStringNotContainsString('<h2>Music</h2>',$scripted);
        self::assertStringContainsString('<summary>Music</summary>',$response->getContent());
        DB::table('features')->where('key','music')->update(['enabled'=>false]);
        $disabled=$this->get($url)->assertOk();
        self::assertNull($disabled->viewData('render')['musicUrl']);
        self::assertStringNotContainsString('aria-label="Wedding music"',$disabled->getContent());
    }

    public function test_optional_prayer_titles_and_repeatable_text_blocks_are_invitation_scoped(): void
    {
        $this->withoutVite();
        $operator=$this->provisionOperator();
        $operator->forceFill(['two_factor_secret'=>encrypt('test-secret'),'two_factor_confirmed_at'=>now()])->save();
        $this->actingAs($operator)->withSession(['identity.verified_factor'=>hash('sha256',$operator->two_factor_secret)]);
        $keys=['palace-muslim-v2','palace-hindu-v2','christian-lily-v1'];
        $this->artisan('catalog:install-templates',['keys'=>$keys])->assertSuccessful();
        foreach ($keys as $key) {
            $version=\App\Modules\Catalog\Infrastructure\TemplateVersion::query()->where('renderer_key',$key)->sole();
            $invitation=app(\App\Modules\Invitations\Application\CreateInvitation::class)->handle($operator->id,$version->id,['groom'=>'Customer','bride'=>'Partner','wedding_date'=>'2029-10-20','timezone'=>'Asia/Kolkata','rsvp'=>['call'=>false,'whatsapp'=>false,'form'=>false],'sharing'=>['mode'=>'default']]);
            $invitation->forceFill(['status'=>'published'])->save();
            $block=fn($type,$payload,$extra=[])=>array_merge(['id'=>(string) \Illuminate\Support\Str::uuid(),'type'=>$type,'version'=>1,'payload'=>$payload],$extra);
            $sections=[
                $block('dua_1',['title'=>'A prayer for our future','arabic'=>'دعاء','meaning'=>'Our personal prayer']),
                $block('dua_2',['title'=>null,'meaning'=>'Prayer without a title']),
                $block('custom',['content'=>'First untitled block']),
                $block('custom',['title'=>'Guest information','content'=>"Parking details\nSecond line"]),
                $block('custom',['title'=>'Retained hidden heading','content'=>'Only this content appears'],['show_name'=>false]),
                $block('custom',['title'=>'Hidden whole block','content'=>'Secret content'],['enabled'=>false]),
            ];
            $endpoint='/api/v1/admin/invitations/'.$invitation->id.'/sections';
            $this->putJson($endpoint,['revision'=>1,'sections'=>$sections])->assertOk()->assertJsonPath('data.content.sections.1.payload.title',null);
            $url='/invite/'.$invitation->public_id;
            $response=$this->get($url)->assertOk()->assertSee('A prayer for our future')->assertSee('Our personal prayer')->assertSee('Prayer without a title')->assertSee('First untitled block')->assertSee('Guest information')->assertSee('Only this content appears');
            $render=$response->viewData('render');
            self::assertSame('',collect($render['sections'])->firstWhere('type','dua_2')['label']);
            self::assertCount(3,array_filter($render['sections'],fn($s)=>$s['type']==='custom'));
            // Check rendered fallback markup separately from the intentionally retained JSON.
            $html=preg_replace('/<script\b[^>]*>.*?<\/script>/si','',$response->getContent());
            self::assertStringNotContainsString('Retained hidden heading',$html);
            self::assertStringNotContainsString('Secret content',$html);
            self::assertStringNotContainsString('<h2></h2>',$html);
            $sections[0]['show_name']=false;
            $sections[1]['enabled']=false;
            $this->putJson($endpoint,['revision'=>2,'sections'=>$sections])->assertOk();
            $render=$this->get($url)->assertOk()->viewData('render');
            self::assertFalse(collect($render['sections'])->firstWhere('type','dua_1')['show_name']);
            self::assertNotContains('dua_2',array_column($render['sections'],'type'));
            self::assertSame('Prayer without a title',$invitation->fresh()->content['sections'][1]['payload']['meaning']);
            $this->putJson('/api/v1/admin/invitations/'.$invitation->id.'/features/custom_sections',['enabled'=>false])->assertNoContent();
            self::assertNotContains('custom',array_column($this->get($url)->assertOk()->viewData('render')['sections'],'type'));
            $invalid=$sections;$invalid[2]['payload']=['title'=>'No content'];
            $this->putJson($endpoint,['revision'=>3,'sections'=>$invalid])->assertUnprocessable()->assertJsonValidationErrors('sections.2.payload.content');
        }
    }

    public function test_public_religion_categories_are_ranked_by_available_template_count(): void
    {
        $this->withoutVite();
        $this->artisan('catalog:install-templates',['keys'=>['christian-lily-v1','palace-hindu-v2','hindu-royal-v1','palace-muslim-v2','burgundy-velvet-v1','pearl-garden-v1']])->assertSuccessful();
        foreach (['/','/categories','/templates'] as $path) {
            $categories=$this->getJson($path,['X-Public-Spa'=>'1'])->assertOk()->json('categories');
            self::assertSame([6],array_column($categories,'count'));
            self::assertSame(['wedding-invitation-websites'],array_column($categories,'slug'));
        }
        \App\Modules\Catalog\Infrastructure\Template::query()->whereIn('slug',['burgundy-velvet','pearl-garden'])->update(['active'=>false]);
        $categories=$this->getJson('/categories/wedding-invitation-websites',['X-Public-Spa'=>'1'])->assertOk()->assertJsonPath('pagination.total',4)->json('categories');
        self::assertSame([2,1,1],array_column($categories,'count'));
        // Tied counts use names, so ordering remains deterministic.
        self::assertSame(['hindu-weddings','christian-weddings','muslim-wedding'],array_column($categories,'slug'));
    }

    public function test_storybook_collection_is_versioned_personalized_and_uses_standard_sections(): void
    {
        $this->withoutVite();$operator=$this->provisionOperator();
        $operator->forceFill(['two_factor_secret'=>encrypt('test-secret'),'two_factor_confirmed_at'=>now()])->save();
        $this->actingAs($operator)->withSession(['identity.verified_factor'=>hash('sha256',$operator->two_factor_secret)]);
        $keys=['christian-heirloom-v1','christian-swan-v1','muslim-pearl-v1','arabic-andalus-v1','arabic-qamar-v1'];
        $this->artisan('catalog:install-templates',['keys'=>$keys])->assertSuccessful();
        $this->artisan('catalog:install-templates',['keys'=>$keys])->assertSuccessful();
        foreach($keys as $key){
            $version=\App\Modules\Catalog\Infrastructure\TemplateVersion::query()->where('renderer_key',$key)->sole();
            $template=\App\Modules\Catalog\Infrastructure\Template::query()->findOrFail($version->template_id);
            self::assertSame(1,$template->versions()->count());
            $muslim=!str_starts_with($key,'christian-');
            self::assertSame($muslim?'muslim-wedding':'christian-weddings',$template->category->slug);
            $demo=$this->get('/templates/'.$template->slug.'/demo')->assertOk()->assertHeader('X-Robots-Tag','noindex');
            $data=app(\App\Modules\Catalog\Application\TemplateDemo::class)->render($version,false);
            self::assertCount(2,array_filter($data['sections'],fn($s)=>in_array($s['type'],['event','nikah','walima','reception'])));
            self::assertStringNotContainsString('dress_code',json_encode($version->defaults));
            self::assertNotContains('captured_moments',array_column($data['sections'],'type'));
            foreach(['venue','rsvp_block','wedding_film'] as $type)self::assertContains($type,array_column($data['sections'],'type'));
            if($muslim)self::assertContains('dua_1',array_column($data['sections'],'type'));
            self::assertFileExists(public_path('images/templates/'.$key.'.svg'));
            $cover=file_get_contents(public_path('images/templates/'.$key.'.svg'));
            self::assertStringContainsString('Faceless illustration of a bride and groom',$cover);
            self::assertStringNotContainsString('invitationsstudio.com',$cover);
            $invite=app(\App\Modules\Invitations\Application\CreateInvitation::class)->handle($operator->id,$version->id,['groom'=>'Saved Groom','bride'=>'Saved Bride','wedding_date'=>'2029-10-20','timezone'=>'Asia/Kolkata','venue'=>'Personal Venue','address'=>'Personal Address','rsvp'=>['call'=>false,'whatsapp'=>false,'form'=>true],'sharing'=>['mode'=>'default']]);
            $invite->forceFill(['status'=>'published'])->save();
            $url='/invite/'.$invite->public_id;
            $this->get($url)->assertOk()->assertSee('Saved Groom')->assertSee('Send RSVP')->assertDontSee('Adrian')->assertDontSee('Maryam');
            $sections=$invite->content['sections'];
            foreach($sections as &$section){$section['enabled']=false;}unset($section);
            $sections[]=['id'=>(string) \Illuminate\Support\Str::uuid(),'type'=>'custom','version'=>1,'payload'=>['title'=>null,'content'=>'Our untitled message']];
            $this->putJson('/api/v1/admin/invitations/'.$invite->id.'/sections',['revision'=>1,'sections'=>$sections])->assertOk();
            $render=$this->get($url)->assertOk()->viewData('render');
            self::assertCount(1,$render['sections']);self::assertSame('custom',$render['sections'][0]['type']);self::assertSame('',$render['sections'][0]['label']);
            self::assertFalse($render['features']['rsvp']);self::assertNotContains('captured_moments',array_column($render['sections'],'type'));
            self::assertSame($version->id,$invite->fresh()->template_version_id);
        }
    }

    public function test_sculptural_editions_update_collection_without_changing_existing_invitations(): void
    {
        $this->withoutVite();$operator=$this->provisionOperator();
        $slugs=['christian-heirloom','christian-swan','muslim-pearl','arabic-andalus','arabic-qamar'];
        foreach($slugs as $slug){
            $this->artisan('catalog:install-templates',['keys'=>[$slug.'-v1']])->assertSuccessful();
            $template=\App\Modules\Catalog\Infrastructure\Template::query()->where('slug',$slug)->sole();
            $template->forceFill(['price_text'=>'From 2499'])->save();$old=$template->latestVersion;
            $content=['groom'=>'Private Groom','bride'=>'Private Bride','wedding_date'=>'2029-10-20','timezone'=>'Asia/Kolkata','venue'=>'Personal Venue','address'=>'Personal Address','rsvp'=>['call'=>false,'whatsapp'=>false,'form'=>true],'sharing'=>['mode'=>'default']];
            $invite=app(\App\Modules\Invitations\Application\CreateInvitation::class)->handle($operator->id,$old->id,$content);
            $invite->forceFill(['status'=>'published'])->save();$original=$invite->content;$url='/invite/'.$invite->public_id;
            $this->artisan('catalog:install-templates',['keys'=>[$slug.'-v2']])->assertSuccessful();
            $this->artisan('catalog:install-templates',['keys'=>[$slug.'-v2']])->assertSuccessful();
            $new=$template->fresh()->latestVersion;
            self::assertSame(2,$template->versions()->count());self::assertSame($slug.'-v2',$new->renderer_key);self::assertSame('From 2499',$template->fresh()->price_text);
            $this->get('/templates/'.$slug.'/demo')->assertOk()->assertSee($slug.'-v2')->assertHeader('X-Robots-Tag','noindex');
            $this->get($url)->assertOk()->assertSee('data-invitation-template="'.$slug.'-v1"',false)->assertSee('Private Groom');
            self::assertSame($old->id,$invite->fresh()->template_version_id);self::assertSame($original,$invite->fresh()->content);
            $newInvite=app(\App\Modules\Invitations\Application\CreateInvitation::class)->handle($operator->id,$new->id,$content);
            $newInvite->forceFill(['status'=>'published'])->save();
            $page=$this->get('/invite/'.$newInvite->public_id)->assertOk()->assertSee('data-invitation-template="'.$slug.'-v2"',false)->assertSee('Private Bride')->assertSee('Send RSVP');
            $render=$page->viewData('render');self::assertContains('venue',array_column($render['sections'],'type'));self::assertContains('couple_story',array_column($render['sections'],'type'));
            $types=array_column($newInvite->content['sections'],'type');self::assertSame('hero',$types[0]);
            $story=array_search('couple_story',$types,true);$events=array_search('event',$types,true);
            if(in_array($slug,['arabic-andalus','arabic-qamar']))self::assertLessThan($story,$events);else self::assertLessThan($events,$story);
            self::assertFileExists(public_path('images/templates/'.$slug.'-v2.webp'));
        }
        foreach(['heirloom','pearl','andalus','qamar','couple-muslim','couple-christian'] as $art)self::assertFileExists(public_path('images/templates/edition-shared-v1/'.$art.'.webp'));
    }


    public function test_couture_collection_preserves_each_faith_events_and_invitation_controls(): void
    {
        $this->withoutVite();$operator=$this->provisionOperator();
        $registry=json_decode(file_get_contents(resource_path('js/invitations/templates/registry.json')),true);
        $sources=['muslim'=>'muslim-pearl-v2','christian'=>'christian-heirloom-v2','hindu'=>'hindu-rose-v1'];
        foreach(['garden','romantic','regency'] as $design){
            foreach($sources as $faith=>$source){
                $slug=$design.'-'.$faith;$key=$slug.'-v1';
                $this->artisan('catalog:install-templates',['keys'=>[$key]])->assertSuccessful();
                $this->artisan('catalog:install-templates',['keys'=>[$key]])->assertSuccessful();
                $template=\App\Modules\Catalog\Infrastructure\Template::query()->where('slug',$slug)->sole();
                self::assertSame(1,$template->versions()->count());
                self::assertSame($registry[$source]['defaults']['catalog']['category_slug'],$template->category->slug);
                $events=fn($sections)=>array_values(array_map(fn($s)=>$s['payload']['title']??$s['type'],array_filter($sections,fn($s)=>in_array($s['type'],['event','nikah','walima','reception']))));
                self::assertSame($events($registry[$source]['defaults']['initial_sections']),$events($registry[$key]['defaults']['initial_sections']));
                $this->get('/templates/'.$slug.'/demo')->assertOk()->assertSee($key)->assertHeader('X-Robots-Tag','noindex');
                $content=['groom'=>'Test Groom','bride'=>'Test Bride','wedding_date'=>'2029-10-20','timezone'=>'Asia/Kolkata','venue'=>'Test Venue','rsvp'=>['call'=>false,'whatsapp'=>false,'form'=>true],'sharing'=>['mode'=>'default']];
                $invite=app(\App\Modules\Invitations\Application\CreateInvitation::class)->handle($operator->id,$template->latestVersion->id,$content);
                $saved=$invite->content;$sections=$saved['sections'];$edited=false;
                foreach($sections as &$section){
                    if($section['type']==='event'&&!$edited){$section['payload']['title']='Our personalized celebration';$section['show_name']=false;$edited=true;}
                    if($section['type']==='blessings')$section['enabled']=false;
                    self::assertArrayNotHasKey('dress_code',$section['payload']);
                }unset($section);
                $saved['sections']=$sections;$invite->forceFill(['content'=>$saved,'status'=>'published'])->save();
                $page=$this->get('/invite/'.$invite->public_id)->assertOk()->assertSee('Send RSVP')->assertSee('data-invitation-template="'.$key.'"',false);
                $render=$page->viewData('render');self::assertNotContains('blessings',array_column($render['sections'],'type'));
                $event=collect($render['sections'])->firstWhere('type','event');self::assertFalse($event['show_name']);self::assertSame('Our personalized celebration',$event['payload']['title']);
                self::assertFileExists(public_path('images/templates/'.$key.'.webp'));
            }
        }
        foreach(['garden','romantic','regency','hindu'] as $asset)self::assertFileExists(public_path('images/templates/atelier-shared-v1/'.$asset.'.webp'));
    }


    public function test_admin_catalog_table_filters_all_rows_exports_safely_and_previews_disabled_templates(): void
    {
        $this->withoutVite();
        $this->getJson('/api/v1/admin/templates')->assertUnauthorized();
        $this->get('/admin/templates/1/edit')->assertRedirect('/admin/login')->assertHeader('X-Robots-Tag','noindex');
        $operator=$this->provisionOperator();$operator->forceFill(['two_factor_secret'=>encrypt('test-secret'),'two_factor_confirmed_at'=>now()])->save();
        $this->actingAs($operator)->withSession(['identity.verified_factor'=>hash('sha256',$operator->two_factor_secret)]);
        $category=\App\Modules\Catalog\Infrastructure\Category::query()->create(['name'=>'Table collection','slug'=>'table-collection']);
        for($i=0;$i<31;$i++)\App\Modules\Catalog\Infrastructure\Template::query()->create(['name'=>'Zebra '.sprintf('%02d',$i),'slug'=>'zebra-'.$i,'category_id'=>$category->id,'price_text'=>$i===30?'=SUM(1,2)':'From 1500','featured_order'=>$i]);
        $this->getJson('/api/v1/admin/templates?search=Zebra&per_page=10&page=2&sort=name&direction=desc')->assertOk()->assertJsonCount(10,'data')->assertJsonPath('meta.total',31)->assertJsonPath('meta.page',2)->assertJsonPath('data.0.name','Zebra 20');
        $this->getJson('/api/v1/admin/templates?status=enabled')->assertOk()->assertJsonPath('meta.total',0);
        $this->getJson('/api/v1/admin/templates?category_id='.$category->id.'&status=disabled&search=Zebra&per_page=50')->assertOk()->assertJsonCount(31,'data');
        $this->getJson('/api/v1/admin/templates?sort=name%20desc;drop')->assertUnprocessable();
        $this->getJson('/api/v1/admin/templates?per_page=999')->assertUnprocessable();
        $csv=$this->get('/api/v1/admin/templates?export=1&search=Zebra&per_page=10')->assertOk()->assertHeader('Content-Type','text/csv; charset=UTF-8')->streamedContent();
        self::assertStringContainsString('Zebra 00',$csv);self::assertStringContainsString('Zebra 30',$csv);self::assertStringContainsString("'=SUM(1,2)",$csv);
        $this->artisan('catalog:install-templates',['keys'=>['garden-muslim-v1','romantic-christian-v1']])->assertSuccessful();
        $template=\App\Modules\Catalog\Infrastructure\Template::query()->where('slug','garden-muslim')->sole();$template->update(['active'=>false]);
        $this->getJson('/api/v1/admin/templates/'.$template->id)->assertOk()->assertJsonPath('data.thumbnail_url','/images/catalog-covers/garden-muslim-v1.webp');
        $this->get('/admin/templates/'.$template->id)->assertOk()->assertHeader('X-Robots-Tag','noindex');
        $this->get('/admin/templates/'.$template->id.'/edit')->assertOk();
        $this->get('/admin/templates/'.$template->id.'/preview')->assertOk()->assertHeader('X-Robots-Tag','noindex')
            ->assertSee('garden-muslim-v1')->assertDontSee('property="og:image"', false);
        $other=\App\Modules\Catalog\Infrastructure\TemplateVersion::query()->where('renderer_key','romantic-christian-v1')->sole();
        $this->get('/admin/templates/'.$template->id.'/preview?version='.$other->id)->assertNotFound();
        $this->get('/templates/garden-muslim/demo')->assertNotFound();
    }

    public function test_testimonials_are_validated_publishable_escaped_and_reversibly_archived(): void
    {
        $this->withoutVite();$this->postJson('/api/v1/admin/testimonials',[])->assertUnauthorized();
        $operator=$this->provisionOperator();$operator->forceFill(['two_factor_secret'=>encrypt('test-secret'),'two_factor_confirmed_at'=>now()])->save();
        $this->actingAs($operator)->withSession(['identity.verified_factor'=>hash('sha256',$operator->two_factor_secret)]);
        $fields=['name'=>'Test Couple','subtitle'=>'Test ceremony','quote'=>'A lovely invitation made for our day.','stars'=>4,'published'=>false,'display_order'=>2];
        $this->postJson('/api/v1/admin/testimonials',$fields+['extra'=>'ignored'])->assertCreated();
        $id=\App\Modules\Marketing\Testimonial::query()->sole()->id;
        $this->get('/')->assertOk()->assertDontSee($fields['quote']);
        $this->putJson('/api/v1/admin/testimonials/'.$id,array_replace($fields,['stars'=>6]))->assertUnprocessable();
        $this->putJson('/api/v1/admin/testimonials/'.$id,array_replace($fields,['stars'=>0]))->assertUnprocessable();
        $this->putJson('/api/v1/admin/testimonials/'.$id,array_replace($fields,['published'=>true]))->assertOk()->assertJsonPath('data.stars',4);
        $home=$this->get('/')->assertOk()->assertSee($fields['quote'])->assertSee('4 out of 5 stars');
        $this->getJson('/', ['X-Public-Spa'=>'1'])->assertOk()->assertJsonPath('testimonials.0.stars',4)->assertJsonPath('testimonials.0.name','Test Couple');
        self::assertStringNotContainsString('AggregateRating',json_encode($home->viewData('schema')));
        $unsafe='<img src=x onerror=alert(1)>';
        $this->putJson('/api/v1/admin/testimonials/'.$id,array_replace($fields,['published'=>true,'quote'=>$unsafe]))->assertOk();
        $this->get('/')->assertOk()->assertDontSee($unsafe,false)->assertSee(e($unsafe),false);
        $this->deleteJson('/api/v1/admin/testimonials/'.$id)->assertNoContent();
        $this->getJson('/api/v1/admin/testimonials')->assertOk()->assertJsonPath('meta.total',0);
        $this->getJson('/api/v1/admin/testimonials?status=archived')->assertOk()->assertJsonPath('meta.total',1);
        $this->get('/')->assertOk()->assertDontSee(e($unsafe),false);
        $this->postJson('/api/v1/admin/testimonials/'.$id.'/restore')->assertOk();
        $this->getJson('/api/v1/admin/testimonials/'.$id)->assertOk()->assertJsonPath('data.published',true);
        $this->get('/admin/testimonials/new')->assertOk()->assertHeader('X-Robots-Tag','noindex');
        $this->get('/admin/testimonials/'.$id.'/edit')->assertOk();
    }

    public function test_public_sitemaps_and_seo_only_describe_public_catalog_pages(): void
    {
        $this->withoutVite();$operator=$this->provisionOperator();
        $this->artisan('catalog:install-templates',['keys'=>['garden-muslim-v1','regency-hindu-v1']])->assertSuccessful();
        $template=\App\Modules\Catalog\Infrastructure\Template::query()->where('slug','garden-muslim')->sole();
        $private=app(\App\Modules\Invitations\Application\CreateInvitation::class)->handle($operator->id,$template->latestVersion->id,['groom'=>'Private Groom','bride'=>'Private Bride','wedding_date'=>'2029-10-20','timezone'=>'Asia/Kolkata','rsvp'=>['call'=>false,'whatsapp'=>false,'form'=>false],'sharing'=>['mode'=>'default']]);
        $private->forceFill(['status'=>'published'])->save();
        $xml=$this->get('/sitemap.xml')->assertOk()->streamedContent();self::assertStringNotContainsString('/templates/garden-muslim</loc>',$xml);self::assertStringNotContainsString('/invite/',$xml);self::assertStringNotContainsString('/demo',$xml);self::assertStringNotContainsString('/admin',$xml);
        $this->get('/sitemap')->assertOk()->assertDontSee('Invitation designs')->assertDontSee('Embroidered Garden')->assertSee('XML sitemap')->assertDontSee($private->public_id);
        $this->getJson('/sitemap',['X-Public-Spa'=>'1'])->assertOk()->assertJsonPath('page','directory');
        $page=$this->get('/templates/garden-muslim')->assertOk()->assertSee('rel="canonical"',false)->assertSee('og:image',false);
        self::assertSame('CreativeWork',$page->viewData('schema')['mainEntity']['@type']);
        $shareImage = rtrim(config('app.url'), '/').'/images/social-covers/garden-muslim-v1.jpg';
        self::assertSame($shareImage, $page->viewData('shareImage'));
        $this->get('/templates/garden-muslim/demo')->assertOk()->assertHeader('X-Robots-Tag', 'noindex')
            ->assertSee('property="og:image" content="'.$shareImage.'"', false)
            ->assertSee('name="twitter:image" content="'.$shareImage.'"', false);
        $this->get('/templates')->assertOk()
            ->assertDontSee('href="'.route('site.demo', ['slug'=>'garden-muslim']).'" target="_blank"', false)
            ->assertSee('Preview template');
        $this->get('/invite/'.$private->public_id)->assertHeader('X-Robots-Tag','noindex')
            ->assertSee('property="og:image" content="'.$shareImage.'"', false);
        $template->update(['active'=>false]);
        $this->get('/invite/'.$private->public_id)->assertOk()
            ->assertSee('property="og:image" content="'.$shareImage.'"', false);
        self::assertStringNotContainsString('/templates/garden-muslim',$this->get('/sitemap.xml')->streamedContent());
        $this->get('/sitemap')->assertDontSee('Embroidered Garden');
        $this->get('/robots.txt')->assertOk()->assertSee('Sitemap:');
    }

    public function test_jasmine_editions_exclude_invitation_copy_and_guest_rsvp_in_every_edition(): void
    {
        $this->withoutVite();
        $operator = $this->provisionOperator();
        foreach (['muslim', 'christian', 'hindu', 'tamil'] as $faith) {
            $key = ($faith === 'tamil' ? 'gilded-jasmine-' : 'royal-jasmine-').$faith.'-v1';
            $template = app(\App\Modules\Catalog\Application\InstallRegisteredTemplate::class)->handle($key);
            $version = $template->latestVersion;
            $invitation = app(\App\Modules\Invitations\Application\CreateInvitation::class)->handle($operator->id, $version->id, [
                'groom'=>'Customer Groom', 'bride'=>'Customer Bride', 'wedding_date'=>'2029-10-20', 'timezone'=>'Asia/Kolkata',
                'rsvp'=>['call'=>false,'whatsapp'=>false,'form'=>true], 'sharing'=>['mode'=>'default'],
            ]);
            $invitation->forceFill(['status'=>'published'])->save();
            $url = '/invite/'.$invitation->public_id;
            $render = $this->get($url)->assertOk()->assertDontSee('Send RSVP')->viewData('render');
            self::assertNull($render['rsvp']);
            self::assertFalse($render['features']['invitation_message']);
            self::assertNotContains('invitation_message', array_column($render['sections'], 'type'));
            $this->postJson($url.'/rsvp', [])->assertNotFound();
            if ($faith === 'muslim') {
                self::assertContains('dua_2', array_column($render['sections'], 'type'));
            } else {
                $verse = collect($render['sections'])->firstWhere('type', 'scripture');
                self::assertStringContainsString($faith === 'christian' ? 'Bible verse' : 'hymn or mantra', $verse['payload']['verse']);
            }
        }
    }

    private function provisionOperator(): User
    {
        app(ProvisionOperator::class)->handle(
            new OperatorDetails('Site Operator', 'operator@example.test', 'correct-horse-battery')
        );

        return User::query()->sole();
    }
}
