import math
import random
from pathlib import Path

import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageFont

# Canvas settings
W, H = 2160, 2700
FPS = 6
SECONDS = 6
FRAMES = FPS * SECONDS
DPI = (300, 300)

# Colors
BLUSH = (246, 193, 207)
DUSTY = (217, 140, 163)
LAVENDER = (230, 215, 245)
CREAM = (255, 246, 236)
SAGE = (207, 227, 216)
ROSE_GOLD_LIGHT = (243, 198, 185)
ROSE_GOLD_MID = (211, 152, 140)
ROSE_GOLD_DARK = (171, 115, 105)
TEXT_DARK = (68, 50, 58)

random.seed(42)
np.random.seed(42)

OUT_DIR = Path('/Users/raam/Documents/New project')
OUT_WEBP = OUT_DIR / 'dhriti-first-birthday-invitation-animated.webp'
OUT_PREVIEW = OUT_DIR / 'dhriti-first-birthday-invitation-preview.png'

# Font setup
name_font_path = '/System/Library/Fonts/Supplemental/Didot.ttc'
sub_font_path = '/System/Library/Fonts/Supplemental/Georgia.ttf'
sub_font_bold_path = '/System/Library/Fonts/Supplemental/Georgia Bold.ttf'

name_font = ImageFont.truetype(name_font_path, 190)
sub1_font = ImageFont.truetype(sub_font_path, 68)
sub2_font = ImageFont.truetype(sub_font_bold_path, 82)
sub3_font = ImageFont.truetype(sub_font_path, 72)
sub4_font = ImageFont.truetype(sub_font_path, 62)
sub5_font = ImageFont.truetype(sub_font_path, 58)
sub6_font = ImageFont.truetype(sub_font_bold_path, 60)


def lerp(c1, c2, t):
    return tuple(int(c1[i] + (c2[i] - c1[i]) * t) for i in range(3))


