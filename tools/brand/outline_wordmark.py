import json, sys
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.boundsPen import BoundsPen
src='/Users/macbookpro/Desktop/Rankingfy/node_modules/@fontsource-variable/bricolage-grotesque/files/bricolage-grotesque-latin-standard-normal.woff2'
f = instantiateVariableFont(TTFont(src), {'opsz':48,'wght':640,'wdth':100})
upm=f['head'].unitsPerEm; cmap=f.getBestCmap(); gs=f.getGlyphSet(); hmtx=f['hmtx']
text='Rankingfy'; size=float(sys.argv[1]) if len(sys.argv)>1 else 32; track=-0.03
s=size/upm; x=0; pen=SVGPathPen(gs, ntos=lambda v: f"{v:.2f}".rstrip('0').rstrip('.'))
bp=BoundsPen(gs)
for ch in text:
    g=cmap[ord(ch)]
    gs[g].draw(TransformPen(pen,(s,0,0,-s,x,0)))
    gs[g].draw(TransformPen(bp,(s,0,0,-s,x,0)))
    x+=hmtx[g][0]*s + track*size
os2=f['OS/2']
print(json.dumps({'d':pen.getCommands(),'bounds':bp.bounds,'advance':x,'capH':os2.sCapHeight*s,'xH':os2.sxHeight*s}))
