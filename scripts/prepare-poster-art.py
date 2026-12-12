"""Create sharper 2× WebP variants from the original artwork (requires Pillow)."""

from pathlib import Path

from PIL import Image, ImageFilter

PUBLIC = Path(__file__).resolve().parents[1] / "public"
ASSETS = {
    "ball.webp": "ball-2x.webp",
    "goat.webp": "goat-2x.webp",
    "main.webp": "portrait-2x.webp",
    "main-left.webp": "celebration-2x.webp",
}


def prepare(source, target):
    with Image.open(source) as image:
        # Pillow resamples RGBA in premultiplied-alpha space, preserving the cutout.
        artwork = image.convert("RGBA").resize(
            (image.width * 2, image.height * 2), Image.Resampling.LANCZOS
        )

    alpha = artwork.getchannel("A")
    colors = artwork.convert("RGB")
    sharpened = colors.filter(ImageFilter.UnsharpMask(radius=1.35, percent=42, threshold=4))
    # Keep sharpening away from the translucent silhouette and intentional fades.
    interior = alpha.point(lambda value: max(0, min(255, (value - 200) * 6)))
    output = Image.composite(sharpened, colors, interior)
    output.putalpha(alpha)
    output.save(target, "WEBP", quality=94, alpha_quality=100, method=4)
    print(f"{target.relative_to(PUBLIC)}: {output.width}×{output.height}, {target.stat().st_size:,} B")


if __name__ == "__main__":
    for input_name, output_name in ASSETS.items():
        prepare(PUBLIC / input_name, PUBLIC / "poster" / output_name)
