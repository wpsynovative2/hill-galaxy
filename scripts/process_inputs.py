"""Turn the client's source files into web-ready assets.

    python scripts/process_inputs.py [--input ../Inputes] [--skip-video | --only-video | --only-panorama]

Needs Pillow, PyMuPDF and ffmpeg on PATH. The orbit frames are handled
separately by scripts/process-renders.mjs.

Reads from the input folder:
    DETAILS/*.png                         logos, RERA QR code, elevation cut-out
    HILL GALAXY BROCHURE FINAL VERSIONn.pdf
    *-plan.png                            floor plans
    *.mp4                                 films
    Deep_landmark.jpg                     360° drone panorama (equirectangular)

Writes:
    public/brand/          logos as alpha masks, RERA QR code
    public/brochure/       the brochure PDF, for download
    public/film/           films re-encoded to 720p H.264 with fast start
    assets/brochure/       brochure pages as images
    assets/amenities/      amenity renders taken from the brochure
    assets/plans/          floor plans
    assets/plans/units/    each home cut out of the typical floor plan (content/unit-outlines.json)
    assets/film/           film poster frames
    public/panorama/day/   the panorama as Marzipano cube tiles
    assets/renders/        elevation cut-out
"""

from __future__ import annotations

import argparse
import json
import shutil
import subprocess
from pathlib import Path

import pymupdf
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parent.parent

BROCHURE_PDF = "HILL GALAXY BROCHURE FINAL VERSIONn.pdf"

LOGOS = {
    "Main projec logo.png": "hill-galaxy-logo.png",
    "project by.png": "rr-builders-logo.png",
    "stategic partner logo.png": "skyler-logo.png",
}

# Amenity renders embedded in the brochure, by PDF object number.
AMENITY_XREFS = {
    "amenities-floor": 83,
    "multipurpose-hall": 77,
    "indoor-games": 88,
    "play-area": 75,
    "jogging-track": 82,
    "gymnasium": 15,
}
# 1 BHK isometric on page 6, with its transparency mask.
ISOMETRIC_XREF, ISOMETRIC_MASK = 20, 19

PANORAMA = "Deep_landmark.jpg"
# Cube face sizes, in step with LEVELS in components/screens/views.tsx.
PANORAMA_LEVELS = (256, 512, 1024, 2048, 4096)

PLANS = {
    "first-second-floor-realistic-plan.png": "podium-parking",
    "third-floor-realistic-plan.png": "recreational-floor",
    "fourth-floor-realistic-plan.png": "fourth-floor",
    "fifth-tenth-fifteenth-twentieth-twentyfifth-floor-plan.png": "refuge-floors",
    "typical-residential-floors-realistic-plan.png": "typical-floors",
}

# (source, output name, poster time in seconds, output scale, max bitrate)
FILMS = [
    ("Hill Galaxy Phase 2 V03 4K No Cinematic-Whatsapp002..mp4", "walkthrough", 120, "-2:720", "1200k"),
    ("Hill Galaxy drone whatsapp share.mp4", "drone", 10, "-2:720", "1500k"),
    ("Skyler Hill Galaxy_Hook 3_Attached_V02.mp4", "short-film", 50, "720:-2", "2000k"),
]


def out(*parts: str) -> Path:
    path = ROOT.joinpath(*parts)
    path.parent.mkdir(parents=True, exist_ok=True)
    return path


def save_webp(image: Image.Image, path: Path, quality: int = 84, max_width: int | None = None) -> None:
    if max_width and image.width > max_width:
        image = image.resize((max_width, round(image.height * max_width / image.width)), Image.LANCZOS)
    image.save(path, "WEBP", quality=quality, method=6)
    print(f"  {path.relative_to(ROOT)}  {image.width}x{image.height}")


def trim_alpha(image: Image.Image) -> Image.Image:
    bbox = image.getchannel("A").getbbox()
    return image.crop(bbox) if bbox else image


