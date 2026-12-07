@unless(app()->isLocal() && app(\Illuminate\Foundation\Vite::class)->isRunningHot())
    @foreach(app(\App\Modules\Catalog\Application\RendererRegistry::class)->stylesFor($renderer) as $stylesheet)
        <link rel="stylesheet" href="{{ asset('build/'.$stylesheet) }}" data-invitation-style>
    @endforeach
@endunless
