<article class="site-template-card">
    <a href="{{ ($showcase ?? false) ? ($template->showcase_url ?? route('site.demo', ['slug' => $template->slug])) : route('site.template', ['slug' => $template->slug]) }}"
        @if($showcase ?? false) rel="noreferrer" @endif>
        <div class="site-template-art">
            @if($thumbnail = $template->artworkUrl('thumbnail', 'thumb') ?? $template->artworkUrl('preview', 'thumb'))
                <img src="{{ $thumbnail }}" width="480" height="360" loading="lazy" decoding="async" alt="">
            @else
                <span class="site-template-monogram" aria-hidden="true">{{ $template->name }}</span>
            @endif
        </div>
        <div class="site-template-label">
            <div><h3>{{ $template->name }}</h3><p>{{ $template->category->name }}</p>
            </div>
            <span aria-hidden="true">↗</span>
        </div>
    </a>
    <p class="site-template-price">@include('marketing.template-price')</p>
    <a class="site-text-link" href="{{ route('site.demo', ['slug' => $template->slug]) }}" target="_blank" rel="noopener noreferrer"
        aria-label="Preview template {{ $template->name }} (opens in a new tab)">Preview template</a>
    @include('marketing.template-order', ['priceShown' => true])
</article>