def brand(src: Path) -> None:
    print("Brand")
    for name, target in LOGOS.items():
        logo = trim_alpha(Image.open(src / "DETAILS" / name).convert("RGBA"))
        # Only the alpha channel matters: the site paints logos with CSS masks.
        mask = Image.new("RGBA", logo.size, (0, 0, 0, 0))
        mask.putalpha(logo.getchannel("A"))
        path = out("public", "brand", target)
        mask.save(path, optimize=True)
        print(f"  {path.relative_to(ROOT)}  {logo.width}x{logo.height}")

    qr = Image.open(src / "DETAILS" / "rera bar code.png").convert("RGBA")
    white = Image.new("RGBA", qr.size, (255, 255, 255, 255))
    white.alpha_composite(qr)
    path = out("public", "brand", "maharera-qr.png")
    white.convert("RGB").save(path, optimize=True)
    print(f"  {path.relative_to(ROOT)}")

    elevation = trim_alpha(Image.open(src / "DETAILS" / "elevation.png").convert("RGBA"))
    elevation.thumbnail((1400, 2200), Image.LANCZOS)
    save_webp(elevation, out("assets", "renders", "elevation-cutout.webp"), quality=88)


def pdf_image(doc: pymupdf.Document, xref: int, mask_xref: int | None = None) -> Image.Image:
    pix = pymupdf.Pixmap(doc, xref)
    if pix.alpha:
        pix = pymupdf.Pixmap(pix, 0)  # drop alpha; masks are applied below
    if pix.colorspace.n != 3:
        pix = pymupdf.Pixmap(pymupdf.csRGB, pix)
    image = Image.frombytes("RGB", (pix.width, pix.height), pix.samples)
    if mask_xref is not None:
        mask = pymupdf.Pixmap(doc, mask_xref)
        alpha = Image.frombytes("L", (mask.width, mask.height), mask.samples).resize(image.size)
        image = image.convert("RGBA")
        image.putalpha(alpha)
    return image


def brochure(src: Path) -> None:
    print("Brochure")
    pdf = src / BROCHURE_PDF
    target = out("public", "brochure", "hill-galaxy-phase-2-e-brochure.pdf")
    shutil.copyfile(pdf, target)
    print(f"  {target.relative_to(ROOT)}  {target.stat().st_size / 1024 / 1024:.1f} MB")

    doc = pymupdf.open(pdf)
    for i, page in enumerate(doc, start=1):
        zoom = 2000 / page.rect.width
        pix = page.get_pixmap(matrix=pymupdf.Matrix(zoom, zoom))
        image = Image.frombytes("RGB", (pix.width, pix.height), pix.samples)
        save_webp(image, out("assets", "brochure", f"page-{i}.webp"), quality=82)

    print("Amenities")
    for name, xref in AMENITY_XREFS.items():
        save_webp(pdf_image(doc, xref), out("assets", "amenities", f"{name}.webp"), max_width=2000)

    print("Plans")
    isometric = pdf_image(doc, ISOMETRIC_XREF, ISOMETRIC_MASK)
    save_webp(trim_alpha(isometric), out("assets", "plans", "one-bhk-isometric.webp"), quality=88)


def plans(src: Path) -> None:
    for name, target in PLANS.items():
        save_webp(Image.open(src / name).convert("RGB"), out("assets", "plans", f"{target}.webp"), quality=88)
    unit_plans(Image.open(src / "typical-residential-floors-realistic-plan.png").convert("RGB"))


def unit_plans(plan: Image.Image) -> None:
    """Cut each home out of the typical plan along its outline, enlarged for the unit view."""
    data = json.loads((ROOT / "content" / "unit-outlines.json").read_text(encoding="utf-8"))
    if plan.size != tuple(data["plan"]):
        raise ValueError(f"The typical plan is {plan.size}; content/unit-outlines.json was traced at {data['plan']}")
    scale, soften = 3, 4
    for home, shape in data["homes"].items():
        points = [tuple(p) for p in shape["outline"]]
        xs, ys = zip(*points)
        box = (min(xs), min(ys), max(xs) + 1, max(ys) + 1)
        size = ((box[2] - box[0]) * scale, (box[3] - box[1]) * scale)
        image = plan.crop(box).resize(size, Image.LANCZOS).filter(ImageFilter.UnsharpMask(radius=2.4, percent=90, threshold=2))
        # The cut-out is drawn oversize and scaled down, for smooth edges.
        mask = Image.new("L", (size[0] * soften, size[1] * soften), 0)
        k = scale * soften
        ImageDraw.Draw(mask).polygon([((x - box[0]) * k, (y - box[1]) * k) for x, y in points], fill=255)
        image.putalpha(mask.resize(size, Image.LANCZOS))
        save_webp(image, out("assets", "plans", "units", f"unit-{home}.webp"), quality=86)


