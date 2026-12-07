@php($orderUrl = \App\Modules\Marketing\WebsiteSettings::orderUrl($template, $channels['WhatsApp'] ?? null))
<div class="site-template-order">
    @unless($priceShown ?? false)
        <p class="site-template-price">@include('marketing.template-price')</p>
    @endunless
    @if($orderUrl)
        <a class="site-whatsapp-order" href="{{ $orderUrl }}" target="_blank" rel="noopener noreferrer" aria-label="WhatsApp to order {{ $template->name }} (opens in a new tab)">
            @include('marketing.whatsapp-icon')<span>WhatsApp to order</span>
        </a>
    @else
        <span class="site-whatsapp-order is-unavailable" aria-disabled="true" title="WhatsApp ordering is currently unavailable.">@include('marketing.whatsapp-icon')<span>WhatsApp to order</span></span>
    @endif
</div>
