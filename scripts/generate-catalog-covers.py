"""Build public catalog covers from the artwork belonging to each registered renderer."""
import json
from pathlib import Path
from xml.etree import ElementTree

from PIL import Image, ImageDraw, ImageFilter, ImageOps

ROOT = Path(__file__).resolve().parents[1]
ART = ROOT / "public/images/templates"
OUT = ROOT / "public/images/catalog-covers"
REGISTRY = ROOT / "resources/js/invitations/templates/registry.json"
SIZE = (800, 600)


def raster_cover(source, target):
    with Image.open(source) as file:
        art = ImageOps.exif_transpose(file).convert("RGB")
    # Desktop preview captures include the browser scrollbar and template toolbar.
    if art.width / art.height > 1.6:
        art = art.crop((0, round(art.height * .085), round(art.width * .985), art.height))
    backdrop = ImageOps.fit(art, SIZE).filter(ImageFilter.GaussianBlur(34))
    backdrop = Image.blend(backdrop, Image.new("RGB", SIZE, "#dfd6c8"), .63).convert("RGBA")
    portrait = art.height > art.width
    art.thumbnail((490, 488) if portrait else (664, 460), Image.Resampling.LANCZOS)
    card = ImageOps.expand(art, 9, "#fffaf1").convert("RGBA")
    outline = ImageDraw.Draw(card)
    outline.rectangle((2, 2, card.width-3, card.height-3), outline="#c9b699")
    backing = Image.new("RGBA", card.size, "#ebdec7")
    backing = backing.rotate(5, Image.Resampling.BICUBIC, expand=True)
    front = card.rotate(-3, Image.Resampling.BICUBIC, expand=True)
    for paper, offset in [(backing, (-10, 4)), (front, (5, -3))]:
        x = (SIZE[0] - paper.width) // 2 + offset[0]
        y = (SIZE[1] - paper.height) // 2 + offset[1]
        mask = Image.new("L", SIZE)
        mask.paste(paper.getchannel("A"), (x + 4, y + 9))
        shade = Image.new("RGBA", SIZE, "#332c24")
        shade.putalpha(mask.filter(ImageFilter.GaussianBlur(9)).point(lambda a: a // 4))
        backdrop.alpha_composite(shade)
        backdrop.alpha_composite(paper, (x, y))
    backdrop.convert("RGB").save(target, "WEBP", quality=86, method=5)


def vector_cover(source, target, accent):
    # Keep illustrations vector-sharp and retain their original internal ornaments.
    original = ElementTree.parse(source).getroot()
    bounds = original.get("viewBox").split()
    ratio = float(bounds[2]) / float(bounds[3])
    height = min(488, 654 / ratio)
    width = height * ratio
    x, y = (800-width)/2, (600-height)/2
    original.attrib.update(x=str(x), y=str(y), width=str(width), height=str(height))
    ElementTree.register_namespace("", "http://www.w3.org/2000/svg")
    markup = ElementTree.tostring(original, encoding="unicode")
    target.write_text(f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600">
<rect width="800" height="600" fill="#e6dccd"/><rect width="800" height="600" fill="{accent}" opacity=".18"/>
<rect x="{x-16}" y="{y-5}" width="{width+18}" height="{height+18}" fill="#dbccb2" stroke="#bfaf93" transform="rotate(-5 400 300)"/>
<g transform="rotate(3 400 300)"><rect x="{x-5}" y="{y+1}" width="{width+18}" height="{height+18}" fill="#504332" opacity=".16"/>
<rect x="{x-9}" y="{y-9}" width="{width+18}" height="{height+18}" fill="#fffaf1" stroke="#c9b699"/>{markup}</g></svg>''', encoding="utf8")


def main():
    OUT.mkdir(exist_ok=True)
    registry = json.loads(REGISTRY.read_text(encoding="utf8"))
    for key, spec in registry.items():
        source = next(path for ext in ("webp", "jpg", "png", "svg") if (path := ART / f"{key}.{ext}").exists())
        if source.suffix == ".svg":
            accent = spec.get("defaults", {}).get("theme", {}).get("accent", "#bba985")
            vector_cover(source, OUT / f"{key}.svg", accent)
        else:
            raster_cover(source, OUT / f"{key}.webp")
    print(f"Created covers for {len(registry)} renderers.")


if __name__ == "__main__":
    main()
