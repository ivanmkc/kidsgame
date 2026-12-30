"""Make a self-contained listen-and-rate page from current localized game prompts."""
import base64
import json
from pathlib import Path
import re
import subprocess
import sys

from gen_voice import VOICE_DIR, music_inventory


def render(destination: Path):
    rows = music_inventory()
    for item in rows:
        if not item['clip']:
            continue
        path = VOICE_DIR / item['clip']
        result = subprocess.run(
            ['ffmpeg', '-hide_banner', '-i', str(path), '-af', 'volumedetect', '-f', 'null', '-'],
            capture_output=True, text=True, check=True,
        )
        item['duration'] = re.search(r'Duration: 00:00:([\d.]+)', result.stderr)[1]
        item['peak'] = re.search(r'max_volume: ([0-9.-]+)', result.stderr)[1]
        item['audio'] = 'data:audio/mpeg;base64,' + base64.b64encode(path.read_bytes()).decode()
    data = json.dumps(rows).replace('<', r'\u003c')
    template = Path(__file__).with_suffix('.html').read_text()
    destination.write_text(template.replace('/*rows*/null', data))


if __name__ == '__main__':
    render(Path(sys.argv[1]))