def make_base_background():
    bg = Image.new('RGB', (W, H), CREAM)
    d = ImageDraw.Draw(bg)

    # Vertical gradient wash
    for y in range(H):
        t = y / (H - 1)
        c = lerp(CREAM, BLUSH, min(1.0, t * 0.85))
        d.line([(0, y), (W, y)], fill=c)

    # Watercolor floral clouds
    watercolor = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    wd = ImageDraw.Draw(watercolor)
    floral_colors = [BLUSH, DUSTY, LAVENDER, SAGE, CREAM]
    for _ in range(120):
        cx = random.randint(-300, W + 300)
        cy = random.randint(-200, H + 300)
        rx = random.randint(120, 460)
        ry = random.randint(90, 360)
        col = random.choice(floral_colors)
        alpha = random.randint(18, 42)
        wd.ellipse((cx - rx, cy - ry, cx + rx, cy + ry), fill=(*col, alpha))
    watercolor = watercolor.filter(ImageFilter.GaussianBlur(36))
    bg = Image.alpha_composite(bg.convert('RGBA'), watercolor).convert('RGB')

    # Blurred foliage side depth
    foliage = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    fd = ImageDraw.Draw(foliage)
    for _ in range(55):
        side = random.choice([0, 1])
        cx = random.randint(-200, 350) if side == 0 else random.randint(W - 350, W + 200)
        cy = random.randint(150, H - 80)
        r = random.randint(70, 210)
        shade = (SAGE[0] - 18, SAGE[1] - 12, SAGE[2] - 16)
        fd.ellipse((cx - r, cy - r, cx + r, cy + r), fill=(*shade, random.randint(22, 54)))
    foliage = foliage.filter(ImageFilter.GaussianBlur(18))
    bg = Image.alpha_composite(bg.convert('RGBA'), foliage).convert('RGB')

    # Tiny pastel mushrooms (soft, non-cartoon)
    mush = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    md = ImageDraw.Draw(mush)
    mushroom_spots = [(260, 2160), (1860, 2200), (340, 2440), (1780, 2445)]
    for x, y in mushroom_spots:
        stem_h = random.randint(90, 140)
        stem_w = random.randint(22, 32)
        md.rounded_rectangle((x - stem_w // 2, y - stem_h, x + stem_w // 2, y), radius=10, fill=(248, 238, 228, 180))
        cap_w = random.randint(120, 170)
        cap_h = random.randint(68, 95)
        cap_color = random.choice([(231, 188, 205, 185), (222, 171, 193, 175), (224, 204, 238, 180)])
        md.pieslice((x - cap_w // 2, y - stem_h - cap_h // 2, x + cap_w // 2, y - stem_h + cap_h // 2), 180, 360, fill=cap_color)
    mush = mush.filter(ImageFilter.GaussianBlur(3.2))
    bg = Image.alpha_composite(bg.convert('RGBA'), mush).convert('RGB')

    # Bokeh highlights
    bokeh = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    bd = ImageDraw.Draw(bokeh)
    for _ in range(70):
        x = random.randint(80, W - 80)
        y = random.randint(120, H - 80)
        r = random.randint(16, 65)
        c = random.choice([(255, 246, 236, 130), (255, 230, 242, 95), (237, 229, 248, 105)])
        bd.ellipse((x - r, y - r, x + r, y + r), fill=c)
    bokeh = bokeh.filter(ImageFilter.GaussianBlur(8))
    bg = Image.alpha_composite(bg.convert('RGBA'), bokeh).convert('RGB')

    # Top-left cinematic glow
    glow = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    gd = ImageDraw.Draw(glow)
    for r in range(1400, 120, -35):
        a = int(max(0, 80 * (1 - r / 1400)))
        gd.ellipse((-540 - r, -600 - r, -540 + r, -600 + r), fill=(255, 240, 220, a))
    bg = Image.alpha_composite(bg.convert('RGBA'), glow).convert('RGB')

    # Gentle vignette
    vignette = Image.new('L', (W, H), 0)
    vd = ImageDraw.Draw(vignette)
    vd.ellipse((-320, -300, W + 320, H + 300), fill=185)
    vignette = ImageChops.invert(vignette).filter(ImageFilter.GaussianBlur(150))
    dark = Image.new('RGB', (W, H), (80, 55, 62))
    bg = Image.composite(dark, bg, vignette.point(lambda p: int(p * 0.23)))

    # Slight defocus for premium depth
    bg = bg.filter(ImageFilter.GaussianBlur(1.3))
    return bg


BASE_BG = make_base_background().convert('RGBA')

# Motion element specs
particle_specs = []
for _ in range(85):
    particle_specs.append(
        {
            'x': random.uniform(120, W - 120),
            'phase': random.random(),
            'speed': random.uniform(0.06, 0.13),
            'size': random.uniform(1.4, 4.8),
            'alpha': random.randint(70, 170),
            'drift': random.uniform(24, 85),
        }
    )

petal_specs = []
for _ in range(18):
    petal_specs.append(
        {
            'x': random.uniform(180, W - 180),
            'phase': random.random(),
            'speed': random.uniform(0.11, 0.19),
            'wobble': random.uniform(18, 48),
            'size': random.uniform(26, 44),
            'rot': random.uniform(0, 2 * math.pi),
            'tone': random.choice([(245, 199, 214, 165), (232, 184, 201, 160), (227, 213, 244, 150)]),
        }
    )


def draw_butterfly(layer, cx, cy, scale, wing_phase, body_angle=0.0):
    # Soft realistic butterfly silhouette (wings in separate alpha layer)
    bw = int(120 * scale)
    bh = int(96 * scale)

    wing = Image.new('RGBA', (bw * 3, bh * 3), (0, 0, 0, 0))
    wd = ImageDraw.Draw(wing)

    # Left wings
    wd.ellipse((bw * 0.4, bh * 0.7, bw * 1.5, bh * 1.9), fill=(232, 193, 225, 145))
    wd.ellipse((bw * 0.65, bh * 1.45, bw * 1.35, bh * 2.3), fill=(209, 179, 231, 128))
    # Right wings
    wd.ellipse((bw * 1.5, bh * 0.7, bw * 2.6, bh * 1.9), fill=(232, 193, 225, 145))
    wd.ellipse((bw * 1.65, bh * 1.45, bw * 2.35, bh * 2.3), fill=(209, 179, 231, 128))

    wing = wing.filter(ImageFilter.GaussianBlur(0.6))

    # wing flap via slight vertical squeeze/expand and rotation
    flap = 1.0 + 0.07 * math.sin(2 * math.pi * wing_phase)
    wing = wing.resize((wing.width, max(2, int(wing.height * flap))), resample=Image.Resampling.BICUBIC)
    wing = wing.rotate(8 * math.sin(2 * math.pi * wing_phase + 0.6), resample=Image.Resampling.BICUBIC, expand=True)

    # Body
    body = Image.new('RGBA', (bw * 3, bh * 3), (0, 0, 0, 0))
    bd = ImageDraw.Draw(body)
    bd.ellipse((bw * 1.44, bh * 1.0, bw * 1.58, bh * 2.1), fill=(130, 106, 120, 170))
    bd.line((bw * 1.5, bh * 1.0, bw * 1.35, bh * 0.7), fill=(130, 106, 120, 150), width=max(1, int(2 * scale)))
    bd.line((bw * 1.5, bh * 1.0, bw * 1.65, bh * 0.7), fill=(130, 106, 120, 150), width=max(1, int(2 * scale)))

    # Composite body onto same-size canvas as wing after transforms
    sprite = Image.new('RGBA', wing.size, (0, 0, 0, 0))
    sprite.alpha_composite(wing, (0, 0))
    bx = (wing.width - body.width) // 2
    by = (wing.height - body.height) // 2
    sprite.alpha_composite(body, (bx, by))
    sprite = sprite.rotate(math.degrees(body_angle), resample=Image.Resampling.BICUBIC, expand=True)

    px = int(cx - sprite.width / 2)
    py = int(cy - sprite.height / 2)
    layer.alpha_composite(sprite, (px, py))


def draw_rose_gold_circle(draw, cx, cy, r):
    # Empty clean photo area
    draw.ellipse((cx - r, cy - r, cx + r, cy + r), fill=(255, 248, 242, 70))

    # Thin metallic rose-gold border (3px total)
    draw.ellipse((cx - r, cy - r, cx + r, cy + r), outline=ROSE_GOLD_DARK, width=1)
    draw.ellipse((cx - r + 1, cy - r + 1, cx + r - 1, cy + r - 1), outline=ROSE_GOLD_MID, width=1)
    draw.ellipse((cx - r + 2, cy - r + 2, cx + r - 2, cy + r - 2), outline=ROSE_GOLD_LIGHT, width=1)


def draw_text_with_shadow(draw, pos, text, font, fill, anchor='mm', shadow=(0, 0, 0, 120), shadow_off=(3, 3)):
    x, y = pos
    draw.text((x + shadow_off[0], y + shadow_off[1]), text, font=font, fill=shadow, anchor=anchor)
    draw.text((x, y), text, font=font, fill=fill, anchor=anchor)


def gold_name_layer(text, y, shimmer_t):
    # Build mask
    m = Image.new('L', (W, H), 0)
    md = ImageDraw.Draw(m)
    md.text((W // 2, y), text, font=name_font, fill=255, anchor='mm')

    # Gold foil texture
    arr = np.zeros((H, W, 3), dtype=np.uint8)
    yy = np.linspace(0, 1, H).reshape(-1, 1)
    xx = np.linspace(0, 1, W).reshape(1, -1)

    base_r = 200 + 35 * np.sin(2 * np.pi * (yy * 1.4 + 0.15)) + 24 * np.sin(2 * np.pi * (xx * 1.2 + shimmer_t))
    base_g = 164 + 24 * np.sin(2 * np.pi * (yy * 1.1 + 0.35)) + 16 * np.cos(2 * np.pi * (xx * 1.0 + shimmer_t * 0.8))
    base_b = 112 + 14 * np.sin(2 * np.pi * (yy * 0.7 + xx * 0.6))
    noise = (np.random.rand(H, W) - 0.5) * 20

    arr[:, :, 0] = np.clip(base_r + noise, 145, 255)
    arr[:, :, 1] = np.clip(base_g + noise * 0.6, 115, 230)
    arr[:, :, 2] = np.clip(base_b + noise * 0.4, 82, 185)

    gold = Image.fromarray(arr, 'RGB').convert('RGBA')

    # Emboss effect via highlight + shadow offsets
    emboss = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    ed = ImageDraw.Draw(emboss)
    ed.text((W // 2 - 2, y - 2), text, font=name_font, fill=(255, 240, 198, 150), anchor='mm')
    ed.text((W // 2 + 2, y + 2), text, font=name_font, fill=(104, 74, 48, 125), anchor='mm')

    out = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    out.alpha_composite(gold)
    out.putalpha(m)
    out = Image.alpha_composite(out, emboss)

    # Name shadow for compression resilience
    shadow = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    sd = ImageDraw.Draw(shadow)
    sd.text((W // 2 + 2, y + 4), text, font=name_font, fill=(0, 0, 0, 90), anchor='mm')
    out = Image.alpha_composite(shadow, out)

    return out


frames = []
for i in range(FRAMES):
    t = i / FRAMES  # 0..1 seamless

    frame = BASE_BG.copy()
    overlay = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    od = ImageDraw.Draw(overlay)

    # Photo circle in top 45%
    cx, cy, r = W // 2, int(H * 0.30), 470
    draw_rose_gold_circle(od, cx, cy, r)

    # Fairy dust particles drifting upward
    for p in particle_specs:
        prog = (p['phase'] + p['speed'] * t * 6) % 1.0
        y = H * (1.02 - prog * 1.12)
        x = p['x'] + math.sin(2 * math.pi * (prog + p['phase'])) * p['drift']
        alpha = int(p['alpha'] * (0.45 + 0.55 * math.sin(math.pi * prog)))
        s = p['size']
        od.ellipse((x - s, y - s, x + s, y + s), fill=(255, 245, 228, max(20, alpha)))

    # Occasional gentle falling petals
    for p in petal_specs:
        prog = (p['phase'] + p['speed'] * t * 6) % 1.0
        y = -120 + prog * (H + 220)
        x = p['x'] + math.sin(2 * math.pi * (prog + p['phase'] * 0.7)) * p['wobble']
        size = p['size'] * (0.92 + 0.14 * math.sin(2 * math.pi * prog))

        pet = Image.new('RGBA', (120, 120), (0, 0, 0, 0))
        pd = ImageDraw.Draw(pet)
        pd.ellipse((44 - size / 2, 58 - size / 2, 44 + size / 2, 58 + size / 2), fill=p['tone'])
        pd.ellipse((62 - size / 2, 58 - size / 2, 62 + size / 2, 58 + size / 2), fill=(p['tone'][0], p['tone'][1], p['tone'][2], int(p['tone'][3] * 0.78)))
        angle = math.degrees(p['rot'] + 2 * math.pi * prog)
        pet = pet.rotate(angle, resample=Image.Resampling.BICUBIC, expand=True)
        overlay.alpha_composite(pet, (int(x - pet.width / 2), int(y - pet.height / 2)))

    # Butterflies near circular frame
    b1x = cx - r + 130 + 40 * math.sin(2 * math.pi * t)
    b1y = cy - 140 + 24 * math.sin(2 * math.pi * t + 1.3)
    b2x = cx + r - 120 + 34 * math.sin(2 * math.pi * t + 2.5)
    b2y = cy - 10 + 22 * math.sin(2 * math.pi * t + 0.8)

    draw_butterfly(overlay, b1x, b1y, 1.0, wing_phase=t * 2, body_angle=0.08)
    draw_butterfly(overlay, b2x, b2y, 0.92, wing_phase=t * 2 + 0.35, body_angle=-0.10)

    # Shimmer glow behind name
    shimmer = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    sd = ImageDraw.Draw(shimmer)
    glow_alpha = int(74 + 26 * (0.5 + 0.5 * math.sin(2 * math.pi * t)))
    sd.ellipse((W // 2 - 620, 1540 - 220, W // 2 + 620, 1540 + 220), fill=(255, 236, 212, glow_alpha))
    shimmer = shimmer.filter(ImageFilter.GaussianBlur(42))
    overlay = Image.alpha_composite(overlay, shimmer)

    frame = Image.alpha_composite(frame, overlay)

    # Typography
    text_layer = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    td = ImageDraw.Draw(text_layer)

    draw_text_with_shadow(td, (W // 2, 1220), 'Our little princess is turning ONE', sub1_font, fill=TEXT_DARK, shadow_off=(2, 2))
    draw_text_with_shadow(td, (W // 2, 1340), 'THE ONE & ONLY', sub2_font, fill=(99, 68, 80), shadow_off=(2, 2))

    # Name with foil + emboss
    name_layer = gold_name_layer('Dhriti V', 1540, shimmer_t=t)
    text_layer = Image.alpha_composite(text_layer, name_layer)

    draw_text_with_shadow(td, (W // 2, 1735), 'is celebrating her 1st birthday', sub3_font, fill=TEXT_DARK, shadow_off=(2, 2))
    draw_text_with_shadow(td, (W // 2, 1870), 'Tuesday • 3rd March 2026', sub4_font, fill=(79, 57, 64), shadow_off=(2, 2))
    draw_text_with_shadow(td, (W // 2, 1980), 'at 6:30 in the evening', sub4_font, fill=(79, 57, 64), shadow_off=(2, 2))
    draw_text_with_shadow(td, (W // 2, 2090), 'Chennai, India', sub4_font, fill=(79, 57, 64), shadow_off=(2, 2))

    draw_text_with_shadow(td, (W // 2, 2240), 'With love from', sub5_font, fill=(92, 66, 73), shadow_off=(2, 2))
    draw_text_with_shadow(td, (W // 2, 2350), 'Vinoth, Divya & Brother Srijih', sub6_font, fill=(92, 66, 73), shadow_off=(2, 2))

    frame = Image.alpha_composite(frame, text_layer)

    frames.append(frame.convert('RGB'))

# Save preview
frames[0].save(OUT_PREVIEW, format='PNG', dpi=DPI)

# Save animated WebP
frames[0].save(
    OUT_WEBP,
    save_all=True,
    append_images=frames[1:],
    duration=int(1000 / FPS),
    loop=0,
    quality=62,
    method=6,
    minimize_size=True,
    dpi=DPI,
)

# If above 8MB, re-save with stronger compression
if OUT_WEBP.stat().st_size > 8 * 1024 * 1024:
    frames[0].save(
        OUT_WEBP,
        save_all=True,
        append_images=frames[1:],
        duration=int(1000 / FPS),
        loop=0,
        quality=52,
        method=6,
        minimize_size=True,
        dpi=DPI,
    )

print(OUT_WEBP)
print(OUT_PREVIEW)
print(f'size_bytes={OUT_WEBP.stat().st_size}')
