from PIL import Image, ImageDraw, ImageFont
import os

RES = r"C:\Users\Lenovo\Desktop\AI桌面\gaocheng\android\app\src\main\res"
FONT = r"C:\Windows\Fonts\msyhbd.ttc"
RED1 = (255, 59, 87)
RED2 = (214, 22, 58)

DENSITIES = {
    "mdpi": (48, 108),
    "hdpi": (72, 162),
    "xhdpi": (96, 216),
    "xxhdpi": (144, 324),
    "xxxhdpi": (192, 432),
}


def gradient_square(size):
    img = Image.new("RGB", (size, size))
    px = img.load()
    for y in range(size):
        for x in range(size):
            t = (x + y) / (2 * (size - 1))
            px[x, y] = (
                int(RED1[0] + (RED2[0] - RED1[0]) * t),
                int(RED1[1] + (RED2[1] - RED1[1]) * t),
                int(RED1[2] + (RED2[2] - RED1[2]) * t),
            )
    return img


def glyph_layer(size, ratio=0.58, color=(255, 255, 255, 255)):
    layer = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    draw = ImageDraw.Draw(layer)
    target = size * ratio
    font = ImageFont.truetype(FONT, int(target))
    bbox = draw.textbbox((0, 0), "稿", font=font)
    w, h = bbox[2] - bbox[0], bbox[3] - bbox[1]
    draw.text(
        ((size - w) / 2 - bbox[0], (size - h) / 2 - bbox[1]),
        "稿",
        font=font,
        fill=color,
    )
    return layer


def rounded(img, radius_ratio=0.23):
    size = img.size[0]
    mask = Image.new("L", (size, size), 0)
    ImageDraw.Draw(mask).rounded_rectangle(
        [0, 0, size - 1, size - 1], radius=int(size * radius_ratio), fill=255
    )
    out = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    out.paste(img, (0, 0), mask)
    return out


def circular(img):
    size = img.size[0]
    mask = Image.new("L", (size, size), 0)
    ImageDraw.Draw(mask).ellipse([0, 0, size - 1, size - 1], fill=255)
    out = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    out.paste(img, (0, 0), mask)
    return out


for density, (launcher, fg) in DENSITIES.items():
    folder = os.path.join(RES, f"mipmap-{density}")
    os.makedirs(folder, exist_ok=True)

    base = gradient_square(launcher)
    glyph = glyph_layer(launcher, 0.60)
    full = base.convert("RGBA")
    full.alpha_composite(glyph)
    rounded(full).save(os.path.join(folder, "ic_launcher.png"))
    circular(full).save(os.path.join(folder, "ic_launcher_round.png"))

    fg_img = glyph_layer(fg, 0.42)
    fg_img.save(os.path.join(folder, "ic_launcher_foreground.png"))

# preview
prev = Image.open(os.path.join(RES, "mipmap-xxxhdpi", "ic_launcher.png"))
prev.resize((384, 384), Image.LANCZOS).save(
    r"C:\Users\Lenovo\Desktop\AI桌面\gaocheng\shots\icon-preview.png"
)
print("icons generated")
