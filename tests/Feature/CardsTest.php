<?php
namespace Tests\Feature;
use App\Modules\Cards\{CardCatalog,CardDesign,CardDocument,CatalogFormat};
use App\Modules\Identity\Application\{OperatorDetails,ProvisionOperator};
use App\Modules\Identity\Infrastructure\User;
use Illuminate\Foundation\Testing\{RefreshDatabase,TestCase};
final class CardsTest extends TestCase {
 use RefreshDatabase;
 private function operator(): User {$this->withoutVite();app(ProvisionOperator::class)->handle(new OperatorDetails('Cards Operator','cards@example.test','StrongPass1234'));$u=User::sole();$u->forceFill(['two_factor_secret'=>encrypt('test-secret'),'two_factor_confirmed_at'=>now()])->save();$this->actingAs($u)->withSession(['identity.verified_factor'=>hash('sha256',$u->two_factor_secret)]);return $u;}
 private function payload():array {$d=CardDesign::firstOrFail();return ['name'=>'Private customer sample','design_id'=>$d->id,'content'=>CardCatalog::entries()[$d->renderer_key]['sample'],'final_event_date'=>'2029-11-20','timezone'=>'Asia/Kolkata','retention_hold'=>false,'retention_hold_reason'=>null];}
 public function test_public_card_collection_uses_samples_and_separate_format_and_religion_filters():void {
  $this->withoutVite();self::assertSame(count(CardCatalog::entries()),CardDesign::count());$this->get('/cards',['X-Public-Spa'=>'1'])->assertOk()->assertJsonCount(count(CardCatalog::entries()),'cardDesigns')->assertJsonCount(3,'cardReligions');
  $this->get('/cards?religion=muslim-wedding',['X-Public-Spa'=>'1'])->assertOk()->assertJsonCount(5,'cardDesigns');
  $d=CardDesign::first();$this->get('/cards/'.$d->slug)->assertOk()->assertSee('Invitation cards');$this->get('/contact?card='.$d->slug,['X-Public-Spa'=>'1'])->assertOk()->assertJsonPath('selectedCard.id',$d->id);
  $this->get('/sitemap.xml')->assertOk();self::assertStringNotContainsString('/cards/'.$d->slug,$this->get('/sitemap.xml')->streamedContent());
  $this->get('/api/v1/admin/cards')->assertUnauthorized();$this->getJson('/api/v1/admin/cards')->assertUnauthorized();
 }
 public function test_card_creation_validation_revision_pinning_and_export_authorisation():void {
  $this->operator();$payload=$this->payload();$created=$this->postJson('/api/v1/admin/cards',$payload)->assertCreated()->assertJsonPath('data.revision',1)->json('data');
  $this->get('/admin/cards')->assertOk();$this->getJson('/api/v1/admin/cards/'.$created['id'])->assertOk()->assertHeader('Cache-Control','no-store, private');
  $this->get('/cards/'.CardDesign::first()->slug)->assertDontSee('Private customer sample');
  foreach(['png','jpg','pdf','gif'] as $format)$this->postJson('/api/v1/admin/cards/'.$created['id'].'/export',['format'=>$format,'revision'=>1])->assertOk();
  $payload['revision']=1;$payload['content']['blocks'][0]['text']='Unique private updated wording';$this->putJson('/api/v1/admin/cards/'.$created['id'],$payload)->assertOk()->assertJsonPath('data.revision',2);$this->putJson('/api/v1/admin/cards/'.$created['id'],$payload)->assertConflict();$this->postJson('/api/v1/admin/cards/'.$created['id'].'/export',['format'=>'pdf','revision'=>1])->assertConflict();
  $bad=$this->payload();$bad['content']['blocks'][0]['font']='url(https://evil.invalid/font)';$bad['content']['margins']['top']=-2;$bad['content']['html']='<script>bad</script>';$this->postJson('/api/v1/admin/cards',$bad)->assertUnprocessable()->assertJsonValidationErrors(['content','content.blocks.0.font','content.margins.top']);
  $bad=$this->payload();unset($bad['content']['margins']['left']);$this->postJson('/api/v1/admin/cards',$bad)->assertUnprocessable()->assertJsonValidationErrors('content.margins.left');
  $bad=$this->payload();$bad['content']['blocks'][0]['image_id']=str_repeat('a',32);$this->postJson('/api/v1/admin/cards',$bad)->assertUnprocessable();
  $user=User::create(['name'=>'No card access','email'=>'none@example.test','password'=>'StrongPass1234','active'=>true]);$user->forceFill(['active'=>true,'two_factor_secret'=>encrypt('second-secret'),'two_factor_confirmed_at'=>now()])->save();$this->flushSession();$this->actingAs($user)->withSession(['identity.verified_factor'=>hash('sha256',$user->two_factor_secret)]);$this->getJson('/api/v1/admin/cards/'.$created['id'])->assertForbidden();$this->postJson('/api/v1/admin/cards/'.$created['id'].'/export',['format'=>'pdf','revision'=>2])->assertForbidden();
 }
 public function test_design_visibility_price_formats_leads_and_csrf():void {
  $this->operator();$d=CardDesign::first();$this->putJson('/api/v1/admin/cards/designs/'.$d->id,['name'=>$d->name,'active'=>true,'category_id'=>$d->category_id,'format_id'=>$d->format_id,'price_text'=>'499'])->assertOk();$this->get('/cards/'.$d->slug,['X-Public-Spa'=>'1'])->assertOk()->assertJsonPath('cardDesign.price','₹499');
  $this->postJson('/api/v1/inquiries',['name'=>'Example Guest','email'=>'guest@example.test','privacy_consent'=>true,'card_design_id'=>$d->id,'interested_template'=>'Card: '.$d->name])->assertCreated();self::assertSame($d->id,\App\Modules\Leads\Infrastructure\Lead::sole()->card_design_id);
  $this->postJson('/api/v1/admin/cards/formats',['name'=>'Save the date cards','key'=>'save-the-date','active'=>true])->assertOk();self::assertSame('card',CatalogFormat::where('key','save-the-date')->sole()->kind);
  $this->putJson('/api/v1/admin/cards/designs/'.$d->id,['name'=>$d->name,'active'=>false,'category_id'=>$d->category_id,'format_id'=>$d->format_id])->assertOk();$this->get('/cards/'.$d->slug)->assertNotFound();$this->postJson('/api/v1/inquiries',['name'=>'Guest','email'=>'guest@example.test','privacy_consent'=>true,'card_design_id'=>$d->id])->assertUnprocessable();
  CardCatalog::install();self::assertFalse($d->fresh()->active);self::assertSame(count(CardCatalog::entries()),CardDesign::count());
  $this->app->instance('env','local');$this->withSession(['_token'=>'known-token']);$this->postJson('/api/v1/admin/cards',$this->payload())->assertStatus(419);$this->app->instance('env','testing');
 }
 public function test_card_retention_obeys_final_day_timezone_and_legal_hold():void {
  $this->operator();$a=$this->postJson('/api/v1/admin/cards',$this->payload())->assertCreated()->json('data');self::assertStringStartsWith('2029-11-27T18:29:59',CardDocument::findOrFail($a['id'])->expires_at->toISOString());
  $b=$this->payload();$b['retention_hold']=true;$b['retention_hold_reason']='Required contractual record';$this->postJson('/api/v1/admin/cards',$b)->assertCreated();$this->travelTo(now()->setDate(2029,11,28));
  $retention=app(\App\Modules\Marketing\WeddingRetention::class);self::assertSame(1,$retention->run(true)['cards']);self::assertSame(2,CardDocument::count());self::assertSame(1,$retention->run()['cards']);self::assertSame(1,CardDocument::count());self::assertTrue(CardDocument::sole()->retention_hold);
 }
}
