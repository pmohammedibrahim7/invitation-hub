<?php

namespace Tests\Feature;

use App\Modules\Cards\{CardCatalog, CardDesign, CardDocument};
use App\Modules\Identity\Application\{OperatorDetails, ProvisionOperator};
use App\Modules\Identity\Infrastructure\User;
use Illuminate\Foundation\Testing\{RefreshDatabase, TestCase};
use Illuminate\Support\Facades\DB;

final class CardAvailabilityTest extends TestCase
{
    use RefreshDatabase;

    private function login(): void
    {
        $this->withoutVite();
        app(ProvisionOperator::class)->handle(new OperatorDetails('Cards Operator','cards@example.test','StrongPass1234'));
        $user=User::sole();
        $user->forceFill(['two_factor_secret'=>encrypt('test-secret'),'two_factor_confirmed_at'=>now()])->save();
        $this->actingAs($user)->withSession(['identity.verified_factor'=>hash('sha256',$user->two_factor_secret)]);
    }

    public function test_global_switch_hides_public_cards_while_staff_can_manage_and_export_them(): void
    {
        $this->login();
        $design=CardDesign::firstOrFail();
        $payload=['name'=>'Private keepsake','design_id'=>$design->id,'content'=>CardCatalog::entries()[$design->renderer_key]['sample'],'final_event_date'=>'2029-11-20','timezone'=>'Asia/Kolkata','retention_hold'=>false,'retention_hold_reason'=>null];
        $id=$this->postJson('/api/v1/admin/cards',$payload)->assertCreated()->json('data.id');
        $this->putJson('/api/v1/admin/features/card_invitations',['enabled'=>false])->assertNoContent();
        foreach (['/cards','/cards/'.$design->slug,'/contact?card='.$design->slug] as $url) {
            $this->get($url)->assertRedirect(route('site.templates'));
            $redirect = $this->get($url, ['X-Public-Spa'=>'1'])->assertRedirect(route('site.templates'));
            $this->get($redirect->headers->get('Location'), ['X-Public-Spa'=>'1'])->assertOk()->assertJsonPath('page','templates')->assertJsonPath('cardsEnabled',false);
        }
        foreach (['/admin/cards','/api/v1/admin/cards','/api/v1/admin/cards/designs','/api/v1/admin/cards/'.$id] as $url) {
            $this->get($url)->assertOk();
        }
        $this->putJson('/api/v1/admin/cards/'.$id, $payload + ['revision'=>1])->assertOk();
        $this->postJson('/api/v1/admin/cards/'.$id.'/export', ['revision'=>2,'format'=>'pdf'])->assertOk();
        $this->postJson('/api/v1/admin/leads', ['name'=>'Card customer','email'=>'admin-lead@example.test','status'=>'new','card_design_id'=>$design->id])->assertCreated();
        $this->postJson('/api/v1/inquiries',['name'=>'Example','email'=>'example@example.test','privacy_consent'=>true,'card_design_id'=>$design->id])->assertUnprocessable()->assertJsonValidationErrors('card_design_id');
        $this->get('/',['X-Public-Spa'=>'1'])->assertOk()->assertJsonPath('cardsEnabled',false)->assertJsonCount(0,'cardDesigns')->assertJsonPath('selectedCard',null);
        $this->get('/')->assertOk()->assertDontSee('href="'.route('site.cards').'"',false);
        $this->getJson('/api/v1/site-features')->assertOk()->assertJsonPath('cardsEnabled',false)->assertHeader('Cache-Control','no-store, private');
        $this->getJson('/api/v1/admin/access')->assertOk()->assertJsonPath('data.cards_enabled',false);
        self::assertStringNotContainsString('/cards',$this->get('/sitemap.xml')->streamedContent());
        $groups=$this->get('/sitemap',['X-Public-Spa'=>'1'])->assertOk()->json('sitemapLinks');
        self::assertFalse(collect($groups)->flatMap(fn($g)=>$g['links'])->contains(fn($link)=>str_ends_with($link['url'],'/cards')));
        self::assertSame(1,CardDocument::count());
        $this->get('/templates')->assertOk();
        $this->putJson('/api/v1/admin/features/card_invitations',['enabled'=>true])->assertNoContent();
        $this->get('/cards')->assertOk();
        $this->getJson('/api/v1/admin/cards/'.$id)->assertOk()->assertJsonPath('data.name','Private keepsake');
    }

    public function test_disabling_the_last_card_format_hides_public_cards_until_reenabled(): void
    {
        $this->login();
        $format = \App\Modules\Cards\CatalogFormat::where('key', 'card')->firstOrFail();
        foreach ([false, true] as $active) {
            $this->putJson('/api/v1/admin/cards/formats/'.$format->id, ['name'=>$format->name, 'active'=>$active])->assertOk();
            $this->getJson('/api/v1/site-features')->assertJsonPath('cardsEnabled', $active);
            $this->get('/', ['X-Public-Spa'=>'1'])->assertJsonPath('cardsEnabled', $active);
            $this->get('/admin/cards')->assertOk();
            if ($active) {
                $this->get('/cards')->assertOk();
            } else {
                $this->get('/cards')->assertRedirect(route('site.templates'));
                $this->get('/')->assertDontSee('href="'.route('site.cards').'"', false);
            }
        }
    }

    public function test_card_prices_are_scoped_to_cards_and_installer_preserves_manual_changes(): void
    {
        foreach(CardCatalog::entries() as $key=>$entry){
            $photo=($entry['photo_card']??false)||collect($entry['sample']['blocks'])->contains(fn($b)=>!empty($b['image_layout']));
            $design=CardDesign::where('renderer_key',$key)->sole();
            self::assertSame($photo?'69':'50',$design->price_text);
            self::assertSame($photo?'₹69':'₹50',CardCatalog::payload($design)['price']);
        }
        $design=CardDesign::first();$design->update(['price_text'=>'99']);CardCatalog::install();
        self::assertSame('99',$design->fresh()->price_text);
    }

    public function test_card_switch_cannot_be_overridden_at_invitation_level(): void
    {
        $this->login();
        $this->putJson('/api/v1/admin/invitations/999/features/card_invitations',['enabled'=>true])->assertUnprocessable();
        self::assertFalse(collect(app(\App\Modules\Features\FeatureFlags::class)->resolve(999,999))->has('card_invitations'));
        self::assertSame(0,DB::table('invitation_features')->count());
    }
}
