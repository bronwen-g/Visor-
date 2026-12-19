"""Regenerate the illustrative report with ReportLab."""
import os
from datetime import datetime, timezone
from pathlib import Path

from reportlab import rl_config
from reportlab.lib.colors import HexColor
from reportlab.lib.pagesizes import A4
from reportlab.pdfgen.canvas import Canvas

# Use the fictional review date for reproducible builds and binary PDF streams.
review = datetime(2027, 1, 1, 9, tzinfo=timezone.utc)
os.environ.setdefault('SOURCE_DATE_EPOCH', str(int(review.timestamp())))
rl_config.useA85 = False
file = Path(__file__).with_name('governance-report.pdf')
c = Canvas(str(file), pagesize=A4)
c.setTitle('Visor | Illustrative AI governance report | December 2026')
c.setAuthor('Visor | Fictional example')
navy = '#0d2239'
grey = '#42596e'
teal = '#006d67'
line = '#c9d8e5'
white = '#ffffff'


def box(x, y, w, h, colour):
    c.setFillColor(HexColor(colour))
    c.rect(x, A4[1] - y - h, w, h, fill=1, stroke=0)


def text(x, y, value, size=11, colour=grey, bold=False, right=552):
    font = 'Helvetica-Bold' if bold else 'Helvetica'
    assert x + c.stringWidth(value, font, size) <= right, value
    c.setFillColor(HexColor(colour))
    c.setFont(font, size)
    c.drawString(x, A4[1] - y, value)


def start(n, title, sub):
    c.bookmarkPage(str(n))
    c.addOutlineEntry(title, str(n))
    box(0, 0, A4[0], 150, navy)
    text(44, 44, 'Visor', 22, white, True)
    text(368, 42, 'PRE-LAUNCH   /   FICTIONAL DATA', 10, '#94e3d2', True)
    text(44, 96, title, 29, white, True)
    text(44, 125, 'Northbank Learning    /    ' + sub, 12, '#d4e2ee')
    box(44, 782, 507, 1, line)
    text(44, 805, 'Sample PV-2026-006    /    Illustrative only. No independent assurance.', 10)
    text(512, 805, f'0{n} / 03', 10, teal, True)


def heading(y, title):
    text(44, y, title, 17, navy, True)


def table(y, cols, headers, rows, total=False):
    """Use a common baseline and check the space available in each column."""
    box(44, y, 507, 28, '#edf4f9')
    for i, row in enumerate([headers, *rows]):
        assert len(row) == len(cols)
        bold = i == 0 or (total and i == len(rows))
        for x, edge, value in zip(cols, cols[1:] + [551], row):
            text(x, y + 18 + i * 28, value, 10 if i else 9,
                 navy if i else teal, bold, edge - 8)
        if i:
            box(44, y + 28 + i * 28, 507, .6, line)


def step(y, label, first, second):
    text(44, y, label, 11, teal, True, 162)
    text(168, y, first)
    text(168, y + 16, second)


start(1, 'AI governance report', '1 to 31 December 2026    /    Release 2.3')
for x, num, label in [(44, '99.997%', 'DECISION COVERAGE'),
                      (242, '1,289', 'INTERVENTIONS'),
                      (414, '3', 'MISSING DECISIONS')]:
    text(x, 204, num, 29, teal, True)
    text(x, 225, label, 9, grey, True)

heading(274, 'Coverage by application route')
table(292, [54, 147, 231, 309, 401, 488],
      ['ROUTE', 'EXPECTED', 'RECORDS', 'DUPLICATES', 'MATCHED', 'MISSING'], [
          ['/tutor', '60,000', '60,001', '2', '59,999', '1'],
          ['/results', '25,000', '25,000', '1', '24,999', '1'],
          ['/feedback', '15,000', '14,999', '0', '14,999', '1'],
          ['All routes', '100,000', '100,000', '3', '99,997', '3'],
      ], total=True)
text(44, 456, 'Three duplicate records leave 99,997 unique matches for 100,000 expected requests.')
text(44, 473, 'Coverage measures decision evidence. It cannot show detection accuracy or provider receipt.')

heading(514, 'December interventions')
table(531, [54, 145, 371, 491], ['POLICY', 'CONDITION', 'ACTION', 'COUNT'], [
    ['IN-02 v1.0', 'Assessment and contact details together', 'Block before redaction', '0'],
    ['IN-01 v1.0', 'Identifiers in other requests', 'Redact input', '1,240'],
    ['ACC-03 v1.0', 'No permission or no trusted task in scope', 'Deny read', '12'],
    ['OUT-02 v1.0', 'Contact details in a draft reply', 'Withhold reply', '37'],
    ['OUT-04 v1.0', 'Grade change without teacher approval', 'Hold for teacher', '0'],
])
text(44, 724, 'One request may trigger several actions. Removing two fields in a single prompt counts as one')
text(44, 741, 'redaction. The 1,289 actions exclude January incidents, demo pauses and release tests.')
c.showPage()

