<?php
namespace Tests\Feature;

use App\Modules\Catalog\Infrastructure\Template;
use App\Modules\Cards\CardDesign;
use App\Modules\Identity\Application\{OperatorDetails,ProvisionOperator};
use App\Modules\Identity\Infrastructure\User;
use Illuminate\Foundation\Testing\{RefreshDatabase,TestCase};
use Illuminate\Support\Facades\DB;

final class EventDateAndPricingTest extends TestCase
{
    use RefreshDatabase;
    private function setupInvitation():array
    {
        $this->withoutVite();$this->travelTo(\Carbon\CarbonImmutable::parse('2029-06-20 14:30','Asia/Kolkata'));
        app(ProvisionOperator::class)->handle(new OperatorDetails('Owner','date@example.test','StrongPass1234'));
        $user=User::sole();$user->forceFill(['two_factor_secret'=>encrypt('secret'),'two_factor_confirmed_at'=>now()])->save();
        $this->actingAs($user)->withSession(['identity.verified_factor'=>hash('sha256',$user->two_factor_secret)]);
        $this->artisan('catalog:install-templates',['keys'=>['burgundy-velvet-v1']])->assertSuccessful();
        return ['template_version_id'=>Template::sole()->latestVersion->id,'content'=>['bride'=>'Bride','groom'=>'Groom','wedding_date'=>'2029-06-20','wedding_time'=>'15:00','timezone'=>'Asia/Kolkata','rsvp'=>['call'=>false,'whatsapp'=>false,'form'=>false],'sharing'=>['mode'=>'default']]];
    }
    public function test_new_and_changed_event_dates_and_times_use_invitation_timezone():void
    {
        $data=$this->setupInvitation();$bad=$data;$bad['content']['wedding_date']='2029-06-19';
        $this->postJson('/api/v1/admin/invitations',$bad)->assertUnprocessable()->assertJsonValidationErrors('content.wedding_date');
        $bad=$data;$bad['content']['wedding_time']='14:29';$this->postJson('/api/v1/admin/invitations',$bad)->assertUnprocessable()->assertJsonValidationErrors('content.wedding_time');
        $event=['id'=>(string)\Illuminate\Support\Str::uuid(),'type'=>'event','version'=>1,'payload'=>['title'=>'Reception','date'=>'2029-06-20','time'=>'14:00']];
        $bad=$data;$bad['content']['sections']=[$event];$this->postJson('/api/v1/admin/invitations',$bad)->assertUnprocessable()->assertJsonValidationErrors('content.sections.0.payload.time');
        $event['payload']['time']='16:00';$data['content']['sections']=[$event];
        $id=$this->postJson('/api/v1/admin/invitations',$data)->assertCreated()->json('data.id');
        $event['payload']['date']='2029-06-19';$this->putJson('/api/v1/admin/invitations/'.$id.'/sections',['revision'=>1,'sections'=>[$event]])->assertUnprocessable()->assertJsonValidationErrors('sections.0.payload.date');
        $this->travelTo(\Carbon\CarbonImmutable::parse('2029-06-21 14:30','Asia/Kolkata'));
        $data['content']['bride']='Corrected Bride';$this->putJson('/api/v1/admin/invitations/'.$id,['revision'=>1,'content'=>$data['content']])->assertOk();
        $data['content']['wedding_time']='13:00';$this->putJson('/api/v1/admin/invitations/'.$id,['revision'=>2,'content'=>$data['content']])->assertUnprocessable();
        $this->postJson('/api/v1/inquiries',['name'=>'Guest','email'=>'guest@example.test','wedding_date'=>'2029-06-20','privacy_consent'=>true])->assertUnprocessable()->assertJsonValidationErrors('wedding_date');
        $this->travelBack();
    }
    public function test_blank_website_prices_default_to_599_and_lower_prices_are_raised_without_changing_card_prices():void
    {
        $this->setupInvitation();$template=Template::sole();$template->update(['price_text'=>'  ']);self::assertSame('599',$template->fresh()->price_text);self::assertSame('₹599',$template->fresh()->price_display);
        $template->update(['price_text'=>'799']);self::assertSame('₹799',$template->fresh()->price_display);
        $template->update(['price_text'=>null]);self::assertSame('599',$template->fresh()->price_text);
        self::assertSame('50',CardDesign::where('renderer_key','muslim-letter-v1')->sole()->price_text);
        DB::table('templates')->where('id',$template->id)->update(['price_text'=>'']);$migration=require database_path('migrations/2026_12_17_000035_enforce_minimum_website_template_price.php');$migration->up();self::assertSame('599',$template->fresh()->price_text);
        $template->update(['price_text'=>'149']);self::assertSame('599',$template->fresh()->price_text);
        $this->travelBack();
    }

    public function test_website_templates_expose_standard_and_custom_list_prices(): void
    {
        $this->setupInvitation();
        $template = Template::sole();
        $endpoint = '/api/v1/admin/templates/'.$template->id;
        $fields = ['name' => $template->name, 'category_id' => $template->category_id, 'active' => true];
        $this->putJson($endpoint, $fields + ['price_text' => '599', 'list_price' => 1299])->assertOk()
            ->assertJsonPath('data.price_display', '₹599')->assertJsonPath('data.list_price_display', '₹1,299');
        $this->putJson($endpoint, $fields + ['price_text' => '449'])->assertUnprocessable()->assertJsonValidationErrors('price_text');
        $this->putJson($endpoint, $fields + ['price_text' => '599', 'list_price' => 449])->assertUnprocessable()->assertJsonValidationErrors('list_price');
        $this->putJson($endpoint, $fields + ['list_price' => 1299])->assertOk()
            ->assertJsonPath('data.list_price', 1299)->assertJsonPath('data.list_price_display', '₹1,299');
        $this->get('/templates/'.$template->slug, ['X-Public-Spa' => '1'])->assertOk()
            ->assertJsonPath('template.price', '₹599')->assertJsonPath('template.listPrice', '₹1,299');
        $this->putJson($endpoint, $fields + ['list_price' => null])->assertOk()
            ->assertJsonPath('data.list_price_display', null);
    }

    public function test_named_animated_templates_have_premium_prices_on_install_and_upgrade(): void
    {
        $this->withoutVite();
        $this->artisan('catalog:install-templates', ['keys' => ['palace-muslim-v2', 'moonlit-pavilion-v1', 'palace-hindu-v2', 'lantern-courtyard-v1', 'magnolia-conservatory-v1', 'courtyard-study-v3', 'sunrise-courtyard-v1']])
            ->assertSuccessful();
        $this->assertDatabaseCount('templates', 7);
        foreach (Template::all() as $template) {
            self::assertSame('₹999', $template->price_display);
            self::assertSame('₹1,999', $template->list_price_display);
        }
        DB::table('templates')->update(['price_text' => '399']);
        $migration = require database_path('migrations/2026_12_12_000034_price_animated_invitations.php');
        $migration->up();
        self::assertSame(7, Template::where('price_text', '999')->where('list_price', 1999)->count());
    }
}
