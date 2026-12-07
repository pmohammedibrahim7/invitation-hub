<ul class="site-category-links" aria-label="Invitation categories">
    @foreach($categories as $item)
        <li><a href="{{ route('site.category', ['slug' => $item->slug]) }}" @if(($category->id ?? null) === $item->id) aria-current="page" @endif>{{ $item->name }}</a></li>
    @endforeach
</ul>
