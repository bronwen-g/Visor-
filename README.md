# Visor

## Disclaimer

This website was created to visualise the idea behind Visor and show how the platform could work. The code in this repository in no way reflects the high standards of security, reliability, testing and maintainability we expect from engineers working directly on Visor’s production platform.

## GitHub Pages waitlist

The Pages build uses formspree.js and the public Formspree form endpoint. Review submissions in the Formspree dashboard. No private credentials or registration records belong in Git. The local development server still uses SQLite.

## Local preview

All platform scenarios, controls, verification records and report figures are illustrations. No AI service is contacted.

## Local development

Use Python 3.10 or newer. Run `python3 build.py` after editing the page fragments (*.part), layout.html, optic.html or badge.html. Run `python3 server.py` and open http://localhost:3000/. Keep the default loopback binding outside the controlled private preview. The development server has no built-in user authentication.

Run `python3 -m unittest -v` for server tests. Run `python3 check_browser.py` with Playwright and Chromium installed for browser checks. Both use temporary databases. The included PDF can be regenerated with `python3 report.py` using ReportLab and the fonts indicated in the script.

## Data and assumptions

Local early access registrations save work email, company name, job title, industry and a UTC timestamp in ../visor-preview-data/waitlist.sqlite3 by default. Set VISOR_DATA_DIR to change this private directory outside the site. No email is sent. Records require manual removal. Never include registrations or exports in the source archive.

The assessment uses tab storage. Answers are excluded from early access registrations. Yes earns two points, Partially one, No and Unsure zero.

## Developer playground

The examples illustrate a proposed interface. The browser reads only the quoted message and policy in a fixed template. It never executes user code or sends it to an AI provider. The matching rules cover simple email addresses and UK mobile numbers for demonstration only. Use fictional inputs. Clipboard access requires a secure browser context or localhost. If access is denied, the editor selects the text for manual copying.
