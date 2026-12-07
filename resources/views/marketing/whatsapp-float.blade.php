@php($whatsappUrl = \App\Modules\Marketing\WebsiteSettings::whatsappUrl())
@if($whatsappUrl)
    <a id="site-whatsapp" class="whatsapp-float" href="{{ $whatsappUrl }}" target="_blank" rel="noopener noreferrer" aria-label="Chat with us on WhatsApp (opens in a new tab)">
        @include('marketing.whatsapp-icon')
    </a>
@endif

@if($instagramUrl = \App\Modules\Marketing\WebsiteSettings::instagramUrl())
    <a class="instagram-float" href="{{ $instagramUrl }}" target="_blank" rel="noopener noreferrer" aria-label="Open our Instagram (opens in a new tab)">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r=".8" fill="currentColor"/></svg>
    </a>
@endif
