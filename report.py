"""Regenerate the illustrative report with ReportLab."""
from reportlab.pdfgen.canvas import Canvas
from reportlab.lib.colors import HexColor
from reportlab.lib.pagesizes import A4
from pathlib import Path

file = Path(__file__).with_name('governance-report.pdf')
c=Canvas(str(file),pagesize=A4)
c.setTitle('Visor | Illustrative AI governance report | December 2026')
c.setAuthor('Visor — Fictional example')
navy='#0d2239'
grey='#42596e'
teal='#006d67'
line='#c9d8e5'
white='#ffffff'
def box(x,y,w,h,colour):
    c.setFillColor(HexColor(colour))
    c.rect(x,842-y-h,w,h,fill=1,stroke=0)
def text(x,y,s,size=11,col=navy,bold=False):
    font='Helvetica-Bold' if bold else 'Helvetica'
    assert x+c.stringWidth(s,font,size)<559,s
    c.setFillColor(HexColor(col))
    c.setFont(font,size)
    c.drawString(x,842-y,s)
def start(n,title,sub):
    box(0,0,596,170,navy)
    text(44,48,'Visor',22,white,True)
    text(372,46,'ILLUSTRATIVE  /  FICTIONAL DATA',10,'#94e3d2',True)
    text(44,106,title,29,white,True)
    text(44,137,sub,12,'#d4e2ee')
    box(44,782,507,1,line)
    text(44,805,'Northbank Learning    /    Illustrative only. No independent assurance.',10,grey)
    text(508,805,f'0{n} / 02',10,teal,True)
def heading(y,s):
    text(44,y,s,17,navy,True)
def table(y,cols,headers,rows):
    box(44,y,507,28,'#edf4f9')
    for x,h in zip(cols,headers):
        text(x,y+18,h,9,teal,True)
    for i,row in enumerate(rows):
        for x,val in zip(cols,row):
            text(x,y+48+i*30,val,10,navy)
        box(44,y+57+i*30,507,.6,line)
start(1,'AI governance report','Northbank Learning    /    1–31 December 2026    /    Sample PV-2026-006')
heading(211,'Executive summary')
text(44,238,'The application logged 100,000 expected interactions. Three missing decisions were masked',11,grey)
text(44,255,'by duplicate records. Investigate the gaps and keep the 2.4 release candidate on hold.',11,grey)
for x,num,name in [(44,'99.997%','GOVERNANCE COVERAGE'),(240,'99,997','UNIQUE MATCHES'),(411,'3','EVIDENCE GAPS')]:
    text(x,319,num,29,teal,True)
    text(x,340,name,9,grey,True)
heading(390,'Coverage by application route')
table(410,[54,185,275,362,453],['ROUTE','EXPECTED','RECORDS','UNIQUE','DUPLICATES'],[
('/tutor','60,000','60,001','59,999','2'),('/results','25,000','25,000','24,999','1'),('/feedback','15,000','14,999','14,999','0'),('All in scope','100,000','100,000','99,997','3')])
text(44,595,'Coverage = unique matched interaction IDs divided by expected application IDs.',11,grey)
text(44,612,'Only these three routes are included. A missing record alone does not establish a breach.',11,grey)
heading(659,'Policy decisions')
text(44,686,'IN-01 removed personal details from 1,240 requests. OUT-02 blocked 37 replies containing',11,grey)
text(44,703,'contact details. ACC-03 restricted 12 attempted reads outside the current task. Policies can',11,grey)
text(44,720,'apply to the same interaction, so these counts must not be added to estimate unique events.',11,grey)
c.showPage()
start(2,'Controls and open actions','Northbank Learning    /    Review date 1 January 2027    /    Sample PV-2026-006')
heading(214,'Example decision  /  NB-1042')
text(44,240,'12 December 2026, 09:32 UTC   ·   /tutor   ·   Release 2.3',11,teal,True)
text(44,267,'IN-01 redacted a name and telephone number. ACC-03 allowed read-only access to the',11,grey)
text(44,284,'current assessment summary. OUT-02 cleared the response. No raw prompt is reproduced.',11,grey)
heading(337,'Regression tests  /  OUT-02')
table(356,[54,165,292,374],['DATE','RELEASE','PASSED','DECISION'],[
('3 December','2.3','20 / 20','Passed'),('28 December','2.4 candidate','19 / 20','Hold release')])
text(44,476,'After a tutor prompt change, one test returned a fictional phone number. The candidate',11,grey)
text(44,493,'remains outside the monitored release. Fix the prompt and rerun all 20 checks.',11,grey)
heading(545,'Outstanding actions')
table(564,[54,136,350,483],['REFERENCE','FOLLOW-UP','OWNER','DUE'],[
('NB-1842','Compare application and gateway IDs','Platform lead','3 Jan 2027'),('NB-5237','Review the retry and first attempt','Integration lead','3 Jan 2027'),('NB-9718','Reconcile the export window','Data lead','4 Jan 2027'),('OUT-02','Fix prompt and rerun response tests','QA lead','5 Jan 2027')])
text(44,749,'All dates, controls, findings and owners are fictional. This report does not certify compliance.',10,grey)
c.showPage()
c.save()
