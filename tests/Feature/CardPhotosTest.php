<?php
namespace Tests\Feature;
use App\Modules\Cards\{CardCatalog,CardDesign,CardDocument};
use App\Modules\Identity\Application\{OperatorDetails,ProvisionOperator};
use App\Modules\Identity\Infrastructure\User;
use App\Modules\Media\Infrastructure\MediaAsset;
use Illuminate\Foundation\Testing\{RefreshDatabase,TestCase};
use Illuminate\Support\Facades\DB;
final class CardPhotosTest extends TestCase {
 use RefreshDatabase;
 private function login():void {$this->withoutVite();app(ProvisionOperator::class)->handle(new OperatorDetails('Photo Operator','photos@example.test','StrongPass1234'));$u=User::sole();$u->forceFill(['two_factor_secret'=>encrypt('test'),'two_factor_confirmed_at'=>now()])->save();$this->actingAs($u)->withSession(['identity.verified_factor'=>hash('sha256',$u->two_factor_secret)]);}
 public function test_photo_pairs_are_validated_private_and_both_images_are_referenced():void {
  $this->login();$design=CardDesign::where('renderer_key','christian-glasshouse-v1')->sole();$content=CardCatalog::entries()[$design->renderer_key]['sample'];
  $ids=[];foreach(['bride','groom'] as $role){$asset=MediaAsset::create(['public_id'=>bin2hex(random_bytes(16)),'label'=>$role,'kind'=>'image','source_mime'=>'image/jpeg']);$asset->forceFill(['status'=>'ready','variants'=>[]])->save();$ids[]=$asset;}
  $this->getJson('/api/v1/admin/media/'.$ids[0]->public_id)->assertOk()->assertJsonPath('data.status','ready')->assertJsonMissingPath('data.variants');
  $index=collect($content['blocks'])->search(fn($b)=>($b['image_layout']??null)==='pair');$content['blocks'][$index]['image_id']=$ids[0]->public_id;$content['blocks'][$index]['right_image_id']=$ids[1]->public_id;$content['blocks'][$index]['right_image_x']=35;$content['blocks'][$index]['right_image_y']=75;
  $payload=['name'=>'Private photo couple','design_id'=>$design->id,'content'=>$content,'final_event_date'=>'2029-11-20','timezone'=>'Asia/Kolkata','retention_hold'=>false,'retention_hold_reason'=>null];
  $doc=$this->postJson('/api/v1/admin/cards',$payload)->assertCreated()->json('data');self::assertSame(2,DB::table('card_media')->where('card_document_id',$doc['id'])->count());
  foreach($ids as $asset)self::assertTrue(app(\App\Modules\Media\Application\DeleteMedia::class)->referenced($asset->id));
  $this->get('/cards/'.$design->slug)->assertOk()->assertDontSee($ids[0]->public_id)->assertDontSee('Private photo couple');
  $payload['revision']=1;$payload['content']['blocks'][$index]['right_image_id']=null;$this->putJson('/api/v1/admin/cards/'.$doc['id'],$payload)->assertOk();self::assertSame(1,DB::table('card_media')->where('card_document_id',$doc['id'])->count());self::assertFalse(app(\App\Modules\Media\Application\DeleteMedia::class)->referenced($ids[1]->id));
  $bad=$payload;$bad['content']['blocks'][$index]['image_x']=101;$bad['content']['blocks'][$index]['image_shape']='url(evil)';$this->postJson('/api/v1/admin/cards',$bad)->assertUnprocessable();
  $bad=$payload;$bad['content']['blocks'][$index]['right_image_id']='https://evil.invalid/photo.jpg';$this->postJson('/api/v1/admin/cards',$bad)->assertUnprocessable();
 }
 public function test_photo_layout_samples_install_without_changing_existing_design_settings():void {
  $this->login();$d=CardDesign::where('renderer_key','muslim-letter-v1')->sole();$d->update(['name'=>'Keep my name','price_text'=>'799','active'=>false]);$this->artisan('cards:install-designs')->assertSuccessful();self::assertSame('Keep my name',$d->fresh()->name);self::assertSame('799',$d->fresh()->price_text);self::assertFalse($d->fresh()->active);self::assertSame(31,CardDesign::count());
  foreach(CardCatalog::entries() as $key=>$entry){$payload=['name'=>'Example customer card','design_id'=>CardDesign::where('renderer_key',$key)->sole()->id,'content'=>$entry['sample'],'final_event_date'=>'2029-11-20','timezone'=>'Asia/Kolkata','retention_hold'=>false,'retention_hold_reason'=>null];if($key==='muslim-letter-v1')continue;$this->postJson('/api/v1/admin/cards',$payload)->assertCreated();}
 }
}
