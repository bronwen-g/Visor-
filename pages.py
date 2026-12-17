"""Build the GitHub Pages site with the hosted Formspree waitlist."""
from pathlib import Path
from shutil import copyfile

out = Path('_site')
out.mkdir(exist_ok=True)
for name in ['app.js', 'playground.js', 'product.js', 'visor.svg', 'style.css',
             'governance-report.pdf', 'landscape.webp']:
    copyfile(name, out / name)
copyfile('formspree.js', out / 'formspree.js')
for name in ['index', 'assessment', 'results', 'developers', 'documentation',
             'integrations', 'verification', 'trust', 'early-access']:
    page = Path(name + '.html')
    html = page.read_text().replace('<head>', '<head><meta name="robots" content="noindex,nofollow">')
    html = html.replace('src="signup.js"', 'src="formspree.js"')
    html = html.replace('action="./signup"', 'action="https://formspree.io/f/xwlbneqr"')
    html = html.replace('<div class="wait-fields">',
                        '<input type="text" name="_gotcha" hidden tabindex="-1" autocomplete="off">\n<div class="wait-fields">')
    html = html.replace('This private preview saves your details locally. No automated emails are sent.',
                        'By joining, you agree to receive Visor product updates and testing invitations. '
                        'Formspree processes your details. <a href="trust.html#waitlist"><u>Waitlist privacy</u></a>')
    html = html.replace('Your registration is saved in this private preview.', 'We’ve received your details.')
    if name != 'early-access':
        assert 'action="https://formspree.io/f/xwlbneqr"' in html and 'src="formspree.js"' in html
    if name == 'trust':
        html = html.replace('private website preview', 'GitHub Pages preview')
        lines = html.splitlines()
        for i, line in enumerate(lines):
            for title, description in {
                'Data processing': 'The examples run in your browser. Assessment answers stay in tab storage. Joining the waitlist sends your work email, company name, job title and industry to Formspree so Visor can contact you about product updates and testing invitations. The assessment and playground are separate and their contents are never included.',
                'Data retention': 'Clear results to remove your assessment answers. Formspree stores waitlist submissions. To leave the list or request deletion, reply to a Visor update.',
                'Encryption and access controls': 'The waitlist uses HTTPS. The website accepts submissions without providing public access to the list.',
                'Infrastructure and subprocessors': 'GitHub Pages hosts this website. Formspree handles registrations. See the <a href="https://formspree.io/legal/privacy-policy/"><u>Formspree privacy policy</u></a>.',
                'Security testing': 'The website validates form fields and includes a hidden field to deter automated submissions. No independent security assessment is claimed.'
            }.items():
                if '<summary>' + title + '</summary>' in line:
                    lines[i] = line.split('<p>')[0] + '<p>' + description + '</p></details>'
        html = '\n'.join(lines).replace('<details><summary>Data processing', '<details open id="waitlist"><summary>Data processing')
    assert './signup"' not in html and 'ChatGPT Cloud' not in html
    (out / page).write_text(html)
