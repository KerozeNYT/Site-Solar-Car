# car masks of the two final pictures (rembg), at reduced size: only a soft mask is needed
import sys
from PIL import Image
from rembg import remove, new_session
out = sys.argv[1]
model = sys.argv[2] if len(sys.argv) > 2 else 'u2net'
s = new_session(model)
for name, src, w in (('wide', 'assets-src/film/final-corrige.jpg', 1280), ('tall', out + '/final-tall.png', 720)):
    im = Image.open(src).convert('RGB')
    small = im.resize((w, round(w * im.size[1] / im.size[0])), Image.LANCZOS)
    m = remove(small, session=s, only_mask=True, post_process_mask=True)
    m.save(f'{out}/mask-{name}.png')
    print(name, small.size, 'mask mean', sum(m.getdata()) / (255 * m.size[0] * m.size[1]))
