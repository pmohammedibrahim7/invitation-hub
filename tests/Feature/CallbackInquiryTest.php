<?php

namespace Tests\Feature;

use App\Modules\Leads\Infrastructure\Lead;
use Illuminate\Foundation\Testing\{RefreshDatabase, TestCase};

final class CallbackInquiryTest extends TestCase
{
    use RefreshDatabase;

    public function test_contact_is_saved_once_and_later_steps_only_update_that_session_lead(): void
    {
        $base='/api/v1/inquiries/'.\Illuminate\Support\Str::uuid();
        $contact=['name'=>'Sample Guest','mobile'=>'+919876543210','privacy_consent'=>1];
        $this->postJson($base.'/contact',array_replace($contact,['mobile'=>'12']))->assertUnprocessable();
        $this->postJson($base.'/contact',array_replace($contact,['privacy_consent'=>false]))->assertUnprocessable();
        $this->postJson($base.'/contact',$contact)->assertCreated();
        $this->postJson($base.'/contact',$contact)->assertOk();
        $lead=Lead::sole();
        self::assertSame('website',$lead->source);
        self::assertSame($contact['mobile'],$lead->mobile);
        self::assertNull($lead->wedding_date);
        $this->patchJson($base.'/details',['wedding_date'=>'2000-01-01'])->assertUnprocessable();
        $this->patchJson($base.'/details',['wedding_date'=>'2034-05-17'])->assertOk();
        $this->patchJson($base.'/details',['message'=>'Garden venue','source'=>'other'])->assertOk();
        self::assertSame('Garden venue',$lead->refresh()->message);
        self::assertSame('2034-05-17',$lead->wedding_date->toDateString());
        self::assertSame('website',$lead->source);
        $lead->forceFill(['revision'=>$lead->revision+1])->save();
        $this->patchJson($base.'/details',['message'=>'Changed'])->assertConflict();
        $this->flushSession();
        $this->patchJson($base.'/details',['email'=>'other@example.test'])->assertNotFound();
        self::assertNull($lead->fresh()->email);
    }
}

