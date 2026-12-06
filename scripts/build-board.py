"""A one-off dev tool, not part of the app (needs Pillow and numpy). Run from the repo root:
python3 scripts/build-board.py, then convert board-out/*.png to WebP in public/hall/board/.
Builds the Team wall board textures from the podium painting (same wood, red trim, brass and daisies).
Outputs (2x pixels) into board-out/: plank.png (tiles), post.png (vertical, tiles), rail.png (horizontal,
tiles), band.png (red trim, tiles), rivet.png, sign.png, scrap.png, grass-m.png, grass-r.png."""
import os
import random
import numpy as np
from PIL import Image, ImageFilter, ImageDraw

random.seed(7)
SRC = Image.open('public/hall/podium.webp').convert('RGBA')
A = np.array(SRC).astype(np.float32)
OUT = 'board-out/'


def crop(box):
    return SRC.crop(box)


def tileable(img, axis, frac=0.22):
    """Cross-fade the two ends along axis (0 = vertical, 1 = horizontal) so the image tiles."""
    a = np.array(img).astype(np.float32)
    n = a.shape[axis]
    k = int(n * frac)
    if axis == 0:
        head, body, tail = a[:k], a[k:n - k], a[n - k:]
        w = np.linspace(0, 1, k)[:, None, None]
        blend = tail * (1 - w) + head * w
        out = np.concatenate([blend, body], axis=0)
    else:
        head, body, tail = a[:, :k], a[:, k:n - k], a[:, n - k:]
        w = np.linspace(0, 1, k)[None, :, None]
        blend = tail * (1 - w) + head * w
        out = np.concatenate([blend, body], axis=1)
    return Image.fromarray(np.clip(out, 0, 255).astype(np.uint8))


def tone(img, f):
    a = np.array(img).astype(np.float32)
    a[..., :3] *= f
    return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))


# ---- planks: cores of the two clean crate rows, seams and joints drawn by hand so they're all alike
# (image, knot-free range): most boards are cut from the clear part, one in five keeps its knot
CORES = [(crop((308, 476, 476, 526)), (58, 168)), (crop((352, 541, 474, 594)), (14, 122))]
PH = 64          # plank pitch at 2x (32 CSS px)
SEAM = 4


def board_piece(length):
    src, (c0, c1) = random.choice(CORES)
    if random.random() < 0.2:
        c0, c1 = 0, src.width
    sw = c1 - c0
    seg = random.randint(int(sw * 0.6), sw)
    x0 = c0 + random.randint(0, sw - seg)
    p = src.crop((x0, 0, x0 + seg, src.height))
    if random.random() < 0.5:
        p = p.transpose(Image.FLIP_LEFT_RIGHT)
    if random.random() < 0.4:
        p = p.transpose(Image.FLIP_TOP_BOTTOM)
    p = p.resize((length, PH - SEAM), Image.LANCZOS)
    return tone(p, random.uniform(0.93, 1.06))


def plank_row(width):
    row = Image.new('RGBA', (width, PH - SEAM))
    x = 0
    lens = []
    while x < width:
        L = random.randint(150, 300)
        if width - (x + L) < 110:
            L = width - x
        lens.append(L)
        x += L
    x = 0
    d = ImageDraw.Draw(row)
    for L in lens:
        row.paste(board_piece(L), (x, 0))
        x += L
    # joints between boards: a dark line with a soft lit edge
    x = 0
    for L in lens:
        d.rectangle([x, 0, x + 1, PH], fill=(92, 50, 20, 255))
        d.line([x + 2, 0, x + 2, PH], fill=(214, 150, 84, 140))
        x += L
    a = np.array(row)
    return Image.fromarray(np.roll(a, random.randint(0, width), axis=1))


def plank_tile(width=1024, rows=8):
    tile = Image.new('RGBA', (width, PH * rows), (120, 70, 30, 255))
    d = ImageDraw.Draw(tile)
    for r in range(rows):
        y = r * PH
        tile.paste(plank_row(width), (0, y + SEAM))
        # seam: dark gap, a shadow under the plank above, a lit lip on the plank below
        d.rectangle([0, y, width, y + 1], fill=(70, 36, 12, 255))
        d.rectangle([0, y + 2, width, y + 3], fill=(120, 68, 28, 255))
        d.line([0, y + SEAM, width, y + SEAM], fill=(232, 172, 104, 120))
    # a touch calmer than the raw crops, closer to the podium painting
    from PIL import ImageEnhance
    return ImageEnhance.Color(tile.convert('RGB')).enhance(0.9)


