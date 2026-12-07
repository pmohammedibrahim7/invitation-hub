@php($main = $asset->variants['main'])
@php($thumb = $asset->variants['thumb'])
<img loading="lazy" decoding="async" alt="{{ $alt }}" width="{{ $main['width'] }}" height="{{ $main['height'] }}"
    src="{{ $mediaUrl($slot, $asset, 'main') }}"
    @if($thumb['width'] < $main['width'])
        srcset="{{ $mediaUrl($slot, $asset, 'thumb') }} {{ $thumb['width'] }}w, {{ $mediaUrl($slot, $asset, 'main') }} {{ $main['width'] }}w"
        sizes="(max-width: 420px) calc(100vw - 4rem), 18rem"
    @endif
>
