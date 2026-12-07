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
                @if($showcase ?? false)<p class="site-text-link">Open invitation website</p>@endif
            </div>
            <span aria-hidden="true">↗</span>
        </div>
    </a>
    @include('marketing.template-order')
</article>

