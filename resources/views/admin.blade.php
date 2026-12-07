<!doctype html>
<html lang="en">
    <head>
        @include('site-favicon')
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1">
        <meta name="robots" content="noindex, noarchive">
        <title>{{ config('app.name') }} · Administration</title>
        @viteReactRefresh
        @vite('resources/js/admin/main.tsx')
    </head>
    <body>
        <div id="root" data-admin-path="{{ route('admin.dashboard', [], false) }}" data-brand-name="{{ \App\Modules\Marketing\WebsiteSettings::profile()['business_name'] }}" data-brand-logo="{{ \App\Modules\Marketing\SiteDesign::values()['navigation_logo'] }}" data-document-path="{{ request()->path() }}" @if(filled($localOperatorEmail ?? null)) data-operator-email="{{ $localOperatorEmail }}" @endif></div>
        <noscript>Enable JavaScript to use administration.</noscript>
    </body>
</html>
