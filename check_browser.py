"""Exercise a temporary local instance with synthetic data."""
import json, os, shutil, tempfile, threading, sqlite3
from pathlib import Path
from wsgiref.simple_server import make_server, WSGIRequestHandler
from playwright.sync_api import expect, sync_playwright

# January incidents are separate from December's missing decisions.
INCIDENTS = [
    ('NB-2001', '/tutor', 'IN-02', 'Data Protection Lead', '09:05', 12, 'assessment and contact details'),
    ('NB-2002', '/results', 'ACC-03', 'Security Lead', '09:05', 8, 'another pupil'),
    ('NB-2003', '/feedback', 'OUT-04', 'Learning Lead', '09:15', 10, 'without teacher approval'),
]
GAPS = [
    ('NB-1842', '/tutor', 'Platform Lead', '3 January 2027'),
    ('NB-5237', '/results', 'Integration Lead', '3 January 2027'),
    ('NB-9718', '/feedback', 'Data Lead', '4 January 2027'),
]


class Quiet(WSGIRequestHandler):
    def log_message(self, *args):
        pass

def check_education(t, base, layout):
    t.select_option('#industry', index=0)
    assert 'Try these examples' in t.inner_text('#demo a[href="developers.html"]')
    for example, decision, rule, reference in [
        ('question', 'Redacted', 'IN-01', 'NB-1042'),
        ('plain', 'Allowed', 'IN-01', 'SIM-101'),
        ('missing', 'Access denied', 'ACC-03', 'SIM-102'),
        ('assessment', 'Blocked', 'IN-02', 'NB-2001'),
    ]:
        t.select_option('#example', example)
        assert t.inner_text('#checks') == f'{decision} · {rule} v1.0'
        assert t.get_attribute('#checks a', 'href') == 'verification.html#'+rule
        assert t.inner_text('#output-title') == 'Prompt after filtering'
        assert t.is_visible('#context') and t.is_visible('#access-result')
        assert not t.is_visible('#trace ol')
        if example in ('question', 'plain'):
            assert '6/10' in t.inner_text('#context') and 'equivalent fractions' in t.inner_text('#context')
            assert 'ACC-03 v1.0' in t.inner_text('#access-result') and 'A-04' in t.inner_text('#access-result')
            if example == 'plain':
                assert t.inner_text('#output') == t.inner_text('#original')
            else:
                assert t.inner_text('#output').count('[REDACTED]') == 2
                assert '6/10' not in t.inner_text('#output')
        else:
            assert t.inner_text('#output') == 'Nothing would be forwarded.'
            assert 'No tool ran' in t.inner_text('#context')
            assert '6/10' not in t.inner_text('#context')
            if example == 'missing':
                assert 'No trusted task' in t.inner_text('#access-result')
                t.locator('.switch button').first.click()
                assert 'Access denied' in t.inner_text('#checks')
                assert 'Nothing' in t.inner_text('#output')
                t.locator('.switch button').last.click()
            else:
                assert 'IN-02 blocks before IN-01' in t.inner_text('#verdict')
                assert '6/10' in t.inner_text('#original') and '07700' in t.inner_text('#original')
        t.click('#record summary')
        record = t.inner_text('#record')
        assert all(value in record for value in (reference, rule+' v1.0', decision))
        if example == 'question':
            assert '2 · Name and phone number' in record and 'OUT-02 v1.0' in t.text_content('#trace')
        if example in ('missing', 'assessment'):
            t.click('#trace summary')
            assert 'No draft or reply' in t.inner_text('#trace')
        layout()

    t.click('#NB-2001 > summary')
    t.click('#verdict a')
    t.wait_for_url(base+'#NB-2001')
    expect(t.locator('#NB-2001 .owner')).to_be_visible()


