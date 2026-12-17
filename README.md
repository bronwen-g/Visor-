# Visor

## Disclaimer

This website was created to visualise the idea behind Visor and show how the platform could work. The code in this repository in no way reflects the high standards of security, reliability, testing and maintainability we expect from engineers working directly on Visor’s production platform.

## GitHub Pages waitlist

The Trust Centre covers the Visor platform. The waitlist form links to privacy.html, which explains how public registrations are handled. The Pages build uses formspree.js and the public Formspree form endpoint. Review submissions in the Formspree dashboard. No private credentials or registration records belong in Git. The local development server still uses SQLite.

## Interactive examples

All platform scenarios, controls, verification records and report figures are illustrations. No AI service is contacted.

## Local development

Use Python 3.10 or newer. Run `python3 build.py` after editing the page fragments (*.part), layout.html, optic.html or badge.html. Run `python3 server.py` and open http://localhost:3000/. Keep the default loopback binding for development. The development server has no built-in user authentication.

Run `python3 -m unittest -v` for server tests. Run `python3 check_browser.py` with Playwright and Chromium installed for browser checks. Both use temporary databases. The included PDF can be regenerated with `python3 report.py` using ReportLab and the fonts indicated in the script.

## Data and assumptions

Local early access registrations save work email, company name, job title, industry and a UTC timestamp in ../visor-preview-data/waitlist.sqlite3 by default. Set VISOR_DATA_DIR to change this private directory outside the site. No email is sent. Records require manual removal. Never include registrations or exports in the source archive.

The assessment uses tab storage. Answers are excluded from early access registrations. Yes earns two points, Partially one, No and Unsure zero.

## Enterprise deployment examples

The deployment page describes endpoint protection and proxy filtering. The policy simulator at developers.html applies the same redaction or blocking rule to a fictional prompt in either deployment. The endpoint example uses a local gateway for redaction because native hooks alone may only support blocking. Its local rules cover simple email addresses and UK mobile numbers only. Use fictional inputs. No service is installed, no traffic is intercepted and no prompts are submitted or saved by the simulator.
