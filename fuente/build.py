import base64, pathlib, re, sys
S = pathlib.Path(__file__).parent / 'src'
F = pathlib.Path('/tmp/f/node_modules/@fontsource')
fonts = [('Syne', 700, 'syne/files/syne-latin-700-normal.woff2'), ('Syne', 800, 'syne/files/syne-latin-800-normal.woff2'),
         ('DM Sans', 400, 'dm-sans/files/dm-sans-latin-400-normal.woff2'), ('DM Sans', 500, 'dm-sans/files/dm-sans-latin-500-normal.woff2'),
         ('DM Sans', 600, 'dm-sans/files/dm-sans-latin-600-normal.woff2'), ('DM Sans', 700, 'dm-sans/files/dm-sans-latin-700-normal.woff2'),
         ('DM Mono', 500, 'dm-mono/files/dm-mono-latin-500-normal.woff2')]
fcss = ''.join("@font-face{font-family:'%s';font-weight:%d;font-style:normal;font-display:swap;src:url(data:font/woff2;base64,%s) format('woff2')}\n" % (n, w, base64.b64encode((F / p).read_bytes()).decode()) for n, w, p in fonts)
js = '\n'.join((S / f).read_text() for f in ['migr.js', 'fiscal.js', 'boja_data.js', 'escritorio.js', 'core.js', 'ui.js', 'views1.js', 'views2.js', 'views3.js', 'main.js'])
assert '</script' not in js.lower()
html = (S / 'index.html').read_text()
for k, v in [('FONTS', fcss), ('CSS', (S / 'style.css').read_text()), ('JSZIP', (S / 'jszip.min.js').read_text()), ('JS', js)]:
    html = html.replace('/*@@%s@@*/' % k, v)
out = pathlib.Path(__file__).parent / 'build' / 'appFactyGestión.html'
out.write_text(html, encoding='utf-8')
print(out, round(out.stat().st_size / 1024), 'KB')
