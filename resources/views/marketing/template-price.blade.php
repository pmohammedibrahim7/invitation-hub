<span class="template-price">
    @if($template->list_price_display)
        <del class="template-price-list"><span class="template-price-label">List price </span>{{ $template->list_price_display }}</del>
    @endif
    <strong class="template-price-final"><span class="template-price-label">Final price </span>{{ $template->price_display }}</strong>
</span>
