<?php

namespace Tests\Feature;

use App\Modules\Catalog\Infrastructure\Template;
use App\Modules\Identity\Application\{OperatorDetails,ProvisionOperator};
use App\Modules\Identity\Infrastructure\{User,Role,Permission};
use App\Modules\Invitations\Infrastructure\Invitation;
use App\Modules\Marketing\WeddingRetention;
use App\Modules\Media\Infrastructure\MediaAsset;
use Illuminate\Foundation\Testing\{RefreshDatabase,TestCase};
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\{DB,Queue,Storage};

final class InvitationWizardTest extends TestCase
{
    use RefreshDatabase;
    private function setupEditor():array
    {
        $this->withoutVite();Queue::fake();Storage::fake('media-local');config(['media.disk'=>'media-local']);
        app(ProvisionOperator::class)->handle(new OperatorDetails('Invitation Owner','wizard@example.test','StrongPass1234'));
        $user=User::sole();$user->forceFill(['two_factor_secret'=>encrypt('secret'),'two_factor_confirmed_at'=>now()])->save();
        $this->actingAs($user)->withSession(['identity.verified_factor'=>hash('sha256',$user->two_factor_secret)]);
        $this->artisan('catalog:install-templates',['keys'=>['burgundy-velvet-v1']])->assertSuccessful();
        $template=Template::sole();
        return [$user,['template_version_id'=>$template->latestVersion->id,'content'=>['bride'=>'Example Bride','groom'=>'Example Groom','wedding_date'=>'2029-01-31','timezone'=>'Asia/Kolkata','rsvp'=>['call'=>false,'whatsapp'=>false,'form'=>false],'sharing'=>['mode'=>'default']]]];
    }

    public function test_enabling_guest_responses_requires_a_customer_email_and_returns_a_separate_published_link(): void
    {
        [, $payload] = $this->setupEditor();
        $payload['content']['rsvp']['form'] = true;
        $base = '/api/v1/admin/invitations';
        $this->postJson($base,$payload)->assertUnprocessable()->assertJsonValidationErrors('content.response_email');
        $payload['content']['response_email'] = 'owner@example.test';
        $draft = $this->postJson($base,$payload)->assertCreated()->assertJsonPath('data.response_url', null)->json('data');
        $published = $this->putJson($base.'/'.$draft['id'].'/state',['status'=>'published','revision'=>$draft['revision']])->assertOk()->json('data');
        self::assertStringEndsWith('/rsvp-responses/'.$draft['public_id'], $published['response_url']);
    }

    public function test_optional_photos_are_validated_then_attached_atomically_on_final_submission():void
    {
        [, $payload]=$this->setupEditor();
        $this->getJson('/api/v1/admin/invitations/choices')->assertOk();self::assertSame(0,Invitation::count());self::assertSame(0,MediaAsset::count());
        $plain=$this->postJson('/api/v1/admin/invitations',$payload)->assertCreated()->json('data');
        self::assertSame(0,MediaAsset::count());
        $multipart=['template_version_id'=>$payload['template_version_id'],'content'=>json_encode($payload['content']),'photos'=>['couple'=>[UploadedFile::fake()->image('portrait.png',800,600)->size(10240)],'gallery'=>[UploadedFile::fake()->image('memory.jpg',800,600)],'social'=>[UploadedFile::fake()->image('share.webp',600,600)]]];
        $id=$this->post('/api/v1/admin/invitations',$multipart,['Accept'=>'application/json','Content-Length'=>'10485760'])->assertCreated()->json('data.id');
        self::assertSame(3,MediaAsset::count());self::assertSame(3,DB::table('invitation_media')->where('invitation_id',$id)->count());
        foreach(MediaAsset::all() as $asset)Storage::disk('media-local')->assertExists($asset->prefix().'/source');
        Queue::assertPushed(\App\Modules\Media\Application\ProcessMedia::class,3);
        $bad=$payload+['photos'=>['couple'=>[UploadedFile::fake()->image('too-big.png')->size(10241)]]];
        $this->post('/api/v1/admin/invitations',$bad,['Accept'=>'application/json'])->assertUnprocessable()->assertJsonValidationErrors('photos.couple.0');
        $bad['photos']['couple']=[UploadedFile::fake()->createWithContent('fake.png','<script>bad</script>')];
        $this->post('/api/v1/admin/invitations',$bad,['Accept'=>'application/json'])->assertUnprocessable();
        self::assertSame(2,Invitation::count());self::assertSame(3,MediaAsset::count());
        $this->post('/api/v1/admin/invitations/'.$plain['id'],['_method'=>'PUT','revision'=>1,'content'=>json_encode($payload['content']),'photos'=>['couple'=>[UploadedFile::fake()->image('new.png')]]],['Accept'=>'application/json'])->assertOk()->assertJsonPath('data.revision',2);
    }