# ---- frame posts (vertical grain), tiles along their length
post = crop((270, 300, 296, 540))                    # 28 x 300, face of the crate's corner post
post = tileable(post.resize((40, 420), Image.LANCZOS), 0)
rail = post.transpose(Image.ROTATE_90)

# ---- red trim, from the lid band between the rivets
band = crop((296, 256, 478, 277)).resize((546, 48), Image.LANCZOS)
band = tileable(band, 1, 0.3)


# ---- a brass rivet, cut round
def rivet(cx, cy, r):
    c = crop((cx - r - 2, cy - r - 2, cx + r + 3, cy + r + 3)).resize(((2 * r + 5) * 3, (2 * r + 5) * 3), Image.LANCZOS)
    m = Image.new('L', c.size, 0)
    ImageDraw.Draw(m).ellipse([10, 10, c.width - 10, c.height - 10], fill=255)
    m = m.filter(ImageFilter.GaussianBlur(1.2))
    c.putalpha(m)
    return c


riv = rivet(279, 266, 7)


# ---- grass and daisies, keyed out of the wood behind them
def clump(box):
    c = np.array(crop(box)).astype(np.float32)
    r, g, b, al = c[..., 0], c[..., 1], c[..., 2], c[..., 3]
    mx, mn = np.maximum(np.maximum(r, g), b), np.minimum(np.minimum(r, g), b)
    green = (g > r * 0.92) & (g > b * 1.15) & (al > 40)
    white = (mn > 175) & (mx - mn < 60) & (al > 40)
    yellow = (r > 190) & (g > r * 0.76) & (b < 120) & (al > 40)
    keep = green | white | yellow
    m = Image.fromarray((keep * 255).astype(np.uint8)).filter(ImageFilter.MedianFilter(3))
    m = Image.fromarray(np.minimum(np.array(m), al.astype(np.uint8)))
    out = Image.fromarray(c.astype(np.uint8))
    out.putalpha(m.filter(ImageFilter.GaussianBlur(0.6)))
    bb = out.getbbox()
    return out.crop(bb).resize((out.crop(bb).width * 2, out.crop(bb).height * 2), Image.LANCZOS)


if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    plank_tile(2048).save(OUT + 'plank.png')
    post.save(OUT + 'post.png')
    rail.save(OUT + 'rail.png')
    band.save(OUT + 'band.png')
    riv.save(OUT + 'rivet.png')
    clump((640, 535, 790, 612)).save(OUT + 'grass-r.png')
    clump((205, 545, 345, 612)).save(OUT + 'grass-m.png')
    print('built')


def vignette_board(img, edge=0.16):
    """A loose board: darker toward its edges, a lit top lip, so it reads as nailed on top."""
    a = np.array(img.convert('RGBA')).astype(np.float32)
    h, w = a.shape[:2]
    yy, xx = np.mgrid[0:h, 0:w]
    dx = np.minimum(xx, w - 1 - xx) / (w * edge)
    dy = np.minimum(yy, h - 1 - yy) / (h * edge * 2.2)
    f = 0.72 + 0.28 * np.clip(np.minimum(dx, dy), 0, 1)
    a[..., :3] *= f[..., None]
    a[:3, :, :3] = np.minimum(a[:3, :, :3] * 1.25, 255)
    a[-3:, :, :3] *= 0.6
    return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))


def extra():
    src, (c0, c1) = CORES[0]
    sign = vignette_board(tone(src.crop((c0, 0, c1, src.height)).resize((460, 104), Image.LANCZOS), 1.05))
    sign.save(OUT + 'sign.png')
    src, (c0, c1) = CORES[1]
    scrap = vignette_board(src.crop((c0, 0, c1, src.height)).resize((320, 92), Image.LANCZOS), 0.12)
    scrap.save(OUT + 'scrap.png')


extra()
