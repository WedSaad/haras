"""يجهّز مجلد النشر matrix-deploy/ من النسخة الجديدة في matrix/ (مجلد مستقل يُرفع كما هو على Netlify).

الاستعمال:  python3 build-matrix-deploy.py
"""
import os, re, shutil

ROOT = os.path.dirname(os.path.abspath(__file__))
SRC, OUT = os.path.join(ROOT, 'matrix'), os.path.join(ROOT, 'matrix-deploy')
SHARED = ['guard-ng-mark-sm.png', 'guard-tuwaiq.png']                       # الشعاران: من جذر المشروع
OWN = ['favicon.png', 'apple-touch-icon.png', 'og.jpg']      # الأيقونة وصورة المشاركة: من matrix/
SITE_URL = 'https://cyber-talents-preview.netlify.app'                     # يُغيَّر عند اعتماد النطاق النهائي

# شارة «Powered by Netlify» (202×64 في الزاوية السفلية) تغطي طرف شريط التنقل على الشاشات الضيقة،
# فيُرفع الشريط فوقها في نسخة Netlify فقط. تُحذف هذه القاعدة إذا أُزيلت الشارة أو تغيّرت الاستضافة.
NETLIFY_CSS = '''
/* نسخة Netlify فقط: رفع شريط التنقل فوق شارة «Powered by Netlify» */
@media (max-width:920px){
  .dock{bottom:max(70px,env(safe-area-inset-bottom))}
  .stage{--hero-bottom:76px}          /* زر الهيرو يبقى فوق الشارة */
  .foot{padding-bottom:164px}
}
'''

shutil.rmtree(OUT, ignore_errors=True)
os.makedirs(os.path.join(OUT, 'emblems')); os.makedirs(os.path.join(OUT, 'logos'))

pages = {}
for f in ('index.html', 'exam.html'):
    h = open(os.path.join(SRC, f), encoding='utf-8').read().replace('"../', '"./')
    # تطبيقات المحادثة تحتاج روابط كاملة لبطاقة المشاركة
    h = h.replace('<meta property="og:image" content="./', f'<meta property="og:image" content="{SITE_URL}/')
    h = re.sub(r'<meta property="og:url" content="\./([^"]*)">', lambda m: f'<meta property="og:url" content="{SITE_URL}/{m.group(1)}">', h)
    assert '../' not in h, f
    pages[f] = h
    open(os.path.join(OUT, f), 'w', encoding='utf-8').write(h)

shutil.copy(os.path.join(SRC, 'matrix.js'), OUT)
css = open(os.path.join(SRC, 'matrix.css'), encoding='utf-8').read().rstrip('\n') + '\n' + NETLIFY_CSS
open(os.path.join(OUT, 'matrix.css'), 'w', encoding='utf-8').write(css)
for f in SHARED:
    shutil.copy(os.path.join(ROOT, f), OUT)
for f in OWN:
    shutil.copy(os.path.join(SRC, f), OUT)
for f in os.listdir(os.path.join(SRC, 'logos')):
    shutil.copy(os.path.join(SRC, 'logos', f), os.path.join(OUT, 'logos'))
# الرموز المستخدمة فعلًا في الصفحات فقط
shapes = set(re.findall(r'data-shapes?="([a-z,]+)"', ''.join(pages.values())))
used = {s for group in shapes for s in group.split(',')}
for s in sorted(used):
    p = os.path.join(SRC, 'emblems', s + '.png')
    if os.path.exists(p):
        shutil.copy(p, os.path.join(OUT, 'emblems'))

# نسخة معاينة: لا تُفهرس في محركات البحث
open(os.path.join(OUT, '_headers'), 'w').write('/*\n  X-Robots-Tag: noindex, nofollow\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n')
open(os.path.join(OUT, 'netlify.toml'), 'w').write('[build]\n  publish = "."\n')

# كل ملف محلي مُشار إليه يجب أن يكون موجودًا
missing = [r for h in pages.values() for r in re.findall(r'(?:src|href)="\./([^"#?]+)"', h) if not os.path.exists(os.path.join(OUT, r))]
assert not missing, missing
files = sorted(os.path.relpath(os.path.join(d, f), OUT) for d, _, fs in os.walk(OUT) for f in fs)
print(len(files), 'files:', ', '.join(files))
