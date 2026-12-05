"""Generate Rankingfy logo SVGs into public/brand/.

Mark concept: an R whose bowl is a search lens and whose leg is the lens
handle; the mint dot is the result being found. Geometry lives on a 48-unit
grid. The wordmark is Bricolage Grotesque (opsz 48, wght 640, -0.03em
tracking), converted to outlines so the files need no web font.

Run: python tools/brand/build_logo.py  (needs fonttools + brotli)
"""
import json, subprocess, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'public' / 'brand'
OUT.mkdir(parents=True, exist_ok=True)

C = dict(midnight='#0A1324', deep='#111F36', paper='#F5F8FC', ink='#19253A',
         electric='#568AFF', electric_ink='#2556CC', mint='#61E3BA', mint_ink='#0F7A5A')

W = 5.5                      # stroke weight
LENS_C, LENS_R = (23.5, 19), 8
STEM = ((13.5, 11), (13.5, 37))
HANDLE = ((28.1, 25.55), (35, 37))
DOT_R = 2.75

def mark(stem, lens, dot, dx=0.0, dy=0.0, scale=1.0):
    t = f' transform="translate({dx:g} {dy:g}) scale({scale:g})"' if (dx or dy or scale != 1) else ''
    (sx1, sy1), (sx2, sy2) = STEM
    (hx1, hy1), (hx2, hy2) = HANDLE
    cx, cy = LENS_C
    return (f'<g{t} fill="none" stroke-linecap="round" stroke-width="{W}">'
            f'<path d="M{sx1} {sy1}V{sy2}" stroke="{stem}"/>'
            f'<circle cx="{cx}" cy="{cy}" r="{LENS_R}" stroke="{lens}"/>'
            f'<path d="M{hx1} {hy1}L{hx2} {hy2}" stroke="{lens}"/>'
            f'<circle cx="{cx}" cy="{cy}" r="{DOT_R}" fill="{dot}" stroke="none"/>'
            '</g>')

def svg(vb_w, vb_h, body, title):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {vb_w:g} {vb_h:g}" '
            f'role="img" aria-label="{title}"><title>{title}</title>{body}</svg>\n')

word = json.loads(subprocess.check_output(
    [sys.executable, str(Path(__file__).with_name('outline_wordmark.py')), '32']))
WD, (bx0, by0, bx1, by1) = word['d'], word['bounds']
CAP = word['capH']

def lockup(stem, lens, dot, text):
    # Mark shifted left so its visual edge sits ~2 units in; caps centred on the mark.
    mx = -8
    baseline = 24 + CAP / 2
    tx = (29.75 + mx + 8) + 9.5 - bx0   # after mark right edge + 10 gap
    width = tx + bx1 + 2
    body = mark(stem, lens, dot, dx=mx) + \
        f'<path transform="translate({tx:.2f} {baseline:.2f})" fill="{text}" d="{WD}"/>'
    return svg(round(width, 2), 48, body, 'Rankingfy')

def tile(bg, stem, lens, dot, rx=11, k=0.78):
    # k scales the mark inside the tile; the favicon uses a larger k for 16px legibility.
    body = f'<rect width="48" height="48" rx="{rx}" fill="{bg}"/>' + \
        mark(stem, lens, dot, dx=24 - 24 * k, dy=24 - 24 * k, scale=k)
    return svg(48, 48, body, 'Rankingfy')

files = {
    # Lockups
    'rankingfy-logo-light.svg': lockup(C['electric_ink'], C['electric_ink'], C['mint'], C['ink']),
    'rankingfy-logo-dark.svg': lockup(C['electric'], C['electric'], C['mint'], C['paper']),
    'rankingfy-logo-mono-ink.svg': lockup(C['ink'], C['ink'], C['ink'], C['ink']),
    'rankingfy-logo-mono-white.svg': lockup('#FFFFFF', '#FFFFFF', '#FFFFFF', '#FFFFFF'),
    # Symbol only (transparent)
    'rankingfy-mark-light.svg': svg(48, 48, mark(C['electric_ink'], C['electric_ink'], C['mint']), 'Rankingfy'),
    'rankingfy-mark-dark.svg': svg(48, 48, mark(C['electric'], C['electric'], C['mint']), 'Rankingfy'),
    # App icon / avatar tiles
    'rankingfy-icon.svg': tile(C['midnight'], C['electric'], C['electric'], C['mint']),
    'rankingfy-icon-electric.svg': tile(C['electric_ink'], '#FFFFFF', '#FFFFFF', C['mint']),
}
for name, content in files.items():
    (OUT / name).write_text(content)
# Site-wide favicon and default logo
(ROOT / 'public' / 'favicon.svg').write_text(
    tile(C['midnight'], C['electric'], C['electric'], C['mint'], rx=10, k=0.98))
(ROOT / 'public' / 'logo.svg').write_text(files['rankingfy-icon.svg'])
print('wrote', len(files) + 2, 'files; lockup width',
      files['rankingfy-logo-light.svg'].split('viewBox="0 0 ')[1].split(' ')[0])
