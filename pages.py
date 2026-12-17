"""Build the GitHub Pages preview without the registration backend."""
from pathlib import Path
from shutil import copyfile

out = Path('_site')
out.mkdir(exist_ok=True)
for name in ['app.js', 'playground.js', 'product.js', 'visor.svg', 'style.css',
             'governance-report.pdf', 'landscape.webp']:
    copyfile(name, out / name)
copyfile('preview.js', out / 'signup.js')
for name in ['index', 'assessment', 'results', 'developers', 'documentation',
             'integrations', 'verification', 'trust', 'early-access']:
    page = Path(name + '.html')
    html = page.read_text().replace('<head>', '<head><meta name="robots" content="noindex,nofollow">')
    html = html.replace('method="post" action="./signup"', 'method="dialog" autocomplete="off"')
    html = html.replace('This private preview saves your details locally. No automated emails are sent.',
                        'Preview only. Use fictional details. No registration is saved or sent.')
    html = html.replace('You’re on the waitlist.', 'Waitlist preview complete.').replace(
        'Thank you for your interest in Visor. Your registration is saved in this private preview.',
        'This was a demonstration. No registration was created and no email was sent.')
    if name == 'trust':
        html = html.replace('private website preview', 'GitHub Pages preview')
        lines = html.splitlines()
        for i, line in enumerate(lines):
            for title, description in {
                'Data processing': 'The examples run in your browser. Assessment answers stay in tab storage. The waitlist form is simulated.',
                'Data retention': 'Clear results to remove your assessment answers. No waitlist details are collected.',
                'Encryption and access controls': 'This public preview uses HTTPS and has no registration database.',
                'Infrastructure and subprocessors': 'GitHub Pages hosts this static preview. Production hosting is unconfirmed.',
                'Security testing': 'The registration server was tested separately. This static preview does not include it. No independent security assessment is claimed.'
            }.items():
                if '<summary>' + title + '</summary>' in line:
                    lines[i] = line.split('<p>')[0] + '<p>' + description + '</p></details>'
        html = '\n'.join(lines)
    assert './signup"' not in html and 'ChatGPT Cloud' not in html
    (out / page).write_text(html)
