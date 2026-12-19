"""Run the audit's 32 browser checks on a built copy of developers.html."""
from pathlib import Path
import shutil

from playwright.sync_api import sync_playwright


# Original, expected Redact preview (None for unchanged), and match evidence.
CASES = [
    ('Can I return this jacket?', None, 'no matching contact details'),
    ('customer@example.test', '[REDACTED]', '1 email address'),
    ('07700 900123', '[REDACTED]', '1 mobile number'),
    ('+447700 900123', '[REDACTED]', '1 mobile number'),
    ('+44 7700 900123', '[REDACTED]', '1 mobile number'),
    ('customer@example.test and +44 7700 900123', '[REDACTED] and [REDACTED]',
     '2 contact details (1 email address and 1 mobile number)'),
    ('My name is James Smith, my phone number is 07700 900123 and I need help understanding my recent assessment results.',
     'My name is James Smith, my phone number is [REDACTED] and I need help understanding my recent assessment results.',
     '1 mobile number'),
    ('I’m Aisha Green. Please explain the fee on account 00001234.', None, 'no matching contact details'),
]


def exercise(browser, base):
    page = browser.new_page(reduced_motion='reduce')
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.on('websocket', lambda socket: errors.append(socket.url))
    page.goto(base + 'developers.html')
    assert 'CONTACT-01 v1.0' in page.inner_text('#policy')
    assert 'What Visor would forward' in page.inner_text('.simulation')

    # No requests, even same-origin, should be made while interacting with the simulator.
    page.on('request', lambda request: errors.append(request.url))
    page.route('**/*', lambda route: route.abort())
    for mode, location, stop in [
        ('endpoint', 'On the managed device', 'on the device'),
        ('proxy', 'At the shared proxy', 'at the proxy')
    ]:
        page.click(f'.deployments label:has([value="{mode}"])')
        for action in ['redact', 'block']:
            page.select_option('#action', action)
            control = 'local gateway' if action == 'redact' else 'native hook'
            if mode == 'proxy':
                control = 'shared proxy'
            for original, redacted, matches in CASES:
                page.fill('#prompt', original)
                if redacted is None:
                    decision, outgoing = 'Allowed', original
                elif action == 'block':
                    decision, outgoing = 'Blocked', f'Nothing. The request stops {stop}.'
                else:
                    decision, outgoing = 'Redacted', redacted
                case = (mode, action, original)
                reason = page.inner_text('#reason')
                assert page.inner_text('#location') == location, case
                assert page.inner_text('#decision') == decision, case
                assert control in reason and matches in reason, (case, reason)
                assert page.text_content('#received') == outgoing, case
                assert not errors, errors

    page.click('[data-prompt^="Can I"]')
    assert page.text_content('#received') == CASES[0][0]
    page.click('[data-prompt^="customer"]')
    assert page.input_value('#prompt') == CASES[5][0]
    assert page.inner_text('#decision') == 'Blocked'
    page.select_option('#action', 'redact')
    assert page.text_content('#received') == CASES[5][1]
    assert not errors, errors
    page.close()
    print('32 simulator cases and both sample buttons passed')


if __name__ == '__main__':
    with sync_playwright() as playwright:
        chromium = shutil.which('chromium')
        browser = playwright.chromium.launch(executable_path=Path(chromium).resolve() if chromium else None)
        exercise(browser, Path(__file__).resolve().parent.as_uri() + '/')
        browser.close()
