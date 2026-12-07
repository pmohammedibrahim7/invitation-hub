@php($previous = fn ($key) => is_scalar(old($key)) ? (string) old($key) : '')
@if($errors->any())
    <div class="site-form-error" role="alert">
        <p>Check the details below and try again.</p>
        <ul>@foreach($errors->all() as $error)<li>{{ $error }}</li>@endforeach</ul>
    </div>
@endif
<form novalidate method="post" action="{{ route('site.inquiry', [], false) }}" class="site-form">
    @csrf
    @if($selectedCard ?? null)
        <p class="site-selected">Invitation card: <strong>{{ $selectedCard->name }}</strong></p>
        <input type="hidden" name="card_design_id" value="{{ $selectedCard->id }}">
        <input type="hidden" name="interested_template" value="Card: {{ $selectedCard->name }}">
    @endif
    @if($selected ?? null)
        <p class="site-selected">Template <strong>{{ $selected->name }}</strong></p>
        <input type="hidden" name="template_id" value="{{ $selected->id }}">
        <input type="hidden" name="interested_template" value="{{ $selected->name }}">
    @elseif(!($selectedCard ?? null))
        <label>Preferred template 
            <input name="interested_template" value="{{ $previous('interested_template') }}" maxlength="160">
        </label>
    @endif
    <div class="site-form-pair">
        <label>Your name<input name="name" value="{{ $previous('name') }}" autocomplete="name" maxlength="160" data-required="true"></label>
        <label>Wedding date 
            <input type="date" name="wedding_date" value="{{ $previous('wedding_date') }}" min="{{ now('Asia/Kolkata')->toDateString() }}" max="9999-12-31">
        </label>
    </div>
    <p class="site-form-help" id="contact-options">Provide at least one way to reach you.</p>
    <div class="site-form-pair">
        <label>Email address<input type="email" name="email" value="{{ $previous('email') }}" autocomplete="email" maxlength="254" aria-describedby="contact-options"></label>
        <label>Mobile number<input type="tel" name="mobile" value="{{ $previous('mobile') }}" autocomplete="tel" maxlength="24" aria-describedby="contact-options"></label>
    </div>
    <label>WhatsApp number<input type="tel" name="whatsapp" value="{{ $previous('whatsapp') }}" maxlength="24" aria-describedby="contact-options"></label>
    <label>What would you like us to know? 
        <textarea name="message" rows="3" maxlength="4000">{{ $previous('message') }}</textarea>
    </label>
    <label class="privacy-form-consent"><input type="checkbox" name="privacy_consent" value="1" data-required="true"/> I agree to the use of the contact and event details submitted to respond to this enquiry. <a href="/privacy-policy">Privacy notice</a></label><p class="enquiry-guardian-note">Under 18? Please ask a parent or guardian to enquire using their own contact details. Do not submit a child’s personal details here.</p>
    <div class="site-form-bottom">
        <button type="submit" class="site-button">Send inquiry <span aria-hidden="true">↗</span></button>
        <a href="{{ route('site.privacy') }}">Privacy policy</a>
    </div>
</form>
