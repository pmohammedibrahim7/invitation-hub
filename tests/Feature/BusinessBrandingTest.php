<?php

namespace Tests\Feature;

use App\Modules\Identity\Application\{OperatorDetails,ProvisionOperator};
use App\Modules\Identity\Infrastructure\{User,Role,Permission};
use App\Modules\Marketing\SiteDesign;
use Illuminate\Foundation\Testing\{RefreshDatabase,TestCase};
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;

final class BusinessBrandingTest extends TestCase
{
    use RefreshDatabase;
    private array $files=[];

    protected function tearDown():void
    {
        foreach($this->files as $file)if(is_file($file))unlink($file);
        parent::tearDown();
    }

    private function login(): User
    {
        $this->withoutVite();app(ProvisionOperator::class)->handle(new OperatorDetails('Logo Owner','logo@example.test','StrongPass1234'));
        $user=User::sole();$user->forceFill(['two_factor_secret'=>encrypt('secret'),'two_factor_confirmed_at'=>now()])->save();
        $this->actingAs($user)->withSession(['identity.verified_factor'=>hash('sha256',$user->two_factor_secret)]);
        return $user;
    }

    public function test_business_logo_is_sanitized_and_shared_across_branding():void
    {
        $this->login();
        $result=$this->post('/api/v1/admin/settings/business/logo',['logo'=>UploadedFile::fake()->image('logo.png',900,450)],['Accept'=>'application/json'])->assertOk();
        $url=$result->json('data.logo_url');$file=public_path(ltrim($url,'/'));$this->files[]=$file;
        self::assertMatchesRegularExpression('~^/images/branding/[a-f0-9]{64}\.png$~',$url);
        self::assertFileExists($file);self::assertSame([512,256],array_slice(getimagesize($file),0,2));
        self::assertSame($url,SiteDesign::values()['navigation_logo']);
        $this->getJson('/api/v1/admin/settings/business')->assertOk()->assertJsonPath('data.logo_url',$url);
        $this->getJson('/api/v1/admin/access')->assertOk()->assertJsonPath('data.branding.logo_url',$url);
        $this->get('/',['X-Public-Spa'=>'1'])->assertOk()->assertJsonPath('siteDesign.navigation_logo',$url);
        $this->get('/admin')->assertOk()->assertSee('data-brand-logo="'.$url.'"',false);
        $page = $this->get('/')->assertOk()->assertSee('>Home</a>',false);
        $html = new \DOMDocument;
        $html->loadHTML($page->getContent(), LIBXML_NOERROR);
        $brands = (new \DOMXPath($html))->query('//a[@class="site-brand"]');
        self::assertCount(2, $brands);
        foreach ($brands as $brand) {
            self::assertSame('', trim($brand->textContent));
            self::assertSame($url, $brand->getElementsByTagName('img')->item(0)->getAttribute('src'));
        }
        $this->deleteJson('/api/v1/admin/settings/business/logo')->assertOk()->assertJsonPath('data.logo_url','');
        self::assertSame('',SiteDesign::values()['navigation_logo']);
    }

    public function test_logo_upload_validation_permission_and_csrf():void
    {
        $user=$this->login();
        foreach([UploadedFile::fake()->createWithContent('logo.svg','<svg onload="alert(1)"/>'),UploadedFile::fake()->createWithContent('fake.png','not-an-image'),UploadedFile::fake()->image('tiny.png',8,8),UploadedFile::fake()->image('large.png')->size(2049)] as $file){
            $this->post('/api/v1/admin/settings/business/logo',['logo'=>$file],['Accept'=>'application/json'])->assertUnprocessable()->assertJsonValidationErrors('logo');
        }
        $role=Role::create(['key'=>'branding-reader','name'=>'Branding reader']);$role->permissions()->sync(Permission::whereIn('key',['admin.access','business.view'])->pluck('id'));$user->roles()->sync([$role->id]);
        $this->deleteJson('/api/v1/admin/settings/business/logo')->assertForbidden();
        $this->postJson('/api/v1/admin/settings/business/logo')->assertForbidden();
        $this->postJson('/api/v1/admin/settings/business/logo/light')->assertForbidden();
        $this->deleteJson('/api/v1/admin/settings/business/logo/light')->assertForbidden();
    }

    public function test_light_logo_is_managed_independently_of_the_existing_logo(): void
    {
        $this->login();
        $endpoint = '/api/v1/admin/settings/business/logo';
        $headers = ['Accept' => 'application/json'];
        $dark = $this->post($endpoint, ['logo' => UploadedFile::fake()->image('dark.png', 96, 48)], $headers)
            ->assertOk()->json('data.logo_url');
        $this->files[] = public_path(ltrim($dark, '/'));
        $light = $this->post($endpoint.'/light', ['logo' => UploadedFile::fake()->image('light.png', 96, 64)], $headers)
            ->assertOk()->json('data.light_logo_url');
        $this->files[] = public_path(ltrim($light, '/'));

        $this->getJson('/api/v1/admin/settings/business')->assertOk()
            ->assertJsonPath('data.logo_url', $dark)->assertJsonPath('data.light_logo_url', $light);
        $this->get('/', ['X-Public-Spa' => '1'])->assertOk()
            ->assertJsonPath('siteDesign.navigation_logo', $dark)->assertJsonPath('lightLogo', $light);
        $this->getJson('/api/v1/admin/access')->assertOk()->assertJsonPath('data.branding.logo_url', $dark);

        $this->deleteJson($endpoint.'/light')->assertOk()->assertJsonPath('data.light_logo_url', '');
        $this->get('/', ['X-Public-Spa' => '1'])->assertOk()
            ->assertJsonPath('siteDesign.navigation_logo', $dark)->assertJsonPath('lightLogo', '');
    }

