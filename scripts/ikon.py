# Uygulama ikonu: kullanıcının seçtiği yıldızlı pano görseli (scripts/ikon-kaynak.jpg).
# Köşe yuvarlaması ve beyaz fon atılır, zemin rengi köşelere kadar uzatılır (yuvarlamayı telefon yapar).
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
S = np.asarray(Image.open('scripts/ikon-kaynak.jpg').convert('RGB')).astype(np.float32)
A, B = 213, 811  # kartın içi
N = B - A
yy, xx = np.mgrid[0:1024, 0:1024].astype(np.float32)
def basis(x, y):
    x = (x - 512) / 312; y = (y - 512) / 312
    return np.stack([np.ones_like(x), x, y, x*x, x*y, y*y, x**3, x*x*y, x*y*y, y**3], -1)
# zemin: karelerin dışındaki kenar şeridi
ring = (np.maximum(abs(xx-512), abs(yy-512)) > 262) & (np.maximum(abs(xx-512), abs(yy-512)) < 294)
ring &= ~((abs(xx-512) > 200) & (abs(yy-512) > 200))
coef, *_ = np.linalg.lstsq(basis(xx[ring], yy[ring]), S[ring], rcond=None)
def zemin(size, lo, hi):
    v = np.linspace(lo, hi, size, dtype=np.float32); X, Y = np.meshgrid(v, v)
    X = np.clip(X, 205, 819); Y = np.clip(Y, 205, 819)
    return Image.fromarray(np.clip(basis(X, Y) @ coef, 0, 255).astype(np.uint8))
crop = Image.fromarray(S[A:B, A:B].astype(np.uint8)).resize((1024, 1024), Image.LANCZOS).filter(ImageFilter.UnsharpMask(1.6, 55, 2))
def maske(inset, r, blur):
    m = Image.new('L', (1024, 1024), 0); ImageDraw.Draw(m).rounded_rectangle((inset, inset, 1023-inset, 1023-inset), r, fill=255)
    return m.filter(ImageFilter.GaussianBlur(blur))
bg = zemin(1024, A, B)
icon = Image.composite(crop, bg, maske(30, 205, 9))
icon.save('assets/icon.png'); icon.resize((64, 64), Image.LANCZOS).save('assets/favicon.png'); icon.resize((512, 512), Image.LANCZOS).save('store/icon-512.png')
# Android: arka plan + ön plan (görünen alan 72/108)
Z = 660; o = (1024 - Z) // 2; k = N / Z
zemin(1024, A - o * k, B + o * k).save('assets/android-icon-background.png')
fg = Image.new('RGBA', (1024, 1024)); im = icon.convert('RGBA'); im.putalpha(maske(34, 190, 14)); fg.paste(im.resize((Z, Z), Image.LANCZOS), (o, o)); fg.save('assets/android-icon-foreground.png')
# tek renk: kareler ve yıldız
m = Image.new('L', (2048, 2048), 0); d = ImageDraw.Draw(m)
for i in range(3):
    for j in range(3):
        x, y = 604 + j*300, 604 + i*300; d.rounded_rectangle((x, y, x+240, y+240), 50, fill=120)
def star(r, q, f): d.polygon([(1024 + (r if t % 2 == 0 else q) * np.sin(t*np.pi/4), 1024 - (r if t % 2 == 0 else q) * np.cos(t*np.pi/4)) for t in range(8)], fill=f)
star(520, 185, 0); star(455, 150, 255)
mono = Image.new('RGBA', (2048, 2048), (255, 255, 255, 0)); mono.putalpha(m); mono.resize((1024, 1024), Image.LANCZOS).save('assets/android-icon-monochrome.png')
sp = icon.convert('RGBA'); sp.putalpha(maske(2, 235, 1)); sp.save('assets/splash-icon.png')
