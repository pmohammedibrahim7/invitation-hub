<!doctype html>
<html lang="en">
    <head>
        @include('site-favicon')
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1">
        <meta name="robots" content="noindex">
        <meta name="referrer" content="no-referrer">
        <title>{{ $preview ? 'Preview · ' : '' }}{{ $shareTitle }}</title>
        @unless($preview)
            <meta name="description" content="{{ $shareDescription }}">
            <meta property="og:type" content="website">
            <meta property="og:title" content="{{ $shareTitle }}">
            <meta property="og:description" content="{{ $shareDescription }}">
            <meta property="og:url" content="{{ $invitation->publicUrl() }}">
            <meta name="twitter:card" content="{{ $shareImage ? 'summary_large_image' : 'summary' }}">
            <meta name="twitter:title" content="{{ $shareTitle }}">
            <meta name="twitter:description" content="{{ $shareDescription }}">
            @if($shareImage)
                <meta property="og:image" content="{{ $shareImage }}">
                <meta name="twitter:image" content="{{ $shareImage }}">
            @endif
            <link rel="canonical" href="{{ $invitation->publicUrl() }}">
        @endunless
        <style nonce="{{ Illuminate\Support\Facades\Vite::cspNonce() }}">
            .invitation-page:has(.pi:not([data-phase=open]), .ec:not([data-phase=open]), .eng-letter[data-open=false], .re:not([data-phase=open])) > .guest-response-area { display: none; }
            .guest-response-area > #native-rsvp { max-width: 44rem; margin-inline: auto; }
        </style>
        @viteReactRefresh
        @include('invitations.loading-head')
        @include('invitations.renderer-styles')
        @vite('resources/js/invitations/main.tsx')
    </head>
    <body data-invitation-template="{{ $renderer }}">
        @include('invitations.loading-body')
        @if($preview) @include('marketing.preview-order') @endif
        <main class="invitation-page">
            @if($preview)<p class="invitation-preview">Admin preview</p>@endif
            <header>
                <div id="invitation-fallback" class="invitation-fallback">
                    <h1>{{ $render['bride'] }} &amp; {{ $render['groom'] }}</h1>
                    <p>{{ $render['weddingDate'] }}</p>
                    @if($render['venue'])<p>{{ $render['venue'] }}</p>@endif
                </div>
                <div id="invitation-renderer"></div>
                <script nonce="{{ Illuminate\Support\Facades\Vite::cspNonce() }}" type="application/json" id="invitation-data">{!! Illuminate\Support\Js::encode(['rendererKey' => $renderer, 'data' => $render]) !!}</script>
            </header>
            @if($media['couple'])
                <section class="invitation-card">
                    <h2>Couple photos</h2>
                    <div class="invitation-images">
                        @foreach($media['couple'] as $asset)
                            @include('invitations.media-image', ['slot' => 'couple', 'alt' => 'Couple photo'])
                        @endforeach
                    </div>
                </section>
            @endif
            @php($showMap = ($features['google_maps'] ?? false) && filled($content['map_url'] ?? null))
            @if(filled($content['wedding_time'] ?? null) || filled($content['address'] ?? null) || $showMap)
                <section class="invitation-card">
                    <h2>{{ $occasion }} details</h2>
                    @if(filled($content['wedding_time'] ?? null))
                        <p><time datetime="{{ $content['wedding_date'].'T'.$content['wedding_time'] }}">{{ $content['wedding_time'] }}</time>
                            <span>({{ $content['timezone'] }})</span></p>
                    @endif
                    @if(filled($content['address'] ?? null))<p>{{ $content['address'] }}</p>@endif
                    @if($showMap)<a href="{{ $content['map_url'] }}" rel="noreferrer">Open Google Maps</a>@endif
                </section>
            @endif
            @if(($features['parents'] ?? false) && (filled($content['bride_father'] ?? null) || filled($content['bride_mother'] ?? null) || filled($content['groom_father'] ?? null) || filled($content['groom_mother'] ?? null)))
                <section class="invitation-card" data-native-parents>
                    <h2>With their families</h2>
                    @foreach(['bride', 'groom'] as $side)
                        @php($parents = array_filter([$content[$side.'_father'] ?? null, $content[$side.'_mother'] ?? null], fn ($name) => filled($name)))
                        @if($parents)<p>{{ implode(' & ', $parents) }}</p>@endif
                    @endforeach
                </section>
            @endif
            @foreach($sections as $section)
                @include('invitations.section')
            @endforeach
            @if($asset = $media['music'][0] ?? null)
                <noscript><details class="invitation-card">
                    <summary>Music</summary>
                    <audio controls preload="none" src="{{ $mediaUrl('music', $asset, 'main') }}" aria-label="Wedding music"></audio>
                </details></noscript>
            @endif
            @if($asset = $media['video'][0] ?? null)
                <section class="invitation-card">
                    <h2>Video</h2>
                    <video controls playsinline preload="none" poster="{{ $mediaUrl('video', $asset, 'poster') }}" src="{{ $mediaUrl('video', $asset, 'main') }}" aria-label="Wedding video"></video>
                </section>
            @endif
            @if(($features['rsvp'] ?? false) && ($rsvp['call'] || $rsvp['whatsapp'] || $rsvp['form']))
                <div class="guest-response-area"><section class="invitation-card" id="native-rsvp">
                    <h2>{{ data_get($render, 'templateCopy.rsvp_title', 'RSVP') }}</h2>
                    @if($rsvp['call'] || $rsvp['whatsapp'])
                        <p>{{ $rsvp['name'] }}</p>
                        <div class="invitation-contact">
                            @if($rsvp['call'])<a href="tel:{{ $rsvp['mobile'] }}">{{ data_get($render, 'templateCopy.rsvp_call', 'Call to RSVP') }}</a>@endif
                            @if($rsvp['whatsapp'])<a href="https://wa.me/{{ substr($rsvp['mobile'], 1) }}" rel="noreferrer">{{ data_get($render, 'templateCopy.rsvp_whatsapp', 'RSVP on WhatsApp') }}</a>@endif
                        </div>
                    @endif
                    @if($rsvp['form'])
                        @if($preview)
                            <p>{{ data_get($render, 'templateCopy.rsvp_preview', 'The RSVP form will be available to guests when this invitation is published.') }}</p>
                        @elseif(session('rsvp_received') === $invitation->public_id)
                            <p role="status">{{ data_get($render, 'templateCopy.rsvp_received', 'Thank you. Your RSVP was received.') }}</p>
                        @else
                            @if($errors->any())
                                <ul class="invitation-errors" role="alert">
                                    @foreach($errors->all() as $error)<li>{{ $error }}</li>@endforeach
                                </ul>
                            @endif
                            <form novalidate method="post" action="{{ route('invitation.rsvp', ['publicId' => $invitation->public_id], false) }}">
                                @csrf
                                <input type="hidden" name="submission_token" value="{{ $submissionToken }}">
                                <label>{{ data_get($render, 'templateCopy.guest_name', 'Your name') }}<input name="guest_name" value="{{ old('guest_name') }}" maxlength="160" autocomplete="name" data-required="true"></label>
                                <label for="attending">{{ data_get($render, 'templateCopy.attending', 'Will you attend?') }}</label>
                                <select id="attending" name="attending" data-required="true">
                                    <option value="">{{ data_get($render, 'templateCopy.choose_answer', 'Choose an answer') }}</option>
                                    <option value="1" @selected(old('attending') === '1')>{{ data_get($render, 'templateCopy.yes_label', 'Yes') }}</option>
                                    <option value="0" @selected(old('attending') === '0')>{{ data_get($render, 'templateCopy.no_label', 'No') }}</option>
                                </select>
                                <label>{{ data_get($render, 'templateCopy.guest_count', 'Guests, including yourself, if attending') }}
                                    <input name="guest_count" type="number" min="1" max="20" value="{{ old('guest_count') }}" inputmode="numeric">
                                </label>
                                <label>{{ data_get($render, 'templateCopy.guest_message', 'Message (optional)') }}<textarea name="message" maxlength="2000" rows="3">{{ old('message') }}</textarea></label>
                                <label><input type="checkbox" name="privacy_consent" value="1" data-required="true"> I am 18 or older and agree to share my name, attendance, party size and message with the event organiser and invitation administrator to organise this event. Please do not include children’s personal details. <a href="/privacy-policy">Privacy notice</a></label>
                                <button type="submit">{{ data_get($render, 'templateCopy.send_rsvp', 'Send RSVP') }}</button>
                            </form>
                        @endif
                    @endif
                </section></div>
            @endif
        </main>
        @if($preview) @include('marketing.whatsapp-float') @endif
    </body>
</html>

