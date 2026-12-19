from pathlib import Path

root = Path(__file__).parent
for slug, title in {
    'index':'Enterprise AI security and governance',
    'verification':'Sample verification',
    'developers':'AI policy simulator',
    'documentation':'Enterprise deployment guide',
    'integrations':'Enterprise deployment options',
    'assessment':'AI governance assessment',
    'results':'Your assessment results',
    'trust':'Trust Centre',
    'privacy':'Waitlist privacy'
}.items():
    content = (root / (slug + '.part')).read_text()
    for item in ['optic', 'badge', 'source-review']:
        content = content.replace('{{' + item + '}}', (root / (item + '.html')).read_text())
    for arrow, direction in [('→','right'),('↓','below')]:
        content = content.replace(' '+arrow, f' <svg class="arrow {direction}" aria-hidden="true"><use href="#arr"/></svg>')
    page = (root / 'layout.html').read_text().replace('PAGE_TITLE', title + ' | Visor')
    (root / (slug + '.html')).write_text(page.replace('CONTENT', content))

symbols = page.split('<defs>')[1].split('</symbol>')[0]
(root / 'visor.svg').write_text(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 150"><defs>'
    + symbols + '</symbol><use href="#v"/></svg>')
