<!doctype html>
<html lang="en">
    <head>
        @include('site-favicon')
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1">
        <meta name="description" content="{{ $description }}">
        <title>{{ $seo['document_title'] }}</title>
        <link rel="canonical" href="{{ $canonical }}">
        <meta name="robots" content="{{ $seo['noindex'] ? 'noindex, follow' : 'index, follow, max-image-preview:large' }}">
        @if($seo['keywords'])<meta name="keywords" content="{{ $seo['keywords'] }}">@endif
        @if($seo['google_verification'])<meta name="google-site-verification" content="{{ $seo['google_verification'] }}">@endif
        @if($seo['bing_verification'])<meta name="msvalidate.01" content="{{ $seo['bing_verification'] }}">@endif
        <meta property="og:type" content="website">
        <meta property="og:locale" content="{{ $seo['locale'] }}">
        <link rel="describedby" href="/llms.txt" type="text/plain">
        <meta property="og:site_name" content="{{ $brand }}">
        <meta property="og:title" content="{{ $title }}">
        <meta property="og:description" content="{{ $description }}">
        <meta property="og:url" content="{{ $canonical }}">
        <meta name="twitter:card" content="{{ $shareImage ? 'summary_large_image' : 'summary' }}">
        <meta name="twitter:title" content="{{ $title }}">
        <meta name="twitter:description" content="{{ $description }}">
        @if($shareImage)
            <meta property="og:image" content="{{ $shareImage }}">
            <meta property="og:image:alt" content="{{ $brand }} digital wedding invitations">
            <meta name="twitter:image" content="{{ $shareImage }}">
        @endif
        <script nonce="{{ Illuminate\Support\Facades\Vite::cspNonce() }}" type="application/ld+json">{!! Illuminate\Support\Js::encode($schema) !!}</script>
        @viteReactRefresh
        @include('invitations.loading-head')
        @vite('resources/js/public/main.tsx')
    </head>
    <body>
        @include('invitations.loading-body', ['loadingMessage'=>'Opening the studio…'])
        <div id="public-app"></div>
        <script nonce="{{ Illuminate\Support\Facades\Vite::cspNonce() }}" type="application/json" id="public-page-data">{!! Illuminate\Support\Js::encode($spa) !!}</script>
        <div id="public-fallback" class="royal-site">
        <a href="#main" class="site-skip">Skip to content</a>
        <header class="site-header">
            <div class="site-container site-header-inner">
                @include('marketing.brand', ['logo' => $spa['siteDesign']['navigation_logo'] ?: $spa['lightLogo']])
                <nav aria-label="Main navigation"><a href="{{ route('site.home') }}" @if($page==='home') aria-current="page" @endif>Home</a>
                    <a href="{{ route('site.templates') }}" @if(in_array($page, ['templates', 'template'], true)) aria-current="page" @endif>{{ $spa['siteDesign']['navigation_websites'] }}</a>
                    @if(\App\Modules\Cards\CardAvailability::enabled())<a href="{{ route('site.cards') }}" @if(in_array($page, ['cards','card'], true)) aria-current="page" @endif>{{ $spa['siteDesign']['navigation_cards'] }}</a>@endif
                    <a href="{{ route('site.categories') }}" @if(in_array($page, ['categories', 'category'], true)) aria-current="page" @endif>{{ $spa['siteDesign']['navigation_categories'] }}</a>
                    <a href="{{ route('site.about') }}" @if($page === 'about') aria-current="page" @endif>{{ $spa['siteDesign']['navigation_about'] }}</a>
                </nav>
                <a class="site-button site-button-outline site-contact" href="{{ route('site.contact') }}">{{ $spa['siteDesign']['navigation_contact'] }}</a>
            </div>
        </header>
        <main id="main">
            @yield('content')
        </main>
        <footer class="site-footer">
            <div class="site-container site-footer-inner">
                @include('marketing.brand', ['logo' => $spa['lightLogo'] ?: $spa['siteDesign']['navigation_logo']])
                <nav aria-label="Footer navigation">
                    <a href="{{ route('site.directory') }}">{{ $spa['siteDesign']['navigation_sitemap'] }}</a>
                    <a href="{{ route('site.contact') }}">{{ $spa['siteDesign']['navigation_contact'] }}</a>
                    <a href="{{ route('site.privacy') }}">{{ $spa['siteDesign']['navigation_privacy'] }}</a>
                    <a href="{{ route('site.terms') }}">{{ $spa['siteDesign']['navigation_terms'] }}</a>
                </nav>
                @include('marketing.channels')
            </div>
        </footer>
        @include('marketing.whatsapp-float', ['whatsappUrl' => $page === 'template' ? \App\Modules\Marketing\WebsiteSettings::orderUrl($template, $channels['WhatsApp'] ?? null) : ($channels['WhatsApp'] ?? null)])
        </div>
    </body>
</html>
