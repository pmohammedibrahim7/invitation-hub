<aside class="preview-order-summary" aria-label="Template price and ordering">
    <a href="{{ route('site.template', ['slug'=>$template->slug]) }}">{{ $template->name }}</a>
    <strong>{{ $template->price_display }}</strong>
    @if($whatsappUrl ?? null)
        <a class="preview-order-button" href="{{ $whatsappUrl }}" target="_blank" rel="noopener noreferrer">@include('marketing.whatsapp-icon') WhatsApp to order</a>
    @endif
</aside>
