@extends('marketing.layout')

@section('content')
    <article class="site-container site-section site-prose">
        <h1>{{ $title }}</h1>
        @include('marketing.info-copy')
    </article>
@endsection
