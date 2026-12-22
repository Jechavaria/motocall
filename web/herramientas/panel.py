"""Dibuja el grabado del panel y de la cara trasera del Hero. Coordenadas: píxeles de la foto de referencia (recorte 1160x670)."""
import json, math, os
from PIL import Image, ImageDraw, ImageFont
A = os.path.dirname(os.path.abspath(__file__)); X0, Y0, X1, Y1 = 100, 140, 1020, 600; E = 4.4
BL = (232, 233, 234)

def logo(poli, L, centro, giro, esc):
    """Letras en un marco local: u sobre la línea base, v hacia arriba, medidas sobre la foto a 3x."""
    caja = lambda u, v, *r: [poli([L(u+a, v+c), L(u+b, v+c), L(u+b, v+e), L(u+a, v+e)], BL) for a, b, c, e in r]
    e = ((0, 21, 5, 57), (5, 66, 47, 62), (50, 71, 26, 57), (15, 71, 26, 36), (5, 64, 0, 14))
    caja(0, 0, (0, 22, 0, 88), (0, 72, 70, 88), (0, 60, 33, 49)); caja(80, 0, (0, 22, 0, 62), (0, 54, 45, 62)); caja(147, 0, *e); caja(231, 0, *e)
    caja(315, 0, (0, 21, 5, 57), (5, 60, 47, 62), (5, 60, 0, 14), (51, 73, 0, 88))
    caja(541, -12, (0, 22, 5, 59), (5, 72, 48, 64), (5, 72, 0, 15), (55, 77, 5, 59))
    for u in (627, 713): caja(u, -12, (0, 22, 0, 64), (0, 72, 47, 64), (56, 78, 0, 59))
    def arco(r, g, a0, a1):
        c = centro; q = [math.radians(a0+giro+(a1-a0)*i/40) for i in range(41)]
        poli([(c[0]+(r+s*g/2)*math.cos(t)*esc, c[1]-(r+s*g/2)*math.sin(t)*esc) for s, t in [(1, t) for t in q]+[(-1, t) for t in reversed(q)]], BL)
    for x in ((107, 5, 35, 118), (107, 5, 123, 236), (107, 5, 241, 315), (87, 17, 45, 88), (87, 17, 94, 190), (87, 17, 197, 308), (62, 11, 52, 118), (62, 11, 125, 238), (62, 11, 245, 300)): arco(*x)

def panel(salida, punto, banda):
    im = Image.new('RGB', (int((X1-X0)*E), int((Y1-Y0)*E)), (12, 13, 14)); d = ImageDraw.Draw(im)
    P = lambda x, y: ((x-X0)*E, (y-Y0)*E)
    poli = lambda pts, c: d.polygon([P(*p) for p in pts], fill=c)
    poli([(100, 489), (290, 412), (683, 280), (940, 190), (940, 296), (760, 352), (327, 490), (160, 532), (100, 548)], banda)
    for x, y, r in json.load(open(A+'/puntos.json')):
        a, b = P(x, y); r *= E; d.ellipse((a-r, b-r, a+r, b+r), fill=punto)
    logo(poli, lambda u, v: (290+(602+.954*u+.11*v)/3, 280+(370-.299*u-.994*v)/3), (290+1095/3, 280+172/3), 17, 1/3)
    im.resize((1840, 920), Image.LANCZOS).quantize(48).save(A+'/../src/img/'+salida, optimize=True)

def trasera():
    """Textos de la cara trasera, en mm vistos desde atrás. Sin número de serie ni sello de garantía."""
    e = 48; x0, y1 = -24, 14; im = Image.new('L', (44*e, 26*e), 0); d = ImageDraw.Draw(im)
    P = lambda x, y: ((x-x0)*e, (y1-y)*e)
    F = lambda mm, b=False: ImageFont.truetype(FUENTE_B if b else FUENTE, int(mm*e))
    t = lambda x, y, s, mm, b=False: d.text(P(x, y), s, 255, F(mm, b), anchor='mm')
    k = 18/793; bx, by = -13.3, 7.4
    poli = lambda pts, c: d.polygon([P(*p) for p in pts], fill=255)
    espejo = lambda pts, c: poli([(x, -y) for x, y in pts], c)  # logo() trabaja con y hacia abajo
    logo(espejo, lambda u, v: (bx+(u+.2*v)*k, -(by+v*k)), (bx+(510+9)*k, -(by+46*k)), 0, k)
    t(-6.1, 4.4, 'Model: HERO', 2.5); t(10.8, 7.4, 'UK', 3.6, True); t(10.8, 4.4, 'CA', 3.6, True)
    t(-12.4, 1.5, 'FC', 2.1, True); t(-7, 1.5, 'RoHS', 1.7, True); t(-6.6, -2.2, 'R 217-241867', 1.25, True); t(-9.6, -5.2, 'Made in China', 1.4)
    g = int(.75*e)
    for cx, medio in ((0, False), (5.6, True)):
        a, b = P(cx, -1.9); r = 2.7*e; d.arc((a-r, b-r, a+r, b+r), 90, 270, 255, g)
        if medio: d.line((a-r+g/2, b, a, b), 255, g)
    a, b = P(-12.4, -2.2); r = 1.4*e; d.ellipse((a-r, b-r, a+r, b+r), outline=255, width=9); d.line((a-r*.6, b, a+r*.6, b), 255, 9); d.line((a, b-r*.7, a, b+r*.7), 255, 9)
    L = lambda *q: d.line([P(*p) for p in q], 255, 10)
    L((9, .2), (12.6, .2)); L((9.4, .2), (9.8, -3.4), (11.8, -3.4), (12.2, .2)); L((8.6, .9), (13, -4)); L((13, .9), (8.6, -4)); d.rectangle((*P(9.2, -5), *P(12.4, -5.7)), fill=255)
    a = im.resize((1056, 624), Image.LANCZOS).quantize(16).convert('L'); o = Image.new('LA', a.size, (205, 0)); o.putalpha(a); o.save(A+'/../src/img/trasera.png', optimize=True)

import subprocess
FUENTE, FUENTE_B = (subprocess.check_output(['fc-match', '-f', '%{file}', f'sans-serif:{q}'], text=True) for q in ('regular', 'bold'))
panel('panel-azul.png', (92, 158, 214), (24, 25, 27)); panel('panel-turquesa.png', (104, 193, 206), (54, 55, 56)); trasera()