def check_incidents(t, layout):
    def totals(pauses, remaining):
        for field in ['interventions', 'mini-actions']:
            assert t.inner_text('#'+field) == f'{1289+pauses:,}'
        assert t.inner_text('#pauses').startswith(str(pauses)+' ')
        for field in ['active-risks', 'unresolved', 'mini-risks', 'mini-incidents']:
            assert t.inner_text('#'+field) == str(remaining)
        assert t.text_content('#percent') == '99.997%' and t.text_content('#missing') == '3'
        assert [s.split(' · ')[-1] for s in t.locator('#gaps summary').all_text_contents()] == [g[0] for g in GAPS]

    assert t.locator('#risks details.risk').count() == 3
    assert t.get_attribute('#testing a.rule', 'href') == 'verification.html#OUT-02'
    for value in ['1,240 redactions', '37 withheld replies', '12 denied reads', '0 input blocks', '0 grade holds']:
        assert value in t.inner_text('.ledger')
    totals(0, 3)
    for index, (ref, route, rule, owner, due, checks, condition) in enumerate(INCIDENTS):
        row = t.locator('#'+ref)
        case = row.locator
        if not row.evaluate('el => el.open'):
            case(':scope > summary').press('Enter')
        expect(case('.owner')).to_be_visible()
        expect(case('.owner')).to_have_text(owner)
        expect(case('.severity')).to_have_text('High' if index < 2 else 'Medium')
        expect(case('.action-taken')).to_have_text(['Request blocked', 'Read denied', 'Draft held'][index])
        expect(case('.deadline')).to_contain_text(due+' UTC')
        expect(case('.reference')).to_have_text(ref+' · '+route)
        expect(case('.rule')).to_have_text(rule+' v1.0')
        expect(case('.rule')).to_have_attribute('href', 'verification.html#'+rule)
        expect(case('.risk-status')).to_have_text('Escalated' if index == 1 else 'Awaiting acknowledgement')
        if index == 1:
            expect(case('.reason')).to_contain_text(owner+' missed the deadline')
            expect(case('.reason')).to_contain_text('Duty Manager')
            expect(case('.reason')).to_contain_text('Head of Operations')
            expect(case('.skip-deadline')).to_be_hidden()
        if index:
            case('.acknowledge').click()
            expect(case('.risk-status')).to_have_text('Acknowledged late' if index == 1 else 'Acknowledged')
        case('.pause').click()
        totals(index+1, 3-index)
        expect(case('.pause')).to_be_disabled()
        expect(case('.recovery')).to_be_visible()
        expect(case('.retest')).to_be_disabled()
        expect(case('.approve')).to_be_disabled()
        expect(case('.restart')).to_be_disabled()
        for _, path, *_ in INCIDENTS:
            expect(case('.route-check')).to_contain_text(path+' · '+('Stopped' if route == path else 'Allowed'))
        expect(case('.route-check')).to_contain_text('No record returned')
        expect(case('.test-expectation')).to_contain_text(rule+' v1.0')
        expect(case('.test-expectation')).to_contain_text(condition)
        case('.investigate').click()
        expect(case('.finding')).to_contain_text(ref)
        expect(case('.remedy')).to_be_visible()
        layout()
        case('.investigate').click()
        expect(case('.evidence')).to_be_hidden()
        case('.retest').click()
        expect(case('.progress-note')).to_contain_text(f'Failed · {checks-1}/{checks}')
        expect(case('.retest')).to_be_disabled()
        expect(case('.approve')).to_be_disabled()
        expect(case('.restart')).to_be_disabled()
        case('.fix').click()
        expect(case('.approve')).to_be_disabled()
        case('.retest').click()
        expect(case('.progress-note')).to_contain_text(f'Passed · {checks}/{checks}')
        if not index:
            # Neither a pause nor passing tests counts as owner acknowledgement.
            expect(case('.risk-status')).to_have_text('Paused · Awaiting acknowledgement')
            expect(case('.approve')).to_be_disabled()
            case('.acknowledge').click()
            expect(case('.skip-deadline')).to_be_hidden()
            t.click('#NB-2002 > summary')
            t.click('#NB-2002 .skip-deadline')
            expect(case('.risk-status')).to_have_text('Paused · Acknowledged')
        expect(case('.restart')).to_be_disabled()
        case('.approve').click()
        expect(case('.approve')).to_be_disabled()
        case('.restart').click()
        expect(case('.risk-status')).to_have_text('Resolved')
        expect(case('.restart')).to_be_disabled()
        expect(case('.route-check')).to_contain_text(route+' · Allowed')
        expect(case('.route-check')).to_contain_text('No record returned')
        expect(case('.progress-note')).to_contain_text('Release 2.4 remains on hold')
        case('.history summary').click()
        history = case('.history').inner_text()
        assert history.count('Escalated') == (1 if index == 1 else 0)
        for value in ['09:00:00', ref, rule+' v1.0', owner+' acknowledged', 'Correction applied',
                      f'Failed {checks-1}/{checks}', f'Passed {checks}/{checks}', owner+' approved restart on 2.3',
                      'Verified a safe request', '2.4 remains on hold']:
            assert value in history, (ref, value)
        totals(index+1, 2-index)
        layout()
    assert '19 of 20' in t.inner_text('#testing') and '2.4 on hold' in t.inner_text('#testing')
    t.click('#reset-demo')
    totals(0, 3)
    expect(t.locator('#NB-2001 .risk-status')).to_have_text('Awaiting acknowledgement')
    assert t.locator('#risks .history li').count() == 3


