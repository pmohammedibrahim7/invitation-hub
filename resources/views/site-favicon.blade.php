@if ($favicon = \App\Modules\Marketing\BusinessFaviconController::url())
    <link id="site-favicon" rel="icon" type="image/png" sizes="64x64" href="{{ $favicon }}">
@endif
