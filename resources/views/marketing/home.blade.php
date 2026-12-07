@extends('marketing.layout')

@section('content')
    @php($design = $spa['siteDesign'])
    <section class="atelier-hero">
        <img class="atelier-palace-backdrop" src="{{ $design['hero_image_palace'] }}" alt="">
        <div class="atelier-hero-inner">
            <div class="atelier-copy">
                @if($design['hero_label'])<span class="atelier-label">{{ $design['hero_label'] }}</span>@endif
                <h1>{{ $design['hero_title'] }} <em>{{ $design['hero_emphasis'] }}</em></h1>
                <p>{{ $design['hero_description'] }}</p>
                <div class="atelier-actions">
                    @if($design['hero_button'] && $design['hero_button_url'])<a class="royal-gold" href="{{ $design['hero_button_url'] }}">{{ $design['hero_button'] }}</a>@endif
                    @if(!empty($channels['WhatsApp']))<a class="atelier-chat" href="{{ $channels['WhatsApp'] }}">WhatsApp inquiry</a>@endif
                </div>
            </div>
            <div class="atelier-piece">
                <div class="atelier-portrait"><img src="{{ $design['hero_image_palace'] }}" alt="Noor Bagh palace gardens at dusk"></div>
                <div class="atelier-seal"><strong>{{ $heroTemplate?->name ?? 'Noor Bagh' }}</strong>@if($heroTemplate)<a href="{{ route('site.demo', ['slug'=>$heroTemplate->slug]) }}">Open demo</a>@endif</div>
            </div>
        </div>
    </section>
    @if($design['collection_show'])
    <section class="site-container site-section collection-section" id="showcase">
        <div class="collection-heading"><div><p class="eyebrow">{{ $design['collection_label'] }}</p><h2>{{ $design['collection_title'] }}</h2></div><div><p>{{ $design['collection_description'] }}</p><a class="site-text-link" href="{{ route('site.templates') }}">{{ $design['collection_button'] }}</a></div></div>
        @if($categories->isNotEmpty())<div class="collection-categories">@include('marketing.category-links')</div>@endif
        <h3 class="collection-label">Invitation website showcase</h3>
        @if($featured->isEmpty())
            <div class="collection-empty"><span aria-hidden="true">❧</span><div><h3>Your celebration deserves its own design.</h3><p>Our collection is taking shape. Tell us what you have in mind and let’s start with your story.</p></div><a class="site-button site-button-outline" href="#inquiry">Discuss your invitation ↗</a></div>
        @else
            <div class="site-cards">@foreach($featured as $template) @include('marketing.template-card', ['showcase' => true]) @endforeach</div>
        @endif
    </section>
    @endif
    @if($design['process_show'])
        <section class="site-container site-section" id="how-it-works">
            <h2>{{ $design['process_title'] }}</h2>
            <div class="process-steps">
                @for($step=1;$step<=3;$step++)
                    @if($step === 3)<article><h3>{{ $design['process_personalize_title'] }}</h3><p>{{ $design['process_personalize_copy'] }}</p></article>@endif
                    <article><h3>{{ $design['process_item'.$step] }}</h3><p>{{ $design['process_copy'.$step] }}</p></article>
                @endfor
            </div>
        </section>
    @endif
    @if($design['faq_show'])
        <section class="site-container faq-section">
            <h2>{{ $design['faq_title'] }}</h2>
            @for($item=1;$item<=4;$item++)
                @if($design['faq_question'.$item])
                    <details><summary>{{ $design['faq_question'.$item] }}</summary><p>{{ $design['faq_answer'.$item] }}</p></details>
                @endif
            @endfor
        </section>
    @endif
    @if($design['reviews_show'])@include('marketing.testimonials')@endif
    @if($design['cta_show'] && $design['cta_button'] && $design['cta_button_url'])
        <section class="site-container site-section" id="inquiry"><h2>{{ $design['cta_title'] }}</h2><a class="site-button" href="{{ $design['cta_button_url'] }}">{{ $design['cta_button'] }}</a>@include('marketing.inquiry-form')</section>
    @endif
@endsection
