"""Build the GitHub Pages site with the hosted Formspree waitlist."""
from pathlib import Path
from shutil import copyfile

out = Path('_site')
out.mkdir(exist_ok=True)
for name in ['app.js', 'playground.js', 'product.js', 'visor.svg', 'style.css',
             'governance-report.pdf', 'governance-report-connected.pdf',
             'sample-gateway.json', 'landscape.webp']:
    copyfile(name, out / name)
copyfile('formspree.js', out / 'formspree.js')
for name in ['index', 'assessment', 'results', 'developers', 'documentation',
             'integrations', 'verification', 'trust', 'privacy', 'early-access']:
    page = Path(name + '.html')
    html = page.read_text().replace('<head>', '<head><meta name="robots" content="noindex,nofollow">')
    html = html.replace('src="signup.js"', 'src="formspree.js"')
    html = html.replace('action="./signup"', 'action="https://formspree.io/f/xwlbneqr"')
    html = html.replace('<div class="wait-fields">',
                        '<input type="text" name="_gotcha" hidden tabindex="-1" autocomplete="off">\n<div class="wait-fields">')
    if name != 'early-access':
        assert 'action="https://formspree.io/f/xwlbneqr"' in html and 'src="formspree.js"' in html
    assert './signup"' not in html and 'ChatGPT Cloud' not in html
    assert not any(term in html.lower() for term in ('local preview', 'private preview', 'preview server'))
    (out / page).write_text(html)
