@extends('marketing.layout')

@section('content')
    <section class="site-container site-section">
        @if($category)<a class="site-text-link site-back" href="{{ route('site.templates') }}">← All templates</a>@endif
        <div class="site-page-heading">
            <h1>{{ $title }}</h1>
            <p>{{ $category ? 'Explore designs in this category.' : 'Preview a design, then tell us how you’d like to make it yours.' }}</p>
        </div>
        @if($categories->isNotEmpty())
            @include('marketing.category-links')
        @endif
        @if($templates->isEmpty())
            <p class="site-empty">Browse again soon or <a href="{{ route('site.contact') }}">send an inquiry</a> about the invitation you have in mind.</p>
        @else
            <div class="site-cards site-catalog-grid">
                @foreach($templates as $template)
                    @include('marketing.template-card')
                @endforeach
            </div>
            @if($templates->hasPages())
                <nav class="site-pagination" aria-label="Template pages">
                    @if($templates->onFirstPage())
                        <span></span>
                    @else
                        <a class="site-text-link" href="{{ $templates->currentPage() === 2 ? $templates->path() : $templates->previousPageUrl() }}">← Previous</a>
                    @endif
                    <span>Page {{ $templates->currentPage() }} of {{ $templates->lastPage() }}</span>
                    @if($templates->hasMorePages())<a class="site-text-link" href="{{ $templates->nextPageUrl() }}">Next →</a>@endif
                </nav>
            @endif
        @endif
    </section>
@endsection
