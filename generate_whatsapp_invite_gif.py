import math
import random
from pathlib import Path

from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageFont

W, H = 1080, 1350
SECONDS = 6
FRAMES = 24  # smooth enough + smaller size
DURATION_MS = int(SECONDS * 1000 / FRAMES)

# Palette
BLUSH = (246, 193, 207)
DUSTY = (217, 140, 163)
LAV = (230, 215, 245)
CREAM = (255, 246, 236)
SAGE = (207, 227, 216)
TXT = (72, 51, 60)

OUT = Path('/Users/raam/Documents/New project/dhriti-first-birthday-whatsapp.gif')
PREVIEW = Path('/Users/raam/Documents/New project/dhriti-first-birthday-whatsapp-preview.png')

random.seed(7)

def font(path, size):
    return ImageFont.truetype(path, size)

name_font = font('/System/Library/Fonts/Supplemental/Didot.ttc', 92)
line_big = font('/System/Library/Fonts/Supplemental/Georgia Bold.ttf', 34)
line_mid = font('/System/Library/Fonts/Supplemental/Georgia.ttf', 33)
line_small = font('/System/Library/Fonts/Supplemental/Georgia.ttf', 30)
line_small_b = font('/System/Library/Fonts/Supplemental/Georgia Bold.ttf', 30)


def gradient_bg():
    img = Image.new('RGB', (W, H), CREAM)
    d = ImageDraw.Draw(img)
    for y in range(H):
        t = y / (H - 1)
        r = int(CREAM[0] * (1 - t) + BLUSH[0] * t)
        g = int(CREAM[1] * (1 - t) + BLUSH[1] * t)
        b = int(CREAM[2] * (1 - t) + BLUSH[2] * t)
        d.line((0, y, W, y), fill=(r, g, b))

    wash = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    wd = ImageDraw.Draw(wash)
    cols = [BLUSH, DUSTY, LAV, SAGE]
    for _ in range(45):
        x = random.randint(-120, W + 120)
        y = random.randint(-120, H + 120)
        rx = random.randint(80, 230)
        ry = random.randint(60, 180)
        c = random.choice(cols)
        wd.ellipse((x - rx, y - ry, x + rx, y + ry), fill=(c[0], c[1], c[2], random.randint(20, 48)))
    wash = wash.filter(ImageFilter.GaussianBlur(22))
    img = Image.alpha_composite(img.convert('RGBA'), wash).convert('RGB')

    # bokeh
    bokeh = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    bd = ImageDraw.Draw(bokeh)
    for _ in range(32):
        x = random.randint(30, W - 30)
        y = random.randint(30, H - 30)
        r = random.randint(8, 34)
        bd.ellipse((x-r, y-r, x+r, y+r), fill=(255, 247, 240, random.randint(70, 130)))
    bokeh = bokeh.filter(ImageFilter.GaussianBlur(4))
    img = Image.alpha_composite(img.convert('RGBA'), bokeh).convert('RGB')

    # top-left glow
    glow = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    gd = ImageDraw.Draw(glow)
    for r in range(700, 80, -25):
        a = int(90 * (1 - r / 700))
        gd.ellipse((-320-r, -360-r, -320+r, -360+r), fill=(255, 238, 220, a))
    img = Image.alpha_composite(img.convert('RGBA'), glow).convert('RGB')

    # gentle vignette
    m = Image.new('L', (W, H), 0)
    md = ImageDraw.Draw(m)
    md.ellipse((-120, -100, W + 120, H + 100), fill=180)
    m = ImageChops.invert(m).filter(ImageFilter.GaussianBlur(85))
    dark = Image.new('RGB', (W, H), (90, 64, 75))
    img = Image.composite(dark, img, m.point(lambda p: int(p * 0.25)))
    return img.convert('RGBA')

BASE = gradient_bg()

particles = []
for _ in range(40):
    particles.append({
        'x': random.uniform(80, W-80),
        'phase': random.random(),
        'drift': random.uniform(10, 35),
        'size': random.uniform(1.4, 3.0),
        'a': random.randint(90, 170),
    })

petals = []
for _ in range(10):
    petals.append({
        'x': random.uniform(100, W-100),
        'phase': random.random(),
        'wobble': random.uniform(8, 24),
        'size': random.uniform(11, 19),
        'tone': random.choice([(245, 196, 214, 170), (231, 180, 202, 165), (225, 209, 241, 158)]),
    })


