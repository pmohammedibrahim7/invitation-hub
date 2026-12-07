@php($payload = $section['payload'])
<section class="invitation-card" data-section-type="{{ $section['type'] }}">
    @if(($section['show_name'] ?? true) !== false && filled($section['label']))<h2>{{ $section['label'] }}</h2>@endif
    @switch($section['type'])
        @case('bismillah')
        @case('dua_1')
        @case('dua_2')
            @if(filled($payload['arabic'] ?? null))<p class="invitation-arabic" lang="ar" dir="rtl">{{ $payload['arabic'] }}</p>@endif
            @if(filled($payload['meaning'] ?? null))<p>{{ $payload['meaning'] }}</p>@endif
            @break
        @case('invitation_message')
            <p>{{ $payload['message'] }}</p>
            @break
        @case('event')
        @case('nikah')
        @case('walima')
        @case('reception')
            <p><time datetime="{{ $payload['date'].(filled($payload['time'] ?? null) ? 'T'.$payload['time'] : '') }}">
                {{ \Carbon\CarbonImmutable::createFromFormat('!Y-m-d', $payload['date'])->format('l, j F Y') }}
                @if(filled($payload['time'] ?? null)) · {{ $payload['time'] }} ({{ $content['timezone'] }}) @endif
            </time></p>
            @if(filled($payload['venue'] ?? null))<p>{{ $payload['venue'] }}</p>@endif
            @if(filled($payload['address'] ?? null))<p>{{ $payload['address'] }}</p>@endif
            @if(($features['google_maps'] ?? false) && filled($payload['map_url'] ?? null))<a href="{{ $payload['map_url'] }}" target="_blank" rel="noopener noreferrer">Get directions</a>@endif
            @break
        @case('countdown')
            <p><time datetime="{{ $countdown }}">{{ $render['weddingDate'] }}</time></p>
            <p role="timer" data-countdown="{{ $countdown }}" hidden></p>
            @break
        @case('family_members')
        @case('best_compliments')
            <ul>@foreach($payload['names'] as $name)<li>{{ $name }}</li>@endforeach</ul>
            @break
        @case('hero')
            <p>{{ $payload['invocation'] ?? '' }}</p><p>{{ $payload['intro'] ?? '' }}</p>
            @break
        @case('couple_story')
            <p>{{ $payload['content'] ?? '' }}</p>
            @break
        @case('blessings')
            <p>{{ $payload['bride_family'] ?? '' }}</p><p>{{ $payload['groom_family'] ?? '' }}</p>
            @break
        @case('closing')
            <p>{{ $payload['message'] ?? '' }}</p>
            @break
        @case('scripture')
            <p>{{ $payload['verse'] ?? '' }}</p><p>{{ $payload['reference'] ?? '' }}</p>
            @break
        @case('livestream')
            <p>{{ $payload['note'] ?? '' }}</p>
            @if(filter_var($payload['url'] ?? '', FILTER_VALIDATE_URL) && strtolower(parse_url($payload['url'], PHP_URL_SCHEME) ?? '') === 'https')
                <a href="{{ $payload['url'] }}" target="_blank" rel="noopener noreferrer">Watch the ceremony</a>
            @endif
            @break
        @case('custom')
            <p style="white-space:pre-line;overflow-wrap:anywhere">{{ $payload['content'] }}</p>
            @break
    @endswitch
</section>