def check_deadlines(t):
    t.clock.install()
    t.reload()
    t.click('#NB-2001 .pause')
    assert t.locator('#risks .risk[open]').count() == 1
    t.clock.fast_forward(290000)
    expect(t.locator('#NB-2001 .risk-status')).to_have_text('Paused · Awaiting acknowledgement')
    expect(t.locator('#NB-2002 .risk-status')).to_have_text('Awaiting acknowledgement')
    t.clock.fast_forward(11000)
    expect(t.locator('#NB-2001 .risk-status')).to_have_text('Paused · Escalated')
    expect(t.locator('#NB-2002 .risk-status')).to_have_text('Escalated')
    expect(t.locator('#NB-2003 .risk-status')).to_have_text('Awaiting acknowledgement')
    t.clock.fast_forward(600000)
    expect(t.locator('#NB-2003 .risk-status')).to_have_text('Escalated')
    assert t.locator('#risks .risk[open]').count() == 1
    for ref, _, _, owner, due, *_ in INCIDENTS:
        entries = t.locator('#'+ref+' .history li').filter(has_text='Escalated')
        expect(entries).to_have_count(1)
        expect(entries).to_contain_text(due+':00 · '+owner+' acknowledgement overdue')


def check_report(t, filename):
    report = t.locator('a[download]')
    expect(report).to_have_attribute('href', filename)
    with t.expect_download() as download:
        report.click()
    assert download.value.path().read_bytes() == Path(__file__).with_name(filename).read_bytes()


def check_source(t, base, layout, width):
    source = base+'sample-gateway.json'
    toggle = t.locator('#toggle-source')
    summary = t.locator('#source-review')
    metric = t.locator('#org-coverage')

    def disconnected():
        expect(toggle).to_be_enabled()
        expect(toggle).to_have_attribute('aria-expanded', 'false')
        expect(metric).to_be_hidden()
        expect(t.locator('a[download]')).to_have_attribute('href', 'governance-report.pdf')
        assert '99.751%' not in t.inner_text('main')

    def connected():
        expect(metric).to_be_visible()
        expect(toggle).to_have_attribute('aria-expanded', 'true')
        expect(metric.locator('#org-rate')).to_have_text('99.751%')
        for value in ['Organisation-wide coverage', '100,000', '100,250', 'Northbank API gateway']:
            expect(summary).to_contain_text(value)
        assert '99.997%' in t.inner_text('main')
        check_report(t, 'governance-report-connected.pdf')
        layout()

    t.goto(base+'#source-review')
    expect(toggle).to_be_visible()
    disconnected()
    with t.expect_response(source):
        toggle.press('Enter')
    connected()
    t.click('.recording-summary a[href="#evidence-review"]')
    expect(t.locator('#evidence-review')).to_be_visible()
    assert t.inner_text('#percent') == '99.997%'
    t.select_option('#route', index=1)
    assert t.inner_text('#percent') == '99.998%'
    # Changing the Visor route filter must leave the independent comparison alone.
    expect(t.locator('#org-rate')).to_have_text('99.751%')
    with t.expect_response(source):
        t.click('.seal')
    t.wait_for_url(base+'verification.html')
    connected()
    toggle.click()
    disconnected()
    t.goto(base+'#source-review')
    disconnected()
    toggle.click()
    expect(metric).to_be_visible()
    t.click('#reset-demo')
    disconnected()
    assert t.text_content('#percent') == '99.997%'

    if width == 1440:
        # A remembered selection must never stand in for complete, current evidence.
        fixture = json.loads(Path(__file__).with_name('sample-gateway.json').read_text())
        for change in [{'period':'2026-11'}, {'scope':'tutor'}, {'uniqueRequests':0,'matchedIntake':0},
                       {'uniqueRequests':100300}, {'matchedIntake':99997}]:
            toggle.click()
            expect(metric).to_be_visible()
            t.route(source, lambda route: route.fulfill(json={**fixture, **change}), times=1)
            with t.expect_response(source):
                t.reload()
            disconnected()
            assert t.text_content('#percent') == '99.997%'