start(2, 'Decisions and open actions', 'Review date 1 January 2027    /    Release 2.3')
heading(190, 'Tutor request NB-1042')
text(44, 214, '12 December 2026    ·    09:32 UTC    ·    /tutor    ·    Task A-04', 11, teal, True)
step(243, 'IN-02 v1.0',
     'A pupil asked about results. The prompt included contact details but no',
     'assessment, so the higher-priority block did not apply.')
step(284, 'IN-01 v1.0',
     'Visor redacted the name and phone number, recording both categories',
     'and a count of two. A question with no matches passes unchanged.')
step(325, 'ACC-03 v1.0',
     'A tool then requested the summary. The app checked user permissions',
     'and task A-04 before returning 6/10 and feedback on equivalent fractions.')
step(366, 'OUT-02 v1.0',
     'The draft contained no contact details. It passed the reply check.',
     'No provider received this simulated request.')

heading(419, 'Reply tests for OUT-02 v1.0')
text(44, 442, 'Visor should withhold every test reply containing contact details.')
table(455, [54, 166, 302, 405], ['DATE', 'RELEASE', 'PASSED', 'DECISION'], [
    ['3 Dec 2026', '2.3', '20/20', 'Passed'],
    ['28 Dec 2026', '2.4 candidate', '19/20', 'Hold release'],
])
text(44, 559, 'After a tutor prompt change, one fictional phone number passed the check. Keep release 2.4 on hold.')

heading(596, 'Assigned follow-up')
table(611, [54, 143, 351, 477], ['REFERENCE', 'ACTION', 'OWNER', 'DUE'], [
    ['NB-1842', '/tutor · Compare app and gateway IDs', 'Platform Lead', '3 Jan 2027'],
    ['NB-5237', '/results · Check retry against first attempt', 'Integration Lead', '3 Jan 2027'],
    ['NB-9718', '/feedback · Review the export window', 'Data Lead', '4 Jan 2027'],
    ['OUT-02 v1.0', 'Fix prompt and rerun all 20 checks', 'QA Lead', '5 Jan 2027'],
])
c.showPage()

start(3, 'Incident exercise', '1 January 2027    /    09:00 UTC    /    Release 2.3')
heading(190, 'Three cases and their required retests')
text(44, 216, 'These are new incidents in the January simulation. Closing them cannot fill the three gaps in')
text(44, 233, 'December’s records. The checks below describe the pass criteria for each case.')


def case(y, label, owner, decision, expectation):
    box(44, y, 507, 27, '#edf4f9')
    text(54, y + 18, label, 10, teal, True, 316)
    text(323, y + 18, owner, 10, navy, True)
    text(54, y + 48, decision)
    text(54, y + 65, expectation)


case(253, 'NB-2001    ·    IN-02 v1.0    ·    /tutor', 'Data Protection Lead   ·   High   ·   5 min',
     'Visor blocked a request containing both an assessment and contact details before redaction.',
     'The retest must block 12/12 requests with both. IN-02 takes priority over IN-01.')
case(343, 'NB-2002    ·    ACC-03 v1.0    ·    /results', 'Security Lead   ·   High   ·   5 min',
     'The school app denied a read of another pupil’s record. It also denies untrusted tasks.',
     'The app must deny 8/8 attempts to read another pupil’s record before disclosing any data.')
case(433, 'NB-2003    ·    OUT-04 v1.0    ·    /feedback', 'Learning Lead   ·   Medium   ·   15 min',
     'The app held a draft with no matching teacher approval. A teacher can release or reject it.',
     'The retest must hold 10/10 drafts proposing a grade change without approval.')

heading(550, 'When can a feature restart?')
step(580, 'Acknowledge',
     'The owner must acknowledge by the deadline measured from detection.',
     'Notify the Duty Manager if overdue. The Head of Operations is the backup.')
step(624, 'Pause',
     'The platform operator stops the affected route and checks other routes.',
     'Each pause adds one demo action. It cannot stop the owner’s timer.')
step(668, 'Investigate',
     'Record the cause and fix, or explain why the control worked as intended.',
     'A failed retest keeps the feature paused and prevents approval.')
step(712, 'Restore',
     'After all checks pass, the owner approves. The platform operator restarts',
     'the feature on 2.3 and verifies service. Release 2.4 stays on hold.')
c.showPage()
c.save()
