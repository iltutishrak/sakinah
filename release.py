"""Build a portable source archive containing only public project files."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED

root = Path(__file__).resolve().parent
output = root / 'dist/sakinah.zip'
sources = ['README.md', 'LICENSE', 'PRAYER-METHODS.md', 'release.py', 'tests/core.cjs', 'tests/browser.cjs', 'tests/interaction.cjs']
sources += ['push/' + name for name in ['README.md', 'key.mjs', 'package.json', 'pnpm-lock.yaml', 'worker.mjs', 'worker.test.mjs', 'wrangler.jsonc']]
static_types = {'.js', '.css', '.html', '.svg', '.jpg', '.woff2', '.png', '.txt', '.webmanifest'}
assets = sorted(p for p in (root / 'dist').rglob('*')
                if p.is_file() and p.suffix in static_types and not p.is_symlink()
                and not any(part.startswith('.') for part in p.relative_to(root).parts))
with ZipFile(output, 'w', ZIP_DEFLATED, compresslevel=8) as archive:
    for item in [root / name for name in sources] + assets:
        archive.write(item, 'Sakinah/' + item.relative_to(root).as_posix())
with ZipFile(output) as archive:
    assert archive.testzip() is None
    print(len(archive.infolist()), 'files in', output.name, output.stat().st_size, 'bytes')
