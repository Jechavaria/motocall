"""Dibuja desde cero los calcos de los T-Max y T-COM: logo y textos curvos. python3 herramientas/calcos.py"""
import math, re, subprocess
from PIL import Image, ImageDraw, ImageFont
import os; A = os.path.dirname(os.path.abspath(__file__)); f = open(A+'/panel.py').read(); exec(f[f.index('def logo'):f.index('def panel')], globals().update(BL=(255, 255, 255)) or globals())
def logotipo(sal, letras, anillo):
    e = 2; im = Image.new('RGBA', (840*e, 250*e), letras+(0,)); d = ImageDraw.Draw(im); n = [0]
    def poli(p, _):
        n[0] += 1; d.polygon(p, fill=(letras if n[0] <= total-6 else anillo)+(255,))
    v = lambda u, w: ((u+.2*w+10)*e, (165-w)*e); a = (v, (519*e+10*e, (165-46)*e), 0, e)
    total = 0; guarda = n; cuenta = []; logo(lambda p, c: cuenta.append(1), *a); total = len(cuenta); logo(poli, *a)
    im.resize((840, 250), Image.LANCZOS).save(A+'/../src/img/'+sal, optimize=True)
logotipo('logo.png', (255, 255, 255), (255, 255, 255)); logotipo('logo-verde.png', (70, 190, 160), (240, 244, 244))
F = lambda w, px: ImageFont.truetype(subprocess.check_output(['fc-match', '-f', '%{file}', f'Noto Sans:{w}'], text=True), px)
def arco(sal, color, letras):
    """letras: (texto, grados, radio mm, alto de mayúscula mm). Lienzo de 56 x 56 mm centrado en el eje."""
    P = 2048; e = P/56; im = Image.new('RGBA', (P, P), color+(0,))
    for t, g, r, alto in letras:
        l = Image.new('L', (300, 300), 0); ImageDraw.Draw(l).text((150, 150), t, 255, F('regular', int(alto*e/.714)), anchor='ms'); l = l.rotate(g-90, Image.BICUBIC, center=(150, 150)); a = math.radians(g)
        x, y = P/2+r*e*math.cos(a), P/2-r*e*math.sin(a); capa = Image.new('L', (P, P), 0); capa.paste(l, (round(x-150), round(y-150))); im.putalpha(Image.composite(Image.new('L', (P, P), 255), im.getchannel('A'), capa) if False else __import__('PIL.ImageChops', fromlist=['x']).lighter(im.getchannel('A'), capa))
    im.resize((1024, 1024), Image.LANCZOS).save(A+'/../src/img/'+sal, optimize=True)
arco('sector.png', (28, 30, 32), [('T', 77, 19.6, 2.9), ('-', 70.6, 19.6, 2.9), ('M', 63.4, 19.6, 2.9), ('A', 54.6, 19.6, 2.9), ('X', 47, 19.6, 2.9), ('S', 40, 19.6, 2.9), ('P', 33.4, 19.9, 1.5), ('r', 29.8, 19.9, 1.5), ('o', 26.2, 19.9, 1.5)])
arco('aro.png', (255, 255, 255), [('T', 59, 15.7, 2.1), ('-', 53.4, 15.7, 2.1), ('M', 47.6, 15.7, 2.1), ('A', 40.6, 15.7, 2.1), ('X', 34.6, 15.7, 2.1), ('P', 26.8, 15.8, 1.6), ('r', 22.8, 15.8, 1.6), ('o', 18.8, 15.8, 1.6)])
