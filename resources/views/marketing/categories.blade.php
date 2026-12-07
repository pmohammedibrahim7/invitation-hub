@extends('marketing.layout')

@section('content')
    <section class="site-container site-section">
        <div class="site-page-heading">
            <h1>Invitation categories</h1>
            <p>Browse templates by ceremony and style.</p>
        </div>
        @if($categories->isEmpty())
            <p class="site-empty">New categories will appear as templates are published. <a href="{{ route('site.contact') }}">Send an inquiry</a> about your ceremony.</p>
        @else
            <ul class="site-category-grid">
                @foreach($categories as $category)
                    <li><a href="{{ route('site.category', ['slug' => $category->slug]) }}">{{ $category->name }} <span aria-hidden="true">↗</span></a></li>
                @endforeach
            </ul>
        @endif
    </section>
@endsection
