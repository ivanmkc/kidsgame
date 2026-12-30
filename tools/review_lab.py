"""Build a portable reviewer lab after Git LFS checkout. Never rewrites game assets."""
import base64
import json
import mimetypes
from pathlib import Path
import sys
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
ART = ROOT / 'assets/game'


def validate(manifest):
    for group, items, key in [('diff', 'pool', 'patch'), ('hidden', 'targets', 'thumb')]:
        count = 0
        for scene in manifest[group]:
            if group == 'diff':
                with Image.open(ART / scene['image']) as base:
                    if base.size != (scene['w'], scene['h']):
                        raise ValueError(scene['image'])
                    base.verify()
            for target in scene[items]:
                x, y, w, h = (target[k] for k in ('x', 'y', 'w', 'h'))
                if min(x, y) < 0 or min(w, h) <= 0 or x+w > scene['w'] or y+h > scene['h']:
                    raise ValueError(target)
                with Image.open(ART / target[key]) as im:
                    if group == 'diff' and im.size != (w, h):
                        raise ValueError(target)
                    im.verify()
                count += 1
        print(f"{count} {group} targets verified")


def url(path):
    mime = mimetypes.guess_type(path)[0]
    body = path.read_bytes()
    if body.startswith(b'version https://git-lfs'):
        raise ValueError(f'Fetch {path} with Git LFS')
    return f'data:{mime};base64,' + base64.b64encode(body).decode()


if __name__ == '__main__':
    manifest = json.loads((ROOT / 'src/assets/manifest.json').read_text())
    validate(manifest)
    doc = Path(__file__).with_suffix('.html').read_text()
    scene = next(s for s in manifest['diff'] if s['id'] == 'unicorn')
    patch = next(t for t in scene['pool'] if t['name'] == 'pink butterfly')
    nodes = next(s for s in manifest['stories'] if s['id'] == 'acorn')['nodes']
    choice = nodes['a']['choices'][0]
    doc = doc.replace('/*region*/null', json.dumps(patch))
    for tag, file in {
        'base': ART / scene['image'], 'patch': ART / patch['patch'],
        'clip': ROOT / 'public' / choice['video'], 'still': ART / nodes[choice['next']]['image'],
        'fish': ART / 'spotit/fish_shadow.png', 'butterfly': ART / 'spotit/butterfly_shadow.png',
    }.items():
        doc = doc.replace('@'+tag+'@', url(file))
    Path(sys.argv[1]).write_text(doc)
    if len(sys.argv) > 2:
        from html import escape
        from zipfile import ZIP_DEFLATED, ZipFile
        template = Path(__file__).with_name("scene_review.html").read_text()
        index = ['<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1">',
                 '<title>Scene review</title><style>body{margin:5%;font:18px/1.6 system-ui;color:#16374a}',
                 'a{display:inline-block;padding:10px;margin:5px;color:white;background:#186768;border-radius:8px}</style>',
                 '<h1>Kids Game Box · Scene review</h1><p>Open a scene. Items appear in random order. '
                 'Save observations before changing scenes. No data leaves this device.</p>']
        with ZipFile(sys.argv[2], 'w', compression=ZIP_DEFLATED) as archive:
            for group, title, items, key in [('diff', 'Differences', 'pool', 'patch'),
                                             ('hidden', 'Hidden objects', 'targets', 'thumb')]:
                index.append(f'<h2>{title}</h2>')
                for scene in manifest[group]:
                    filename = group + '-' + scene['id'] + '.html'
                    with Image.open(ART / scene['image']) as base:
                        if base.size != (scene['w'], scene['h']):
                            raise ValueError(scene['image'])
                    scene['image'] = url(ART / scene['image'])
                    for item in scene[items]:
                        item[key] = url(ART / item[key])
                    payload = json.dumps(scene).replace('<', r'\u003c')
                    archive.writestr(filename, template.replace('/*scene*/null', payload))
                    index.append(f'<a href="{filename}">{escape(scene["name"])} · {len(scene[items])}</a>')
            archive.writestr('index.html', ''.join(index))