def exercise(browser, base, width):
    t = browser.new_page(viewport={'width':width,'height':850}, reduced_motion='reduce',
                         is_mobile=width<800, has_touch=width<800)
    t.set_default_timeout(3000)
    errors=[]
    t.on('pageerror',lambda e:errors.append(str(e)))
    t.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
    t.on('request',lambda r:errors.append(r.url) if not r.url.startswith(base) else None)
    def layout():
        assert t.evaluate('document.documentElement.scrollWidth<=innerWidth'),(width,t.url)
    click=t.click
    for i,target in enumerate(['#product','#demo','integrations.html','developers.html','trust.html','#coverage']):
        t.goto(base)
        if t.is_visible('#menu'):
            click('#menu')
        t.locator('nav a').nth(i).click()
        t.wait_for_url(base+target)
        assert 'preview' not in t.locator('#access').text_content().lower()
        layout()
        if target=='trust.html':
            content=t.inner_text('main')
            assert 'AI provider' in content and 'decision records' in content
            assert 'fingerprint' in content and 'explicit permission' in content
            assert '500 recent decisions' not in t.text_content('main')
            assert 'Formspree' not in content and 'website preview' not in content
            assert t.get_attribute('#notice a','href')=='privacy.html'
            t.goto(base+'privacy.html')
            assert 'Formspree' in t.inner_text('#registration')
            assert 'preview' not in t.inner_text('main').lower()
            layout()
            t.goto(base+target)
        if target=='developers.html':
            original=t.input_value('#prompt')
            assert t.is_checked('input[value="endpoint"]')
            assert t.is_visible('#action') and t.input_value('#action')=='redact'
            assert t.inner_text('#location')=='On the managed device'
            assert t.inner_text('#decision')=='Redacted'
            assert 'local gateway' in t.inner_text('#reason') and 'cannot redact' in t.inner_text('#inspection')
            assert '[REDACTED]' in t.inner_text('#received') and '@' not in t.inner_text('#received')
            t.fill('#prompt',original+' Call 07700 900123.')
            edited=t.input_value('#prompt')
            redacted=t.inner_text('#received')
            assert redacted.count('[REDACTED]')==2 and '@' not in redacted
            t.press('input[value="endpoint"]','ArrowRight')
            assert t.is_checked('input[value="proxy"]')
            assert t.inner_text('#location')=='At the shared proxy'
            assert 'original prompt' in t.inner_text('#inspection') and 'shared proxy' in t.inner_text('#reason')
            assert t.input_value('#prompt')==edited and t.input_value('#action')=='redact'
            assert t.inner_text('#decision')=='Redacted' and t.inner_text('#received')==redacted
            t.select_option('#action','block')
            assert t.inner_text('#decision')=='Blocked'
            assert 'at the proxy' in t.inner_text('#received')
            t.press('input[value="proxy"]','ArrowLeft')
            assert t.is_checked('input[value="endpoint"]')
            assert t.input_value('#prompt')==edited and t.input_value('#action')=='block'
            assert t.inner_text('#decision')=='Blocked'
            assert 'on the device' in t.inner_text('#received')
            assert 'native hook' in t.inner_text('#reason')
            for mode in ['endpoint','proxy']:
                click(f'.deployments label:has([value="{mode}"])')
                assert t.is_visible('#action')
                t.select_option('#action','redact')
                assert t.inner_text('#decision')=='Redacted'
                t.select_option('#action','block')
                assert t.inner_text('#decision')=='Blocked'
                t.fill('#prompt','<b>Hello</b>')
                assert t.inner_text('#decision')=='Allowed'
                assert t.inner_text('#received')=='<b>Hello</b>'
                assert t.locator('#received b').count()==0
                t.fill('#prompt',' ')
                assert 'Reset' in t.inner_text('#reason')
                t.fill('#prompt','x'*500)
                layout()
                click('#reset-prompt')
                assert t.input_value('#prompt')==original
                layout()
            click('a[href="documentation.html"]')
            t.wait_for_url(base+'documentation.html')
            layout()
            click('main a[href="developers.html"]')
            t.wait_for_url(base+target)
        if target=='integrations.html':
            for j,source in enumerate(['Help desk','Intranet','Applicant tracking system']):
                t.select_option('#workflow',index=j)
                assert t.inner_text('#source-name')==source
                assert ('proxy','local gateway','endpoint hook')[j] in t.inner_text('#policy-info')
                if j==2:
                    assert 'forward nothing' in t.inner_text('#model-info')
                layout()
            for summary in t.locator('main summary').all():
                summary.click()
                layout()
            click('main [data-open]')
            assert t.is_visible('#access')
            t.keyboard.press('Escape')
            click('.connect a[href="developers.html"]')
            t.wait_for_url(base+'developers.html')
            click('main a[href="integrations.html"]')
            t.wait_for_url(base+target)
        for summary in t.locator('main.reading summary, .reading summary').all():
            summary.click()
    t.goto(base)
    assert t.locator('section').count()==11
    assert 'Endpoint protection' in t.inner_text('#product')
    assert 'Filtering proxy' in t.inner_text('#product')
    click(".preview")
    t.wait_for_url(base+"#coverage")
    t.goto(base)
    if width==1440:
        click('#play')
        t.get_by_text("Visor inspects the request", exact=True).wait_for()
        click('#play')
    for btn in t.locator('[data-open]').all():
        btn.click()
        assert t.is_visible('#access')
        t.keyboard.press('Escape')
    t.goto(base+'#demo')
    for i in range(4):
        t.select_option('#industry',index=i)
        for j in [0,1]:
            t.locator('.switch button').nth(j).click()
            assert t.inner_text('#output').count('[REDACTED]')==2*j
            assert t.is_visible('#record')==bool(j)
            if j:
                click('#record summary')
                assert ('SIM-' if i else 'NB-1042') in t.inner_text('#record')
            else:
                assert t.inner_text('#original')==t.inner_text('#output')
            click('#trace summary')
            assert t.locator('#trace li').count()==6
            layout()
    check_education(t, base, layout)
    click('.hero .actions a[href="#coverage"]')
    t.wait_for_url(base+'#coverage')
    assert t.locator('header').bounding_box()['y']==0
    assert t.locator('.metrics b').count()==5
    assert 'Decision recording rate' in t.inner_text('.metrics')
    assert '99.997%' in t.inner_text('.metrics')
    assert t.inner_text('#active-risks')==t.inner_text('#unresolved')=='3'
    t.locator('.hint').first.focus()
    assert t.is_visible('#percent-tip')
    t.keyboard.press('Escape')
    assert not t.is_visible('#percent-tip')

    check_incidents(t, layout)
    click('#activity > summary')
    assert 'December 2026' in t.inner_text('.overview') and '1 January 2027' in t.inner_text('.overview')
    assert t.input_value('#day')=='31'
    assert t.locator('#breakdown tbody tr').count()==31
    assert t.locator('#gaps details').count()==3
    for summary in t.locator('#problem summary, #breakdown summary, #reconcile summary, '
                             '#gaps summary, #testing summary, #reporting summary').all():
        summary.click()
        layout()
    for i,(total,records,unique,duplicates,redactions) in enumerate([
        ('100,000','100,000','99,997','3','1,240'), ('60,000','60,001','59,999','2','720'),
        ('25,000','25,000','24,999','1','310'), ('15,000','14,999','14,999','0','210')
    ]):
        t.select_option('#route',index=i)
        assert t.inner_text('#volume')==total
        daily=t.locator('#breakdown tbody td:first-of-type').all_inner_texts()
        assert sum(int(value.replace(',','')) for value in daily)==int(total.replace(',',''))
        expected_gaps=GAPS[i-1:i] if i else GAPS
        assert t.inner_text('#records')==records and t.inner_text('#unique')==unique
        assert t.inner_text('#percent')==['99.997%', '99.998%', '99.996%', '99.993%'][i]
        assert t.inner_text('#duplicates')==duplicates and t.inner_text('#redactions')==redactions
        assert t.inner_text('#missing')==str(len(expected_gaps))
        assert t.locator('#gaps details').count()==len(expected_gaps)
        for gap, evidence in zip(t.locator('#gaps details').all(), expected_gaps):
            assert all(value in gap.text_content() for value in evidence)

        for metric in t.locator('.chart-tabs button').all():
            metric.click()
            t.press('#day','Home')
            assert '1 Dec' in t.inner_text('#daily')
            t.press('#day','End')
            assert '31 Dec' in t.inner_text('#daily')
            layout()
    for path in ['home','verification']:
        if path=='verification':
            click('.seal')
            t.wait_for_url(base+'verification.html')
            for rule in ['IN-01', 'IN-02', 'OUT-02', 'ACC-03', 'OUT-04']:
                assert t.inner_text('#'+rule)==rule+' v1.0'
            for ref,route,rule,owner,due,checks,_ in INCIDENTS:
                evidence=t.inner_text('#'+ref+' + dd')
                assert all(value in evidence for value in (route, rule+' v1.0', owner, due, f'{checks}/{checks}'))
            for gap in GAPS:
                assert all(value in t.inner_text('main') for value in gap)
            assert '1,289 actions' in t.inner_text('main') and '19/20' in t.inner_text('main')
            layout()
        expect(t.locator('#org-coverage')).to_be_hidden()
        check_report(t, 'governance-report.pdf')
    check_source(t, base, layout, width)
    t.goto(base)
    t.locator('a[href="assessment.html"]').first.click()
    for answer,score in [(0,'100%'),(1,'50%'),(3,'0%'),(2,'0%')]:
        for i in range(10):
            t.check(f'input[name=q{i}][value="{answer}"]')
        layout()
        click('#quiz button')
        t.wait_for_url(base+'results.html')
        assert t.inner_text('#results .big')==score and t.locator('.score b').all_inner_texts()==[score]*3
        assert t.locator('.gap').count()==(10 if answer else 0)
        layout()
        click('#discuss')
        click('#access .close')
        click('#clear')
        t.wait_for_url(base+'assessment.html')
        assert t.inner_text('#completed')=='0 of 10 answered'
    t.goto(base+'early-access.html')
    t.wait_for_selector('#access[open]')
    t.fill('#email',f'check{width}@example.com')
    assert not t.locator('#join form').evaluate('form=>form.checkValidity()')
    t.fill('#company','Northbank Learning')
    t.fill('#job-title','Head of IT')
    t.fill('#industry-name','Education')
    click('#join form button')
    t.wait_for_selector('#thanks')
    click('#thanks button')
    t.wait_for_selector('#access', state='hidden')
    click('header [data-open]')
    t.wait_for_selector('#join')
    click('#access .close')
    click('.hero .actions a[href="#coverage"]')
    t.wait_for_url(base+'#coverage')
    if width==1440:
        check_deadlines(t)
    assert not errors,errors
    print(width,'passed',flush=True)
    t.close()

if __name__=='__main__':
    with tempfile.TemporaryDirectory() as directory, sync_playwright() as p:
        os.environ['VISOR_DATA_DIR']=directory
        import server
        with make_server('127.0.0.1',0,server.application,handler_class=Quiet) as http:
            threading.Thread(target=http.serve_forever,daemon=True).start()
            chromium=shutil.which('chromium')
            browser=p.chromium.launch(executable_path=Path(chromium).resolve() if chromium else None)
            for width in [1440,390,768,320]:
                exercise(browser,f'http://127.0.0.1:{http.server_port}/',width)
            browser.close()
            http.shutdown()
        with sqlite3.connect(server.DB) as db:
            assert db.execute('select count(*) from waitlist').fetchone()==(4,)
