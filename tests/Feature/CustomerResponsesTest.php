<?php

namespace Tests\Feature;

use App\Modules\Catalog\Infrastructure\TemplateVersion;
use App\Modules\Identity\Application\{OperatorDetails, ProvisionOperator};
use App\Modules\Identity\Infrastructure\User;
use App\Modules\Invitations\Application\CreateInvitation;
use Illuminate\Foundation\Testing\{RefreshDatabase, TestCase};
use Illuminate\Support\Facades\Mail;

final class CustomerResponsesTest extends TestCase
{
    use RefreshDatabase;

    public function test_customer_can_only_read_their_invitation_after_using_the_emailed_link(): void
    {
        $this->withoutVite();
        config(['mail.default'=>'array', 'mail.from.address'=>'studio@example.test']);
        app(ProvisionOperator::class)->handle(new OperatorDetails('Owner','owner@example.test','StrongPass1234'));
        $this->artisan('catalog:install-templates',['keys'=>['burgundy-velvet-v1']])->assertSuccessful();
        $content = ['bride'=>'Bride','groom'=>'Groom','wedding_date'=>'2035-10-20','timezone'=>'UTC',
            'response_email'=>'customer@example.test','sharing'=>['mode'=>'default'],'rsvp'=>['form'=>true,'call'=>false,'whatsapp'=>false]];
        $create = fn () => app(CreateInvitation::class)->handle(User::sole()->id, TemplateVersion::sole()->id, $content);
        $invite = $create();
        $other = $create();
        foreach ([$invite,$other] as $record) {
            $record->forceFill(['status'=>'published'])->save();
        }
        $path = '/rsvp-responses/'.$invite->public_id;
        $otherPath = '/rsvp-responses/'.$other->public_id;
        $guest = ['submission_token'=>bin2hex(random_bytes(16)), 'privacy_consent'=>1, 'guest_name'=>'Private guest', 'guest_count'=>2, 'attending'=>true];
        $this->postJson('/invite/'.$invite->public_id.'/rsvp',$guest)->assertOk();
        $this->get('/invite/'.$invite->public_id)->assertDontSee($content['response_email'])->assertSee('Send RSVP');
        $this->get($path)->assertOk()->assertDontSee('Private guest');
        $this->post($path,['email'=>'someone@example.test'])->assertRedirect();
        $messages = Mail::mailer()->getSymfonyTransport()->messages();
        self::assertCount(0,$messages);
        $this->post($path,['email'=>$content['response_email']])->assertRedirect();
        $message = $messages->sole()->getOriginalMessage();
        self::assertSame($content['response_email'],$message->getTo()[0]->getAddress());
        preg_match('~/verify/([a-f0-9]{64})~',$message->getTextBody(),$matches);
        $verify = '/verify/'.$matches[1];
        $this->get($otherPath.$verify)->assertRedirect();
        $this->get($otherPath)->assertSee('Email my sign-in link');
        $this->get($path.$verify)->assertRedirect();
        $this->get($path)->assertOk()->assertSee('Private guest');
        $this->get($otherPath)->assertSee('Email my sign-in link');
        $this->post($path.'/logout')->assertRedirect();
        $this->get($path.$verify)->assertRedirect();
        $this->get($path)->assertDontSee('Private guest');
        $invite->forceFill(['status'=>'disabled'])->save();
        $this->get($path)->assertNotFound();
    }
}
