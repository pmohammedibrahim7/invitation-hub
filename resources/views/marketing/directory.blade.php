@extends('marketing.layout')
@section('content')
<section class="site-container site-section"><h1>Sitemap</h1><p>Find your way around our invitation studio.</p>
@foreach($sitemapLinks as $group)<section><h2>{{ $group['title'] }}</h2><ul>@foreach($group['links'] as $link)<li><a href="{{ $link['url'] }}">{{ $link['name'] }}</a></li>@endforeach</ul></section>@endforeach
<p><a href="{{ route('site.sitemap') }}">XML sitemap</a></p></section>
@endsection
