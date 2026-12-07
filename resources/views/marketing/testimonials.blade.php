@if($testimonials->isNotEmpty())
<section class="site-container site-section" aria-labelledby="customer-stories"><h2 id="customer-stories">Words from our couples</h2>
@foreach($testimonials as $review)<article><p aria-label="{{ $review->stars }} out of 5 stars">{{ str_repeat('★',$review->stars) }}{{ str_repeat('☆',5-$review->stars) }}</p><blockquote>{{ $review->quote }}</blockquote><p><strong>{{ $review->name }}</strong>@if($review->subtitle) · {{ $review->subtitle }}@endif</p></article>@endforeach</section>
@endif
