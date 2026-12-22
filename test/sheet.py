import sys, glob, os
from PIL import Image
d = sys.argv[1]; per = 12
tv = sorted(glob.glob(d + '/*-tv.jpg')); 
for k in range(0, len(tv), per):
    part = tv[k:k + per]; ph = [f.replace('-tv.jpg', '-phone.jpg') for f in part]; has = os.path.exists(ph[0]) or os.path.exists(ph[-1])
    cw = 640 + (203 if has else 0); W = Image.new('RGB', (cw * 2 if len(part) > 1 else cw, ((len(part) + 1) // 2) * 362), '#222')
    for i, f in enumerate(part):
        x, y = (i % 2) * cw, (i // 2) * 362; W.paste(Image.open(f).resize((640, 360)), (x, y))
        if has and os.path.exists(ph[i]): W.paste(Image.open(ph[i]).resize((202, 360)), (x + 641, y))
    W.save(f'{d}/sheet{k // per}.jpg', quality=82)
print('sheets:', ', '.join(sorted(glob.glob(d + '/sheet*.jpg'))))
