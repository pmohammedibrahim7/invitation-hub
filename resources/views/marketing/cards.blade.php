@extends('marketing.layout')
@section('content')
<section class="site-container"><h1>{{ $title }}</h1><p>Invitation cards · PNG, JPG, PDF and animated GIF, personalised by our studio.</p><p><a href="{{ route('site.templates') }}">Invitation websites</a> · <a href="{{ route('site.cards') }}">Invitation cards</a></p>
@foreach(($cardDesigns ?? (isset($cardDesign) ? [$cardDesign] : [])) as $design)
<article><h2><a href="{{ route('site.card',['slug'=>$design['slug']]) }}">{{ $design['name'] }}</a></h2><p>{{ $design['category'] }} · {{ $design['price'] }}</p><p><a href="{{ route('site.contact',['card'=>$design['slug']]) }}">Request this card</a></p></article>
@endforeach
</section>
@endsection