    public function test_logo_padding_is_trimmed_for_uploads_and_the_current_logo(): void
    {
        $this->login();
        $endpoint = '/api/v1/admin/settings/business/logo';
        foreach ([false, true] as $transparent) {
            $image = imagecreatetruecolor(320, 320);
            imagealphablending($image, false);
            imagesavealpha($image, true);
            imagefill($image, 0, 0, imagecolorallocatealpha($image, 248, 242, 231, $transparent ? 127 : 0));
            imagefilledrectangle($image, 110, 133, 209, 186, imagecolorallocate($image, 30, 48, 38));
            ob_start();
            imagepng($image);
            $padded = ob_get_clean();

            if ($transparent) {
                $url = $this->post($endpoint, ['logo' => UploadedFile::fake()->createWithContent('padded.png', $padded)], ['Accept' => 'application/json'])
                    ->assertOk()->json('data.logo_url');
            } else {
                $old = '/images/branding/'.hash('sha256', $padded).'.png';
                $this->files[] = $file = public_path(ltrim($old, '/'));
                \Illuminate\Support\Facades\File::ensureDirectoryExists(dirname($file));
                file_put_contents($file, $padded);
                DB::table('website_settings')->upsert([['key' => 'site_design', 'value' => json_encode(['navigation_logo' => $old])]], ['key'], ['value']);
                $this->artisan('branding:trim-logo')->assertSuccessful();
                $url = SiteDesign::values()['navigation_logo'];
                self::assertNotSame($old, $url);
                $this->artisan('branding:trim-logo')->expectsOutput('The saved logo did not require an update.')->assertSuccessful();
                self::assertSame($url, SiteDesign::values()['navigation_logo']);
            }

            $this->files[] = $file = public_path(ltrim($url, '/'));
            self::assertSame([108, 62], array_slice(getimagesize($file), 0, 2));
        }
    }

    public function test_favicon_is_validated_normalized_and_shared_across_pages(): void
    {
        $endpoint = '/api/v1/admin/settings/business/favicon';
        $this->postJson($endpoint)->assertUnauthorized();
        $this->get('/favicon.png')->assertNotFound();
        $user = $this->login();

        $this->post($endpoint, ['favicon' => UploadedFile::fake()->createWithContent('icon.svg', '<svg/>')], ['Accept' => 'application/json'])
            ->assertUnprocessable()->assertJsonValidationErrors('favicon');
        $url = $this->post($endpoint, ['favicon' => UploadedFile::fake()->image('tab.jpg', 128, 64)], ['Accept' => 'application/json'])
            ->assertOk()->json('data.favicon_url');
        $this->getJson('/api/v1/admin/settings/business')->assertOk()->assertJsonPath('data.favicon_url', $url);
        $icon = $this->get($url)->assertOk()->assertHeader('Content-Type', 'image/png');
        self::assertSame([64, 64], array_slice(getimagesizefromstring($icon->getContent()), 0, 2));
        $this->get($url, ['If-None-Match' => $icon->headers->get('ETag')])->assertStatus(304);
        $this->get('/')->assertOk()->assertSee('href="'.$url.'"', false);
        $this->get('/admin')->assertOk()->assertSee('href="'.$url.'"', false);

        $role = Role::create(['key' => 'favicon-reader', 'name' => 'Favicon reader']);
        $role->permissions()->sync(Permission::whereIn('key', ['admin.access', 'business.view'])->pluck('id'));
        $user->roles()->sync([$role->id]);
        $this->deleteJson($endpoint)->assertForbidden();
        $user->roles()->sync([Role::where('key', 'operator')->sole()->id]);
        $this->deleteJson($endpoint)->assertOk()->assertJsonPath('data.favicon_url', '');
        $this->get($url)->assertNotFound();
    }

    public function test_enquiry_consent_has_no_adult_declaration_but_remains_required():void
    {
        $this->withoutVite();$this->get('/contact')->assertOk()->assertDontSee('I am 18 or older')->assertSee('parent or guardian');
        $this->postJson('/api/v1/inquiries',['name'=>'Example Enquirer','email'=>'example@example.test'])->assertUnprocessable()->assertJsonValidationErrors('privacy_consent');
        $this->postJson('/api/v1/inquiries',['name'=>'Example Enquirer','email'=>'example@example.test','privacy_consent'=>true])->assertCreated();
    }
}
