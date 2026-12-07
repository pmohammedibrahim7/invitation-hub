<a class="site-brand" href="{{ route('site.home') }}">
    @if ($logo)
        <img class="public-business-logo" src="{{ $logo }}" alt="{{ $brand }}">
    @else
        <span class="site-mark" aria-hidden="true">✦</span>{{ $brand }}
    @endif
</a>
