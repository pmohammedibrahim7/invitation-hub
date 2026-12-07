@extends('marketing.layout')

@section('content')
    <section class="site-container site-section">
        <nav class="site-breadcrumb" aria-label="Breadcrumb">
            <a href="{{ route('site.home') }}">Home</a><span aria-hidden="true">/</span>
            <a href="{{ route('site.templates') }}">Templates</a><span aria-hidden="true">/</span>
            <span aria-current="page">{{ $template->name }}</span>
        </nav>
        <div class="site-template-detail">
            <div>
                <a class="site-text-link" href="{{ route('site.category', ['slug' => $template->category->slug]) }}">{{ $template->category->name }}</a>
                <h1>{{ $template->name }}</h1>
                @include('marketing.template-order')
                <p>Preview the layout with sample details. Send an inquiry to customize it for your wedding.</p>
                <a class="site-button" href="{{ route('site.contact', ['template' => $template->slug]) }}">Inquire about this template <span aria-hidden="true">↗</span></a>
                <a class="site-text-link site-live-preview" href="{{ $template->showcase_url ?? route('site.demo', ['slug' => $template->slug]) }}" rel="noreferrer">Open invitation website</a>
                <button class="site-text-link site-live-preview" id="site-preview-trigger" type="button" hidden>See animated preview</button>
            </div>
            <div class="site-detail-preview">
                <div id="site-preview-fallback">
                    @if($art = $template->artworkUrl('preview') ?? $template->artworkUrl('thumbnail'))
                        <img src="{{ $art }}" alt="Preview artwork for {{ $template->name }}">
                    @else
                        <div class="site-template-monogram"><span>Amara &amp; Julian</span><small>Saturday, 18 September 2027</small></div>
                    @endif
                </div>
                <div id="site-template-preview"></div>
                <script nonce="{{ Illuminate\Support\Facades\Vite::cspNonce() }}" type="application/json" id="site-preview-data">{!! Illuminate\Support\Js::encode($preview) !!}</script>
            </div>
        </div>
    </section>
@endsection

