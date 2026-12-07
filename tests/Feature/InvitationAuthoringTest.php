<?php

namespace Tests\Feature;

use App\Modules\Catalog\Infrastructure\Template;
use App\Modules\Catalog\Price;
use App\Modules\Identity\Application\OperatorDetails;
use App\Modules\Identity\Application\ProvisionOperator;
use App\Modules\Identity\Infrastructure\User;
use App\Modules\Invitations\Infrastructure\Invitation;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Foundation\Testing\TestCase;
use Illuminate\Support\Str;

final class InvitationAuthoringTest extends TestCase
{
    use RefreshDatabase;

    private function loginOperator(): void
    {
        $this->withoutVite();
        app(ProvisionOperator::class)->handle(new OperatorDetails('Authoring Operator', 'authoring@example.test', 'StrongPass1234'));
        $user = User::query()->sole();
        $user->forceFill(['two_factor_secret'=>encrypt('test-secret'), 'two_factor_confirmed_at'=>now()])->save();
        $this->actingAs($user)->withSession(['identity.verified_factor'=>hash('sha256', $user->two_factor_secret)]);
        $this->artisan('catalog:install-templates', ['keys'=>['garden-muslim-v1']])->assertSuccessful();
    }

    private function content(array $sections): array
    {
        return ['groom'=>'Groom', 'bride'=>'Bride', 'wedding_date'=>'2029-10-20', 'wedding_time'=>'10:30', 'timezone'=>'Asia/Kolkata',
            'rsvp'=>['call'=>false, 'whatsapp'=>false, 'form'=>false], 'sharing'=>['mode'=>'default'],
            'authoring_version'=>2, 'sections'=>$sections];
    }

    private function section(string $type, array $payload): array
    {
        return ['id'=>(string) Str::uuid(), 'type'=>$type, 'version'=>1, 'payload'=>$payload];
    }

    public function test_creation_and_edit_preserve_independent_event_details_and_ordered_optional_blocks(): void
    {
        $this->loginOperator();
        $sections = [
            $this->section('event', ['title'=>'Nikah', 'date'=>'2029-10-19', 'time'=>'11:00', 'venue'=>'Mosque', 'address'=>'Town A', 'map_url'=>'https://maps.app.goo.gl/Example']),
            $this->section('custom', ['title'=>null, 'content'=>'A blessing between our events']),
            $this->section('event', ['title'=>'Valima', 'date'=>'2029-10-21', 'time'=>'19:00', 'venue'=>'Hall', 'address'=>'Town B', 'map_url'=>'https://www.google.com/maps/search/?api=1&query=Hall']),
            $this->section('dua_1', ['title'=>null, 'meaning'=>'An additional prayer']),
            $this->section('dua_1', ['title'=>'A renamed prayer', 'meaning'=>'Another blessing']),
            $this->section('scripture', ['title'=>null, 'verse'=>'An editable verse', 'reference'=>'A reference']),
        ];
        $version = Template::query()->sole()->latestVersion;
        $created = $this->postJson('/api/v1/admin/invitations', ['template_version_id'=>$version->id, 'content'=>$this->content($sections)])->assertCreated();
        $id = $created->json('data.id');
        $stored = Invitation::query()->findOrFail($id);
        self::assertSame($sections, $stored->content['sections']);
        self::assertSame('2029-10-20', $stored->content['wedding_date']);
        self::assertSame($version->id, $stored->template_version_id);
        $sections[0]['payload']['title'] = 'Muhurtham';
        $sections[0]['payload']['date'] = '2030-01-02';
        array_splice($sections, 4, 1); // Removing a prayer does not remove the other one.
        $content = $this->content(array_reverse($sections));
        $this->putJson('/api/v1/admin/invitations/'.$id, ['revision'=>$stored->revision, 'content'=>$content])->assertOk();
        self::assertSame(array_reverse($sections), $stored->fresh()->content['sections']);
        self::assertSame('2029-10-20', $stored->fresh()->content['wedding_date']);
        $stored->refresh()->forceFill(['status'=>'published'])->save();
        $render = $this->get('/invite/'.$stored->public_id)->assertOk()->viewData('render');
        self::assertSame(2, $render['authoringVersion']);
        self::assertSame('Muhurtham', collect($render['sections'])->firstWhere('id', $sections[0]['id'])['label']);
        self::assertStringContainsString('2029-10-20', $render['countdownAt']);
    }

