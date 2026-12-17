"""Exercise a temporary local instance with synthetic data."""
import os, shutil, tempfile, threading, sqlite3
from pathlib import Path
from wsgiref.simple_server import make_server, WSGIRequestHandler
from playwright.sync_api import expect, sync_playwright

class Quiet(WSGIRequestHandler):
    def log_message(self, *args):
        pass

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
        layout()
        if target=='developers.html':
            t.context.grant_permissions(['clipboard-read','clipboard-write'],origin=base)
            for selector in ['#py-tab','#js-tab','#go-tab']:
                click(selector)
                original=t.input_value('#code')
                assert t.locator('#colour .literal').count()==2
                click('#copy-code')
                t.get_by_text('Copied',exact=True).wait_for()
                assert t.evaluate('navigator.clipboard.readText()')==original
                click('#run-code')
                t.get_by_text('Simulation complete').wait_for()
                assert '[REDACTED]' in t.inner_text('.simulation')
                t.fill('#code',original.replace('redact','block').replace('sam@example.com','07700 900123'))
                click('#run-code')
                t.get_by_text('Simulation complete').wait_for()
                assert 'Stopped before model access' in t.inner_text('.simulation')
                t.fill('#code',original.replace('sam@example.com','<b>Hello</b>'))
                click('#run-code')
                t.get_by_text('Simulation complete').wait_for()
                assert '<b>Hello</b>' in t.inner_text('.simulation')
                t.fill('#code','invalid')
                click('#run-code')
                assert 'Reset' in t.inner_text('#progress')
                click('#reset-code')
                assert t.input_value('#code')==original
                layout()
            t.press('#go-tab','ArrowRight')
            assert t.get_attribute('#py-tab','aria-selected')=='true'
            click('a[href="documentation.html"]')
            t.wait_for_url(base+'documentation.html')
            layout()
            click('main a[href="developers.html"]')
            t.wait_for_url(base+target)
        if target=='integrations.html':
            for j,source in enumerate(['Help desk','Intranet','Applicant tracking system']):
                t.select_option('#workflow',index=j)
                assert t.inner_text('#source-name')==source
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
                assert 'SIM-' in t.inner_text('#record')
            else:
                assert t.inner_text('#original')==t.inner_text('#output')
            click('#trace summary')
            assert t.locator('#trace li').count()==6
            layout()
    click('.hero .actions a[href="#coverage"]')
    t.wait_for_url(base+'#coverage')
    assert t.locator('header').bounding_box()['y']==0
    assert t.locator('.metrics b').count()==5
    assert t.inner_text('#interventions')=='1,290'
    assert t.inner_text('#active-risks')==t.inner_text('#unresolved')=='3'
    t.locator('.hint').first.focus()
    assert t.is_visible('#percent-tip')
    t.keyboard.press('Escape')
    assert not t.is_visible('#percent-tip')

    risks=t.locator('#risks details.risk')
    assert risks.count()==3
    incident=risks.first.locator
    expect(incident('.risk-status')).to_have_text('Awaiting acknowledgement')
    expect(incident('.severity')).to_contain_text('High')
    expect(incident('.owner')).to_contain_text('Data Protection Lead')
    for text in ['Sensitive information detected','Request blocked','5 minutes']:
        expect(risks.first).to_contain_text(text)
    incident('.investigate').click()
    expect(incident('.evidence')).to_be_visible()
    layout()
    incident('.investigate').click()
    expect(incident('.evidence')).to_be_hidden()
    incident('.skip-deadline').click()
    expect(incident('.risk-status')).to_contain_text('Escalated')
    expect(risks.first).to_contain_text('automatically')
    incident('.pause').click()
    expect(incident('.recovery')).to_be_visible()
    assert t.inner_text('#interventions')==t.inner_text('#mini-actions')=='1,291'
    expect(incident('.approve')).to_be_disabled()
    expect(incident('.restart')).to_be_disabled()
    layout()
    incident('.retest').click()
    expect(incident('.restart')).to_be_disabled()
    incident('.approve').click()
    incident('.restart').click()
    expect(incident('.risk-status')).to_have_text('Resolved')
    assert t.inner_text('#active-risks')==t.inner_text('#unresolved')=='2'
    for risk in risks.all()[1:]:
        risk.locator('summary').press('Enter')
        expect(risk.locator('.owner')).to_be_visible()
        risk.locator('.escalate').click()
        expect(risk.locator('.risk-status')).to_contain_text('Escalated')
        layout()
    click('#reset-demo')
    expect(incident('.risk-status')).to_have_text('Awaiting acknowledgement')
    assert t.inner_text('#active-risks')==t.inner_text('#unresolved')=='3'
    assert t.inner_text('#interventions')=='1,290'

    click('#activity > summary')
    assert t.locator('#breakdown tbody tr').count()==30
    assert t.locator('#gaps details').count()==3
    for summary in t.locator('#problem summary, #breakdown summary, #reconcile summary, '
                             '#gaps summary, #testing summary, #reporting summary').all():
        summary.click()
        layout()
    for i,total in enumerate(['100,000','60,000','25,000','15,000']):
        t.select_option('#route',index=i)
        assert t.inner_text('#volume')==total
        assert t.locator('#gaps details').count()==(1 if i else 3)
        for metric in t.locator('.chart-tabs button').all():
            metric.click()
            t.press('#day','Home')
            assert '1 Jun' in t.inner_text('#daily')
            t.press('#day','End')
            assert '30 Jun' in t.inner_text('#daily')
            layout()
    for path in ['home','verification']:
        if path=='verification':
            click('.seal')
            t.wait_for_url(base+'verification.html')
            layout()
        with t.expect_download() as download:
            click('a[download]')
        assert download.value.path().read_bytes()==Path(__file__).with_name('governance-report.pdf').read_bytes()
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
        # Exercise the actual deadline without using the demo's fast-forward button.
        t.clock.install()
        t.reload()
        incident('.investigate').click()
        t.clock.fast_forward(290000)
        expect(incident('.risk-status')).to_have_text('Awaiting acknowledgement')
        t.clock.fast_forward(11000)
        expect(incident('.risk-status')).to_have_text('Escalated')
    assert not errors,errors
    print(width,'passed',flush=True)
    t.close()

if __name__=='__main__':
    with tempfile.TemporaryDirectory() as directory, sync_playwright() as p:
        os.environ['VISOR_DATA_DIR']=directory
        import server
        with make_server('127.0.0.1',0,server.application,handler_class=Quiet) as http:
            threading.Thread(target=http.serve_forever,daemon=True).start()
            browser=p.chromium.launch(executable_path=shutil.which('chromium'))
            for width in [1440,390,768,320]:
                exercise(browser,f'http://127.0.0.1:{http.server_port}/',width)
            browser.close()
            http.shutdown()
        with sqlite3.connect(server.DB) as db:
            assert db.execute('select count(*) from waitlist').fetchone()==(4,)