def films(src: Path) -> None:
    print("Films")
    for name, target, poster_at, scale, maxrate in FILMS:
        video = out("public", "film", f"{target}.mp4")
        subprocess.run(
            [
                "ffmpeg", "-v", "error", "-y", "-i", str(src / name),
                "-vf", f"scale={scale}",
                "-c:v", "libx264", "-preset", "medium", "-crf", "24",
                "-maxrate", maxrate, "-bufsize", str(int(maxrate[:-1]) * 2) + "k",
                "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "96k",
                "-movflags", "+faststart", str(video),
            ],
            check=True,
        )
        print(f"  {video.relative_to(ROOT)}  {video.stat().st_size / 1024 / 1024:.1f} MB")

        frame = out("assets", "film", f"{target}.png")
        subprocess.run(
            ["ffmpeg", "-v", "error", "-y", "-ss", str(poster_at), "-i", str(src / name),
             "-frames:v", "1", str(frame)],
            check=True,
        )
        save_webp(Image.open(frame).convert("RGB"), out("assets", "film", f"{target}.webp"), max_width=1600)
        frame.unlink()


def panorama(src: Path) -> None:
    """Cut the 360° photo into cube-map tiles (levels as in components/screens/views.tsx)."""
    print("Panorama")
    photo, target = src / PANORAMA, ROOT / "public" / "panorama" / "day"
    if target.exists():
        shutil.rmtree(target)

    def look(path: Path, yaw: float, pitch: float, h_fov: float, v_fov: float, w: int, h: int) -> Image.Image:
        subprocess.run(
            ["ffmpeg", "-v", "error", "-y", "-i", str(photo), "-vf",
             f"v360=input=e:output=flat:h_fov={h_fov}:v_fov={v_fov}:yaw={yaw}:pitch={pitch}:w={w}:h={h}:interp=lanczos",
             "-frames:v", "1", str(path)],
            check=True,
        )
        image = Image.open(path).convert("RGB")
        path.unlink()
        return image

    scratch = out("public", "panorama", "face.png")
    faces = {}
    for name, (yaw, pitch) in {"b": (180, 0), "d": (0, -90), "f": (0, 0), "l": (-90, 0), "r": (90, 0), "u": (0, 90)}.items():
        faces[name] = look(scratch, yaw, pitch, 90, 90, PANORAMA_LEVELS[-1], PANORAMA_LEVELS[-1])
        for z, size in enumerate(PANORAMA_LEVELS):
            face = faces[name].resize((size, size), Image.LANCZOS)
            tile = min(512, size)
            for y in range(size // tile):
                for x in range(size // tile):
                    crop = face.crop((x * tile, y * tile, (x + 1) * tile, (y + 1) * tile))
                    crop.save(out("public", "panorama", "day", str(z), name, str(y), f"{x}.jpg"), quality=82, optimize=True, progressive=True)

    preview = Image.new("RGB", (256, 256 * 6))
    for i, name in enumerate("bdflru"):
        preview.paste(faces[name].resize((256, 256), Image.LANCZOS), (0, 256 * i))
    preview.save(out("public", "panorama", "day", "preview.jpg"), quality=75)
    # What the page shows without WebGL: its opening view.
    save_webp(look(scratch, -16, -8, 110, 78, 1920, 1080), out("public", "panorama", "day", "still.webp"), quality=80)


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--input", default=str(ROOT.parent / "Inputes"))
    group = parser.add_mutually_exclusive_group()
    group.add_argument("--skip-video", action="store_true")
    group.add_argument("--only-video", action="store_true")
    group.add_argument("--only-panorama", action="store_true")
    args = parser.parse_args()
    src = Path(args.input).resolve()

    if args.only_panorama:
        panorama(src)
        return
    if not args.only_video:
        panorama(src)
        brand(src)
        brochure(src)
        plans(src)
    if not args.skip_video:
        films(src)


if __name__ == "__main__":
    main()