    public function test_authored_sections_reject_unsafe_links_unknown_payload_fields_and_duplicate_ids(): void
    {
        $this->loginOperator();
        $version = Template::query()->sole()->latestVersion;
        foreach (['http://google.com/maps', 'https://127.0.0.1/maps', 'https://example.com/maps', 'https://google.com@evil.example/maps'] as $url) {
            $sections = [$this->section('event', ['title'=>'Reception', 'date'=>'2029-10-21', 'map_url'=>$url])];
            $this->postJson('/api/v1/admin/invitations', ['template_version_id'=>$version->id, 'content'=>$this->content($sections)])
                ->assertUnprocessable()->assertJsonValidationErrors('content.sections.0.payload.map_url');
        }
        $section = $this->section('event', ['title'=>'Reception', 'date'=>'not-a-date', 'html'=>'<script>bad</script>']);
        $this->postJson('/api/v1/admin/invitations', ['template_version_id'=>$version->id, 'content'=>$this->content([$section, $section])])->assertUnprocessable();
        self::assertSame(0, Invitation::query()->count());
        $this->postJson('/api/v1/admin/invitations', ['template_version_id'=>$version->id, 'content'=>$this->content([])])->assertCreated()->assertJsonPath('data.content.sections', []);
    }

    public function test_countdown_titles_are_optional_without_hiding_legacy_empty_payloads(): void
    {
        $this->loginOperator();
        $version=Template::query()->where('slug','garden-muslim')->sole()->latestVersion;
        $sections=[$this->section('countdown',[]),$this->section('countdown',['title'=>'Our date, in bloom']),$this->section('countdown',['title'=>''])];
        $visible=app(\App\Modules\Invitations\Domain\SectionCatalog::class)->visible($sections,['countdown'=>true]);
        self::assertCount(3,$visible);self::assertSame('Countdown',$visible[0]['label']);self::assertSame('Our date, in bloom',$visible[1]['label']);self::assertSame('',$visible[2]['label']);
        self::assertSame([],app(\App\Modules\Invitations\Domain\SectionCatalog::class)->visible($sections,['countdown'=>false]));
        $this->postJson('/api/v1/admin/invitations',['template_version_id'=>$version->id,'content'=>$this->content($sections)])->assertCreated()->assertJsonPath('data.content.sections.1.payload.title','Our date, in bloom');
        foreach([['title'=>str_repeat('x',161)],['title'=>['nested']],['title'=>'Date','html'=>'<script>bad</script>']] as $payload){
            $this->postJson('/api/v1/admin/invitations',['template_version_id'=>$version->id,'content'=>$this->content([$this->section('countdown',$payload)])])->assertUnprocessable();
        }
    }

    public function test_every_template_starter_can_be_edited_and_saved_at_creation(): void
    {
        $this->loginOperator();
        $this->withoutMiddleware(\Illuminate\Routing\Middleware\ThrottleRequests::class);
        $this->artisan('catalog:install-templates')->assertSuccessful();
        $choices = $this->getJson('/api/v1/admin/invitations/choices')->assertOk()->json('data');
        self::assertNotEmpty($choices);
        $count = 0;
        foreach ($choices as $choice) {
            foreach ($choice['versions'] as $version) {
                $sections = $version['initial_sections'];
                foreach ($sections as &$section) {
                    $section['id'] = (string) Str::uuid();
                    if (in_array($section['type'], ['event','nikah','walima','reception'], true) && empty($section['payload']['date'])) $section['payload']['date'] = '2029-10-20';
                }
                unset($section);
                $this->postJson('/api/v1/admin/invitations', ['template_version_id'=>$version['id'], 'content'=>$this->content($sections)])->assertCreated();
                $count++;
            }
        }
        self::assertSame(array_sum(array_map(fn ($choice) => count($choice['versions']), $choices)), $count);
        self::assertGreaterThanOrEqual(40, $count);
    }

    public function test_rupee_prices_preserve_manual_text_and_never_duplicate_the_symbol(): void
    {
        foreach ([['1499','₹1499'], ['From 2,500','From ₹2,500'], ['₹1,499','₹1,499'], ['INR 1500','₹1500'], ['Rs. 1500','₹1500'], [null,'Price on request'], ['Contact for price','Contact for price']] as [$raw,$display]) {
            self::assertSame($display, Price::display($raw));
        }
        $this->loginOperator();
        $template = Template::query()->sole();
        $template->update(['price_text'=>'From 2,500']);
        $this->getJson('/api/v1/admin/templates/'.$template->id)->assertOk()->assertJsonPath('data.price_display', 'From ₹2,500');
        $this->get('/templates/'.$template->slug)->assertOk()->assertSee('From ₹2,500');
    }
}

