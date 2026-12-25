<?php

namespace App\Modules\Invitations\Http;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

final class InvitationRequest extends FormRequest
{
    protected function prepareForValidation(): void
    {
        if(is_string($this->input('content'))){
            $raw=$this->input('content');abort_if(strlen($raw)>262144,413,'Invitation content exceeds 256 KiB.');
            try{$content=json_decode($raw,true,512,JSON_THROW_ON_ERROR);}catch(\JsonException){throw \Illuminate\Validation\ValidationException::withMessages(['content'=>'Invalid invitation content.']);}
            $this->merge(['content'=>$content]);
        }
        abort_if($this->isJson()&&strlen($this->getContent())>262144,413,'Invitation content exceeds 256 KiB.');
        if(count($this->file('photos',[]))>0)abort_unless($this->user()?->hasPermission('media.upload')&&$this->user()?->hasPermission('media.manage'),403,'Image uploads require media upload and manage permissions.');
    }

    public function withValidator($validator):void
    {
        $validator->after(function($validator){if($validator->errors()->isNotEmpty())return;$original=$this->routeIs('admin.invitations.update')?\App\Modules\Invitations\Infrastructure\Invitation::findOrFail($this->route('invitation'))->content:[];\App\Modules\Invitations\Domain\EventDateValidation::check($this->input('content'),$original,$validator);$total=0;foreach($this->file('photos',[]) as $files)foreach((array)$files as $file)$total+=$file->getSize();if($total>40*1024*1024)$validator->errors()->add('photos','Upload at most 40 MB of photos per submission.');});
    }

    public function rules(): array
    {
        $name = ['nullable', 'string', 'max:160'];
        $contactRequired = fn (): bool => in_array($this->input('content.rsvp.call'), [true, 1, '1'], true)
            || in_array($this->input('content.rsvp.whatsapp'), [true, 1, '1'], true);
        $rules = [
            'photos'=>['sometimes','array:couple,gallery,social'],
            'photos.couple'=>['sometimes','array','list','max:4'],
            'photos.gallery'=>['sometimes','array','list','max:10'],
            'photos.social'=>['sometimes','array','list','max:1'],
            'photos.*.*'=>['bail','required','file','image','mimes:jpg,jpeg,png,webp','max:10240','dimensions:max_width=8192,max_height=8192',function($attribute,$file,$fail){$size=@getimagesize($file->getPathname());if(!$size||$size[0]*$size[1]>12000000)$fail('Choose a valid image up to 12 megapixels.');}],
            'content.retention_hold'=>['sometimes','boolean'], 'content.retention_hold_reason'=>['nullable','required_if:content.retention_hold,true','string','max:500'],
            'content.authoring_version' => ['sometimes','integer', Rule::in([2])],
            'content' => ['required', 'array:response_email,bride,groom,bride_father,bride_mother,groom_father,groom_mother,wedding_date,wedding_time,timezone,venue,address,map_url,rsvp,sharing,theme_color,sections,authoring_version,retention_hold,retention_hold_reason,display_date,name_size,template_copy'],
            'content.theme_color' => ['nullable', Rule::in(['wine','rose','emerald','marigold','indigo','ivory'])],
            'content.bride' => ['required', 'string', 'max:160'],
            'content.groom' => ['required', 'string', 'max:160'],
            'content.bride_father' => $name,
            'content.bride_mother' => $name,
            'content.groom_father' => $name,
            'content.groom_mother' => $name,
            'content.wedding_date' => ['required', 'date_format:Y-m-d', 'after_or_equal:1900-01-01', 'before_or_equal:9999-12-31'],
            'content.display_date' => ['nullable', 'string', 'max:120'],
            'content.name_size' => ['nullable', 'integer', 'min:36', 'max:128'],
            'content.template_copy' => ['sometimes', 'array:hero_intro,hero_caption,enter_label,countdown_eyebrow,countdown_title,countdown_hint,events_eyebrow,events_title,event_details,directions,calendar,story_eyebrow,story_fallback,families_eyebrow,families_title,groom_family,bride_family,venue_eyebrow,venue_title,event_venue,directions_label,rsvp_eyebrow,rsvp_title,rsvp_button,closing_eyebrow,closing_fallback,share_label,entry_action,entry_hint,skip_label,countdown_revealed,scratch_label,scratch_aria,days_label,hours_label,minutes_label,seconds_label,countdown_button,rsvp_call,rsvp_whatsapp,rsvp_preview,rsvp_received,guest_name,attending,choose_answer,yes_label,no_label,guest_count,guest_message,send_rsvp,nav_events,nav_action'],
            'content.template_copy.*' => ['nullable', 'string', 'max:240'],
            'content.wedding_time' => ['nullable', 'date_format:H:i'],
            'content.timezone' => ['required', 'string', 'max:64', 'timezone:all_with_bc'],
            'content.venue' => ['nullable', 'string', 'max:255'],
            'content.address' => ['nullable', 'string', 'max:800'],
            'content.map_url' => ['nullable', 'url:https', 'max:2048', new \App\Rules\GoogleMapsUrl],
            'content.rsvp' => ['required', 'array:call,whatsapp,form,name,mobile'],
            'content.response_email' => [Rule::requiredIf(fn () => $this->boolean('content.rsvp.form')), 'nullable', 'string', 'email', 'max:254'],
            'content.rsvp.call' => ['required', 'boolean'],
            'content.rsvp.whatsapp' => ['required', 'boolean'],
            'content.rsvp.form' => ['required', 'boolean'],
            'content.rsvp.name' => [Rule::requiredIf($contactRequired), ...$name],
            'content.rsvp.mobile' => [Rule::requiredIf($contactRequired), 'nullable', 'string', 'regex:/\A\+[1-9][0-9]{6,14}\z/'],
            'content.sharing' => ['required', 'array:mode,title,description'],
            'content.sharing.mode' => ['required', Rule::in(['default', 'generic', 'custom'])],
            'content.sharing.title' => ['nullable', 'required_if:content.sharing.mode,custom', 'string', 'max:120'],
            'content.sharing.description' => ['nullable', 'string', 'max:240'],
        ];

        if ($this->has('content.sections')) {
            $rules = [
            'photos'=>['sometimes','array:couple,gallery,social'],
            'photos.couple'=>['sometimes','array','list','max:4'],
            'photos.gallery'=>['sometimes','array','list','max:10'],
            'photos.social'=>['sometimes','array','list','max:1'],
            'photos.*.*'=>['bail','required','file','image','mimes:jpg,jpeg,png,webp','max:10240','dimensions:max_width=8192,max_height=8192',function($attribute,$file,$fail){$size=@getimagesize($file->getPathname());if(!$size||$size[0]*$size[1]>12000000)$fail('Choose a valid image up to 12 megapixels.');}],...$rules, ...UpdateSectionsRequest::sectionRules(app(\App\Modules\Invitations\Domain\SectionCatalog::class), $this->input('content.sections'), 'content.sections')];
        }

        if ($this->routeIs('admin.invitations.update')) {
            $rules['revision'] = ['required', 'integer', 'min:1', 'max:2147483646'];
            $rules['template_version_id'] = ['prohibited'];
            $rules['music_enabled'] = ['prohibited'];
        } else {
            $rules['template_version_id'] = ['required', 'integer', 'min:1', 'max:999999999999999999'];
            $rules['music_enabled'] = ['sometimes', 'nullable', 'boolean'];
        }

        return $rules;
    }
}
