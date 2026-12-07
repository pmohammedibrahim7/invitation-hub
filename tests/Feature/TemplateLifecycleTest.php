<?php

namespace Tests\Feature;

use App\Modules\Cards\{CardCatalog,CardDesign,CardDocument};
use App\Modules\Catalog\Infrastructure\Template;
use App\Modules\Identity\Application\{OperatorDetails,ProvisionOperator};
use App\Modules\Identity\Infrastructure\{User,Role,Permission};
use Illuminate\Foundation\Testing\{RefreshDatabase,TestCase};

final class TemplateLifecycleTest extends TestCase
{
    use RefreshDatabase;

    private function login(): User
    {
        $this->withoutVite();
        app(ProvisionOperator::class)->handle(new OperatorDetails('Owner','owner@example.test','StrongPass1234'));
        $user=User::sole();$user->forceFill(['two_factor_secret'=>encrypt('secret'),'two_factor_confirmed_at'=>now()])->save();
        $this->actingAs($user)->withSession(['identity.verified_factor'=>hash('sha256',$user->two_factor_secret)]);
        return $user;
    }

    public function test_website_status_and_delete_preserve_published_invitations_and_prevent_reuse(): void
    {
        $user=$this->login();$this->artisan('catalog:install-templates',['keys'=>['burgundy-velvet-v1']])->assertSuccessful();
        $template=Template::whereHas('versions',fn($q)=>$q->where('renderer_key','burgundy-velvet-v1'))->firstOrFail();
        $version=$template->latestVersion;
        $content=['groom'=>'Example Groom','bride'=>'Example Bride','wedding_date'=>'2029-10-20','wedding_time'=>'14:30','timezone'=>'Asia/Kolkata','venue'=>'Example Hall','address'=>'Chennai','rsvp'=>['call'=>false,'whatsapp'=>false,'form'=>true,'name'=>'','mobile'=>''],'sharing'=>['mode'=>'default']];
        $invite=app(\App\Modules\Invitations\Application\CreateInvitation::class)->handle($user->id,$version->id,$content);
        $invite->forceFill(['status'=>'published'])->save();
        $this->patchJson('/api/v1/admin/templates/'.$template->id.'/status',['active'=>false])->assertOk()->assertJsonPath('data.active',false);
        $this->get('/templates/'.$template->slug)->assertNotFound();$this->get('/invite/'.$invite->public_id)->assertOk();
        $this->patchJson('/api/v1/admin/templates/'.$template->id.'/status',['active'=>true])->assertOk();
        $this->get('/templates/'.$template->slug)->assertOk();
        $this->deleteJson('/api/v1/admin/templates/'.$template->id)->assertNoContent();
        self::assertNotNull($template->fresh()->deleted_at);self::assertFalse($template->fresh()->active);
        $this->getJson('/api/v1/admin/templates/counts')->assertOk()->assertJsonPath('data.total',0);
        $this->getJson('/api/v1/admin/templates/choices')->assertOk()->assertJsonCount(0,'data');
        $this->get('/templates/'.$template->slug)->assertNotFound();
        $this->getJson('/api/v1/admin/templates/'.$template->id)->assertNotFound();
        $this->patchJson('/api/v1/admin/templates/'.$template->id.'/status',['active'=>true])->assertNotFound();
        $this->get('/invite/'.$invite->public_id)->assertOk()->assertSee('Example Groom');
        self::assertSame(1,$template->versions()->count());
        $this->postJson('/api/v1/admin/invitations',['template_version_id'=>$version->id,'content'=>$content])->assertUnprocessable();
        // Running the built-in installer must not resurrect a deleted design.
        $this->artisan('catalog:install-templates',['keys'=>['burgundy-velvet-v1']])->assertSuccessful();
        self::assertNotNull($template->fresh()->deleted_at);
    }

    public function test_card_delete_preserves_saved_document_exports_and_removes_public_choices(): void
    {
        $this->login();$design=CardDesign::where('renderer_key','muslim-burgundy-v1')->sole();
        $payload=['name'=>'Private Ruby Card','design_id'=>$design->id,'content'=>CardCatalog::entries()[$design->renderer_key]['sample'],'final_event_date'=>'2029-11-20','timezone'=>'Asia/Kolkata','retention_hold'=>false,'retention_hold_reason'=>null];
        $id=$this->postJson('/api/v1/admin/cards',$payload)->assertCreated()->json('data.id');
        $this->patchJson('/api/v1/admin/cards/designs/'.$design->id.'/status',['active'=>false])->assertOk();
        $this->get('/cards/'.$design->slug)->assertNotFound();
        $this->patchJson('/api/v1/admin/cards/designs/'.$design->id.'/status',['active'=>true])->assertOk();
        $this->get('/cards/'.$design->slug)->assertOk();
        $this->deleteJson('/api/v1/admin/cards/designs/'.$design->id)->assertNoContent();
        $this->get('/cards/'.$design->slug)->assertNotFound();
        $this->postJson('/api/v1/admin/cards',$payload)->assertNotFound();
        $this->postJson('/api/v1/admin/cards/'.$id.'/export',['format'=>'pdf','revision'=>1])->assertOk();
        $this->putJson('/api/v1/admin/cards/'.$id,$payload+['revision'=>1])->assertOk();
        $ids=collect($this->getJson('/api/v1/admin/cards/designs')->json('data'))->pluck('id');self::assertFalse($ids->contains($design->id));
        CardCatalog::install();self::assertNotNull($design->fresh()->deleted_at);self::assertSame(1,CardDocument::count());
        $payload['content']['artwork']='https://evil.invalid/picture.png';$this->postJson('/api/v1/admin/cards',$payload)->assertUnprocessable()->assertJsonValidationErrors('content.artwork');
    }

    public function test_delete_requires_separate_permission_and_all_new_samples_are_installed(): void
    {
        $user=$this->login();self::assertSame(31,CardDesign::count());
        $role=Role::create(['key'=>'status-only','name'=>'Status editor']);
        $role->permissions()->sync(Permission::whereIn('key',['admin.access','cards.view','cards.manage','templates.view','templates.update'])->pluck('id'));
        $user->roles()->sync([$role->id]);
        $design=CardDesign::first();$this->patchJson('/api/v1/admin/cards/designs/'.$design->id.'/status',['active'=>false])->assertOk();
        $this->deleteJson('/api/v1/admin/cards/designs/'.$design->id)->assertForbidden();
        $this->deleteJson('/api/v1/admin/templates/1')->assertForbidden();
        $this->patchJson('/api/v1/admin/cards/designs/'.$design->id.'/status',['active'=>'invalid'])->assertUnprocessable();
        self::assertNull($design->fresh()->deleted_at);
        foreach(array_slice(CardCatalog::entries(),-10) as $entry){self::assertCount(1,array_filter([$entry['sample']['artwork']]));self::assertFileExists(public_path('images/cards/'.$entry['sample']['artwork'].'.webp'));}
    }
}
