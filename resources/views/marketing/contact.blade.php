@extends('marketing.layout')

@section('content')
    <section class="site-container site-section site-inquiry">
        <div class="site-inquiry-intro">
            <h1>Let’s talk about your wedding.</h1>
            <p>Tell us about the invitation you’d like to create. We’ll follow up using the contact details you provide.</p>
            @php($business = \App\Modules\Marketing\WebsiteSettings::profile())
            <address><strong>{{ $business['business_name'] }}</strong><p>{{ $business['business_place'] }}</p>@if($business['business_phone'])<p><a href="tel:{{ preg_replace('/[^+0-9]/','',$business['business_phone']) }}">{{ $business['business_phone'] }}</a></p>@endif @if($business['business_email'])<p><a href="mailto:{{ $business['business_email'] }}">{{ $business['business_email'] }}</a></p>@endif</address>
            @include('marketing.channels')
        </div>
        <div class="site-form-card">
            @if(session('inquiry_received'))
                <div class="site-form-message" role="status">
                    <h2>Thank you for your inquiry.</h2>
                    <p>We received your details and will use them to get in touch.</p>
                    <a class="site-text-link" href="{{ route('site.templates') }}">Browse templates</a>
                </div>
            @else
                <h2>Send an inquiry</h2>
                @include('marketing.inquiry-form')
            @endif
        </div>
    </section>
@endsection
