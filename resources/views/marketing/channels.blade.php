@if($channels)
    <ul class="site-channels" aria-label="Contact channels">
        @foreach($channels as $label => $link)
            <li><a href="{{ $link }}" rel="noreferrer">{{ $label }}</a></li>
        @endforeach
    </ul>
@endif
