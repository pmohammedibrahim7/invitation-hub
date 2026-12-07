<!doctype html>
<html lang="en">
<head>
    @include('site-favicon')
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="robots" content="noindex">
    <title>{{ $template->name }} · Sample invitation</title>
    <link rel="canonical" href="{{ $spa['canonical'] }}">
    <meta property="og:type" content="website">
    <meta property="og:locale" content="en_IN">
    <meta property="og:site_name" content="{{ $spa['brand'] }}">
    <meta property="og:title" content="{{ $template->name }} · {{ $spa['brand'] }}">
    <meta property="og:description" content="{{ $spa['description'] }}">
    <meta property="og:url" content="{{ $spa['canonical'] }}">
    @if(!empty($spa['image']))
        <meta property="og:image" content="{{ $spa['image'] }}">
        <meta property="og:image:alt" content="{{ $template->name }} invitation preview">
        <meta name="twitter:image" content="{{ $spa['image'] }}">
    @endif
    <meta name="twitter:card" content="{{ empty($spa['image']) ? 'summary' : 'summary_large_image' }}">
    <meta name="twitter:title" content="{{ $spa['title'] }}">
    <meta name="twitter:description" content="{{ $spa['description'] }}">
    @include('invitations.loading-head')
    @include('invitations.renderer-styles')
    @viteReactRefresh
    @vite('resources/js/public/main.tsx')
</head>
<body data-invitation-template="{{ $renderer }}">
    @include('invitations.loading-body')
    <div id="public-app"></div>
    <script nonce="{{ Illuminate\Support\Facades\Vite::cspNonce() }}" type="application/json" id="public-page-data">{!! Illuminate\Support\Js::encode($spa) !!}</script>
    <div id="public-fallback">
    @include('marketing.preview-order')
    <main class="invitation-page">
        <div id="invitation-fallback" class="invitation-fallback"><h1>{{ $render['groom'] }} &amp; {{ $render['bride'] }}</h1><p>{{ $render['weddingDate'] }}</p></div>
        <div id="invitation-renderer"></div>
        <script nonce="{{ Illuminate\Support\Facades\Vite::cspNonce() }}" type="application/json" id="invitation-data">{!! Illuminate\Support\Js::encode(['rendererKey' => $renderer, 'data' => $render]) !!}</script>
        @foreach($sections as $section) @include('invitations.section') @endforeach
        <section class="invitation-card"><h2>Like this invitation?</h2><p>This is a sample design. Names and events are illustrative.</p><p><a href="{{ route('site.contact', ['template' => $template->slug]) }}">Make this invitation yours</a> · <a href="{{ route('site.templates') }}">Back to templates</a></p></section>
    </main>
    @include('marketing.whatsapp-float')
    </div>
</body>
</html>
