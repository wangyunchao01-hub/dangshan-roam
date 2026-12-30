"""Publish the tested single-file build from the designated working tree only."""
from pathlib import Path
import datetime, shutil, os, tempfile
from zipfile import ZipFile, ZIP_DEFLATED

root = Path(__file__).resolve().parent
cfg = root / '.release-dir'
if not cfg.is_file():
    raise SystemExit('未配置发布目录。请在主工程执行 npm run release。')
out = Path(cfg.read_text().strip()).resolve(strict=True)
name = '砀山环城河漫游.html'
launcher = '手机扫码打开.command'
if not (out/launcher).is_file() or f'FILE = "{name}"' not in (out/launcher).read_text():
    raise SystemExit('手机启动器与主文件不一致，未发布。')
target = out / name
others = set(out.glob('*.html')) - {target}
# A separate photo-comparison document also lives here. Never publish or replace it.
comparison = out / '砀山与合肥·实机画面对照.html'
if (comparison in others and not comparison.is_symlink() and comparison.is_file()
        and '<title>砀山环城河与合肥政务区 · 实机画面对照</title>' in comparison.read_text()):
    others.remove(comparison)
if target.is_symlink() or others:
    raise SystemExit('先核对根目录的主文件与其他 HTML。')
page = root/'work/play.html'
html = page.read_text()
for keyword in ['<title>砀山环城河漫游</title>', 'id="alumni"', 'id="siteBtn"', 'id="goldBtn"', 'id="ziweiBtn"', 'id="waterBtn"', 'id="surveyBtn"']:
    if keyword not in html:
        raise SystemExit('入口检查失败 '+keyword)
docs = out/'资料与源码'
docs.mkdir(exist_ok=True)
bundle = docs/'砀山环城河漫游_源码与数据.zip'
with tempfile.TemporaryDirectory(dir=out,prefix='.release-') as td:
    tmp = Path(td)
    shutil.copyfile(page,tmp/name)
    sources = [f for f in root.iterdir() if f.is_file() and f.suffix in {'.js','.mjs','.md','.csv','.json','.py','.txt'}]
    for folder in ('src','data','phone'):
        sources += [f for f in (root/folder).rglob('*') if f.is_file() and f.name!='.DS_Store' and '__pycache__' not in f.parts]
    with ZipFile(tmp/bundle.name,'x',compression=ZIP_DEFLATED) as z:
        for f in sorted(sources):
            z.write(f, f.relative_to(root))
    with ZipFile(tmp/bundle.name) as z:
        if z.testzip(): raise RuntimeError('源码压缩包校验失败')
    if target.exists() and target.read_bytes()!=page.read_bytes():
        # Snapshot the last published release before the atomic swap.
        history = out/'历史版本'/'主文件备份'
        history.mkdir(parents=True,exist_ok=True)
        stamp = datetime.datetime.now().strftime('%Y%m%d-%H%M%S-%f')
        with ZipFile(history/(stamp+'.zip'),'x',compression=ZIP_DEFLATED) as z:
            z.write(target,name)
            if bundle.exists(): z.write(bundle,bundle.name)
    for f in (root/'README.md',root/'MAINTENANCE.md',root/'验证记录.txt',*root.glob('*校绘.md'),*root.glob('*.csv')):
        if f.exists():
            shutil.copyfile(f,tmp/f.name)
            os.replace(tmp/f.name,docs/f.name)
    os.replace(tmp/bundle.name,bundle)
    os.replace(tmp/name,target)
if page.read_bytes()!=target.read_bytes(): raise RuntimeError('发布后内容不一致')
print('已更新',target)
