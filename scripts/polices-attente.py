"""The waiting fonts of src/styles/polices.css: the letters every phone and computer already has,
brought to the width and to the line height of the site's fonts, so that no line moves when ours
arrive. Widths are measured on the French text of the built site (npm run build first).

    pip install fonttools brotli uharfbuzz
    python3 scripts/polices-attente.py <folder of the reference fonts> > src/styles/polices.css

The folder holds the fonts that stand for those of the phones and computers (same widths):
LiberationSans-Regular/-Bold.ttf (Arial), LiberationSerif-Italic.ttf (Times New Roman Italic),
roboto-latin-400-normal/-700-normal.woff2 and noto-serif-latin-400-italic.woff2 (npm: @fontsource)."""
import html
import io
import os
import re
import sys

import uharfbuzz as hb
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REF = sys.argv[1]
PAGES = ['', 'vitres-teintees/', 'detailing-carrosserie/', 'covering-dechromage/', 'ciel-etoile/', 'renovation-phares/', 'tarifs/', 'guides/vitres-teintees-loi/']

raw = [open(f'{ROOT}/dist/{p}index.html').read() for p in PAGES]
plain = lambda h: re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]+>', ' ', re.sub(r'<(script|style|svg|head)[\s\S]*?</\1>', ' ', h))))
TEXT = ' '.join(plain(h)[:9000] for h in raw)
TITLES = ' '.join(plain(m) for h in raw for m in re.findall(r'<h[12][^>]*>([\s\S]*?)</h[12]>', h))
GIANT = ' '.join(plain(m) for h in raw for m in re.findall(r'class="giant"[^>]*>([\s\S]*?)</(?:p|h2|span)>', h))


def load(path, **axes):
    font = TTFont(path)
    if axes:
        font = instancer.instantiateVariableFont(font, axes)
    font.flavor = None
    data = io.BytesIO()
    font.save(data)
    return font, data.getvalue()


def width(font, data, text, keep):
    shaper, total = hb.Font(hb.Face(data)), 0
    text = ''.join(c for c in text if c in keep)
    for i in range(0, len(text), 400):
        buf = hb.Buffer()
        buf.add_str(text[i : i + 400])
        buf.guess_segment_properties()
        hb.shape(shaper, buf, {})
        total += sum(p.x_advance for p in buf.glyph_positions)
    return total / font['head'].unitsPerEm


def face(name, ours, theirs, local, line, text, digits=False):
    (font, data), (ref, ref_data) = ours, theirs
    keep = {chr(c) for c in font.getBestCmap()} & {chr(c) for c in ref.getBestCmap()}
    if digits:  # prices: figures do not have the proportions of the letters
        keep &= set('0123456789€')
        line += '\n  unicode-range: U+30-39, U+20AC;'
    r = width(font, data, text, keep) / width(ref, ref_data, text, keep)
    os2, hhea, u = font['OS/2'], font['hhea'], font['head'].unitsPerEm
    up, down, gap = (os2.sTypoAscender, -os2.sTypoDescender, os2.sTypoLineGap) if os2.fsSelection & (1 << 7) else (hhea.ascent, -hhea.descent, hhea.lineGap)
    src = ', '.join(f"local('{n}')" for n in local)
    print(f"""@font-face {{
  font-family: '{name}';
  {line}
  src: {src};
  size-adjust: {r * 100:.2f}%;
  ascent-override: {up / u / r * 100:.2f}%;
  descent-override: {down / u / r * 100:.2f}%;
  line-gap-override: {gap / u / r * 100:.2f}%;
}}""")
    if not digits and name.startswith(('Geist', 'Instrument')):
        face(name, ours, theirs, local, line, text, digits=True)


NPM = f'{ROOT}/node_modules/'
GEIST = NPM + '@fontsource-variable/geist/files/geist-latin-wght-normal.woff2'
geist, geist_bold = load(GEIST, wght=400), load(GEIST, wght=600)
serif = load(NPM + '@fontsource/instrument-serif/files/instrument-serif-latin-400-italic.woff2')
giant = load(f'{ROOT}/src/fonts/archivo-geant.woff2')
arial, arial_bold = load(f'{REF}/LiberationSans-Regular.ttf'), load(f'{REF}/LiberationSans-Bold.ttf')
roboto, roboto_bold = load(f'{REF}/roboto-latin-400-normal.woff2'), load(f'{REF}/roboto-latin-700-normal.woff2')
times, noto = load(f'{REF}/LiberationSerif-Italic.ttf'), load(f'{REF}/noto-serif-latin-400-italic.woff2')

ARIAL = ['Arial', 'ArialMT', 'Liberation Sans', 'Arimo']
ARIAL_BOLD = ['Arial Bold', 'Arial-BoldMT', 'Liberation Sans Bold', 'Arimo Bold']
ROBOTO = ['Roboto', 'Roboto Regular', 'Roboto-Regular']
ROBOTO_BOLD = ['Roboto Bold', 'Roboto-Bold']
print("""/* The waiting fonts (30 December 2026). Until the site's fonts have arrived, the text is shown with
   the letters every phone already has (Arial on iPhone and computers, Roboto on Android), brought to
   the width and the line height of ours: when ours arrive, no line moves. Computed on the French
   text of the site by scripts/polices-attente.py; to do again if a font changes. */""")
face('Geist attente', geist, arial, ARIAL, 'font-weight: 100 599;', TEXT)
face('Geist attente', geist_bold, arial_bold, ARIAL_BOLD, 'font-weight: 600 900;', TITLES + TEXT)
face('Geist attente Android', geist, roboto, ROBOTO, 'font-weight: 100 599;', TEXT)
face('Geist attente Android', geist_bold, roboto_bold, ROBOTO_BOLD, 'font-weight: 600 900;', TITLES + TEXT)
# since Android 12 the bold is no longer a font of its own: its titles wait in the ordinary letters
face('Geist attente Android 12', geist_bold, roboto, ROBOTO, 'font-weight: 600 900;', TITLES + TEXT)
face('Instrument attente', serif, times, ['Times New Roman Italic', 'TimesNewRomanPS-ItalicMT', 'Liberation Serif Italic'], 'font-style: italic;', TITLES + TEXT)
face('Instrument attente Android', serif, noto, ['Noto Serif Italic', 'NotoSerif-Italic'], 'font-style: italic;', TITLES + TEXT)
face('Archivo attente', giant, arial_bold, [*ARIAL_BOLD, 'Arial'], 'font-weight: 600;', GIANT)
face('Archivo attente Android', giant, roboto_bold, ROBOTO_BOLD, 'font-weight: 600;', GIANT)
face('Archivo attente Android 12', giant, roboto, ROBOTO, 'font-weight: 600;', GIANT)