    public function test_photo_permissions_delete_revision_and_hold_protection():void
    {
        [$user,$payload]=$this->setupEditor();$id=$this->postJson('/api/v1/admin/invitations',$payload)->assertCreated()->json('data.id');
        $this->putJson('/api/v1/admin/invitations/'.$id.'/state',['status'=>'disabled','revision'=>1])->assertOk()->assertJsonPath('data.status','disabled');
        $this->putJson('/api/v1/admin/invitations/'.$id.'/state',['status'=>'published','revision'=>2])->assertOk();
        $url=Invitation::findOrFail($id)->publicUrl();$this->get($url)->assertOk();
        $this->deleteJson('/api/v1/admin/invitations/'.$id,['revision'=>1])->assertConflict();
        $record=Invitation::findOrFail($id);$record->update(['content'=>$record->content+['retention_hold'=>true]]);
        $this->deleteJson('/api/v1/admin/invitations/'.$id,['revision'=>3])->assertConflict();
        $record->update(['content'=>$payload['content']]);
        $role=Role::create(['key'=>'invitation-writer','name'=>'Invitation writer']);$role->permissions()->sync(Permission::whereIn('key',['admin.access','invitations.view','invitations.create'])->pluck('id'));$ownerRoles=$user->roles()->pluck('roles.id');$user->roles()->sync([$role->id]);
        $this->post('/api/v1/admin/invitations',$payload+['photos'=>['couple'=>[UploadedFile::fake()->image('private.png')]]],['Accept'=>'application/json'])->assertForbidden();
        $this->deleteJson('/api/v1/admin/invitations/'.$id,['revision'=>3])->assertForbidden();
        $user->roles()->sync($ownerRoles);
        $this->deleteJson('/api/v1/admin/invitations/'.$id,['revision'=>3])->assertNoContent();
        $this->get($url)->assertNotFound();self::assertSame(0,Invitation::count());
    }

    public function test_calendar_month_expiry_is_enforced_before_cleanup_and_clamps_short_months():void
    {
        [, $payload]=$this->setupEditor();$payload['content']['rsvp']['form']=true;$payload['content']['response_email']='customer@example.test';$payload['content']['sections']=[['id'=>(string)\Illuminate\Support\Str::uuid(),'type'=>'event','version'=>1,'enabled'=>true,'payload'=>['title'=>'Reception','date'=>'2029-02-28']]];
        $id=$this->postJson('/api/v1/admin/invitations',$payload)->assertCreated()->json('data.id');$record=Invitation::findOrFail($id);$record->forceFill(['status'=>'published'])->save();
        self::assertSame('2029-05-28 23:59:59',app(WeddingRetention::class)->expires($record->content)->format('Y-m-d H:i:s'));
        self::assertSame('2029-04-30',app(WeddingRetention::class)->expires(['wedding_date'=>'2029-01-31'])->format('Y-m-d'));
        $this->travelTo(\Carbon\CarbonImmutable::parse('2029-05-28 23:59:58','Asia/Kolkata'));$this->get($record->publicUrl())->assertOk();$this->postJson($record->publicUrl().'/rsvp',[])->assertUnprocessable();
        $this->travelTo(\Carbon\CarbonImmutable::parse('2029-05-29 00:00:00','Asia/Kolkata'));$this->get($record->publicUrl())->assertNotFound();
        $this->postJson($record->publicUrl().'/rsvp',[])->assertNotFound();
        self::assertSame(1,Invitation::count());self::assertSame(1,app(WeddingRetention::class)->run(true)['invitations']);self::assertSame(1,app(WeddingRetention::class)->run()['invitations']);
        $this->travelBack();
    }
}