def text_shadow(d, xy, text, f, fill, anchor='mm'):
    x, y = xy
    d.text((x+2, y+2), text, font=f, fill=(0, 0, 0, 105), anchor=anchor)
    d.text((x, y), text, font=f, fill=fill, anchor=anchor)


def draw_butterfly(layer, x, y, t, scale=1.0):
    w, h = int(56*scale), int(42*scale)
    wing = Image.new('RGBA', (w*3, h*3), (0,0,0,0))
    wd = ImageDraw.Draw(wing)
    wd.ellipse((w*0.45, h*0.9, w*1.5, h*2.0), fill=(233, 194, 226, 165))
    wd.ellipse((w*1.5, h*0.9, w*2.55, h*2.0), fill=(233, 194, 226, 165))
    wd.ellipse((w*0.75, h*1.55, w*1.35, h*2.35), fill=(213, 183, 235, 142))
    wd.ellipse((w*1.65, h*1.55, w*2.25, h*2.35), fill=(213, 183, 235, 142))
    wing = wing.filter(ImageFilter.GaussianBlur(0.5))
    flap = 1.0 + 0.08 * math.sin(2*math.pi*t)
    wing = wing.resize((wing.width, int(max(2, wing.height*flap))), Image.Resampling.BICUBIC)
    body = Image.new('RGBA', wing.size, (0,0,0,0))
    bd = ImageDraw.Draw(body)
    cx = wing.width // 2
    bd.ellipse((cx-2, wing.height//2-18, cx+2, wing.height//2+18), fill=(126, 98, 116, 190))
    sp = Image.alpha_composite(wing, body)
    layer.alpha_composite(sp, (int(x-sp.width/2), int(y-sp.height/2)))


def draw_name_foil(text, y, t):
    layer = Image.new('RGBA', (W, H), (0,0,0,0))
    m = Image.new('L', (W, H), 0)
    md = ImageDraw.Draw(m)
    md.text((W//2, y), text, font=name_font, fill=255, anchor='mm')

    g = Image.new('RGBA', (W, H), (0,0,0,0))
    gd = ImageDraw.Draw(g)
    for yy in range(y-90, y+90):
        p = (yy - (y-90)) / 180.0
        shimmer = int(18 * math.sin(2*math.pi*(p + t)))
        c = (
            max(140, min(255, 204 + shimmer)),
            max(110, min(240, 167 + shimmer//2)),
            max(80, min(200, 114 + shimmer//3)),
            255,
        )
        gd.line((W//2-430, yy, W//2+430, yy), fill=c)

    out = Image.new('RGBA', (W, H), (0,0,0,0))
    out.alpha_composite(g)
    out.putalpha(m)

    ed = ImageDraw.Draw(out)
    ed.text((W//2-1, y-1), text, font=name_font, fill=(255,236,198,120), anchor='mm')
    ed.text((W//2+2, y+2), text, font=name_font, fill=(94,67,44,120), anchor='mm')
    ed.text((W//2+2, y+3), text, font=name_font, fill=(0,0,0,84), anchor='mm')
    return out


frames = []
for i in range(FRAMES):
    t = i / FRAMES
    fr = BASE.copy()
    ov = Image.new('RGBA', (W, H), (0,0,0,0))
    d = ImageDraw.Draw(ov)

    # circular empty photo frame in top 45%
    cx, cy, r = W//2, 390, 220
    d.ellipse((cx-r, cy-r, cx+r, cy+r), fill=(255, 249, 244, 62))
    d.ellipse((cx-r, cy-r, cx+r, cy+r), outline=(171,115,105), width=1)
    d.ellipse((cx-r+1, cy-r+1, cx+r-1, cy+r-1), outline=(211,152,140), width=1)
    d.ellipse((cx-r+2, cy-r+2, cx+r-2, cy+r-2), outline=(243,198,185), width=1)

    # butterflies
    draw_butterfly(ov, cx-r+62 + 12*math.sin(2*math.pi*t), cy-48 + 9*math.sin(2*math.pi*t+0.7), t*2.0, 1.0)
    draw_butterfly(ov, cx+r-58 + 10*math.sin(2*math.pi*t+2.1), cy+18 + 7*math.sin(2*math.pi*t+0.2), t*2.0+0.3, 0.92)

    # fairy dust upward
    for p in particles:
        prog = (p['phase'] + t) % 1.0
        y = H + 20 - prog * (H + 120)
        x = p['x'] + p['drift'] * math.sin(2*math.pi*(prog + p['phase']))
        s = p['size']
        a = int(p['a'] * (0.45 + 0.55*math.sin(math.pi*prog)))
        d.ellipse((x-s, y-s, x+s, y+s), fill=(255, 246, 230, max(20, a)))

    # petals
    for p in petals:
        prog = (p['phase'] + t) % 1.0
        y = -40 + prog * (H + 80)
        x = p['x'] + p['wobble'] * math.sin(2*math.pi*prog)
        sz = p['size'] * (0.92 + 0.1*math.sin(2*math.pi*prog))
        pet = Image.new('RGBA', (50, 50), (0,0,0,0))
        pd = ImageDraw.Draw(pet)
        pd.ellipse((14-sz/2, 25-sz/2, 14+sz/2, 25+sz/2), fill=p['tone'])
        pd.ellipse((25-sz/2, 25-sz/2, 25+sz/2, 25+sz/2), fill=(p['tone'][0], p['tone'][1], p['tone'][2], int(p['tone'][3]*0.82)))
        pet = pet.rotate(360*prog, Image.Resampling.BICUBIC, expand=True)
        ov.alpha_composite(pet, (int(x-pet.width/2), int(y-pet.height/2)))

    # soft shimmer behind name
    sh = Image.new('RGBA', (W, H), (0,0,0,0))
    sd = ImageDraw.Draw(sh)
    a = int(70 + 26*(0.5 + 0.5*math.sin(2*math.pi*t)))
    sd.ellipse((W//2-330, 760-110, W//2+330, 760+110), fill=(255, 235, 214, a))
    sh = sh.filter(ImageFilter.GaussianBlur(22))
    ov = Image.alpha_composite(ov, sh)

    fr = Image.alpha_composite(fr, ov)

    text = Image.new('RGBA', (W, H), (0,0,0,0))
    td = ImageDraw.Draw(text)

    y = 655
    text_shadow(td, (W//2, y), 'Our little princess is turning ONE', line_mid, TXT)
    y += 66
    text_shadow(td, (W//2, y), 'THE ONE & ONLY', line_big, (99, 68, 80))

    text = Image.alpha_composite(text, draw_name_foil('Dhriti V', 830, t))

    y = 940
    text_shadow(td, (W//2, y), 'is celebrating her 1st birthday', line_mid, TXT)
    y += 63
    text_shadow(td, (W//2, y), 'Tuesday • 3rd March 2026', line_small, TXT)
    y += 60
    text_shadow(td, (W//2, y), 'at 6:30 in the evening', line_small, TXT)
    y += 60
    text_shadow(td, (W//2, y), 'Chennai, India', line_small, TXT)

    y += 78
    text_shadow(td, (W//2, y), 'With love from', line_small, (92, 66, 73))
    y += 58
    text_shadow(td, (W//2, y), 'Vinoth, Divya & Brother Srijih', line_small_b, (92, 66, 73))

    fr = Image.alpha_composite(fr, text).convert('RGB')
    frames.append(fr)

frames[0].save(PREVIEW, 'PNG', dpi=(300, 300))

# Palettize frames for tight WhatsApp size
qframes = [f.quantize(colors=64, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE) for f in frames]
qframes[0].save(
    OUT,
    save_all=True,
    append_images=qframes[1:],
    duration=DURATION_MS,
    loop=0,
    optimize=True,
    disposal=2,
)

# fallback stronger compression if >8MB
if OUT.stat().st_size > 8 * 1024 * 1024:
    qframes = [f.quantize(colors=48, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE) for f in frames[::2]]
    qframes[0].save(
        OUT,
        save_all=True,
        append_images=qframes[1:],
        duration=DURATION_MS * 2,
        loop=0,
        optimize=True,
        disposal=2,
    )

print(OUT)
print(PREVIEW)
print('bytes', OUT.stat().st_size)
print('frames', len(qframes))
