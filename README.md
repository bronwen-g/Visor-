# Visor

## Disclaimer

This website was created to visualise the idea behind Visor and show how the platform could work. The code in this repository in no way reflects the high standards of security, reliability, testing and maintainability we expect from engineers working directly on Visor’s production platform.

## GitHub Pages waitlist

The Trust Centre covers the Visor platform. The waitlist form links to privacy.html, which explains how public registrations are handled. The Pages build uses formspree.js and the public Formspree form endpoint. Review submissions in the Formspree dashboard. No private credentials or registration records belong in Git. The local development server still uses SQLite.

## Interactive examples

All platform scenarios, controls, verification records and report figures are illustrations. No AI service is contacted.

## Local development

Use Python 3.10 or newer. Run `python3 build.py` after editing the page fragments (*.part), layout.html, optic.html, source-review.html or badge.html. Run `python3 server.py` and open http://localhost:3000/. Keep the default loopback binding for development. The development server has no built-in user authentication.

Run `python3 -m unittest -v` for server tests. With Playwright and Chromium installed, run `python3 check_simulator.py` for the simulator examples on both routes under both actions and `python3 check_browser.py` for the full site walkthrough. The server tests and walkthrough use temporary databases. Regenerate both sample PDFs with `python3 report.py` using ReportLab.

## Data and assumptions

Local early access registrations save work email, company name, job title, industry and a UTC timestamp in ../visor-preview-data/waitlist.sqlite3 by default. Set VISOR_DATA_DIR to change this private directory outside the site. No email is sent. Records require manual removal. Never include registrations or exports in the source archive.

The assessment uses tab storage. Answers are excluded from early access registrations. Yes earns two points, Partially one, No and Unsure zero.

## Enterprise deployment examples

Visor is pre-launch. The deployment page compares a managed device with a shared proxy. The policy simulator at developers.html applies the same redaction or blocking rule to a fictional prompt in either deployment. The endpoint example uses a local gateway for redaction because native hooks alone may only support blocking. The simulator recognises the homepage names, common name introductions, email addresses, UK mobile numbers and eight-digit account numbers. These patterns are illustrative and can miss or misclassify other inputs. Use fictional inputs. No service is installed, no traffic is intercepted and no prompts are submitted or saved by the simulator.

## Northbank Learning walkthrough

Open the education example and compare the results question (NB-1042) with an assessment attached to a request containing contact details (NB-2001). The second triggers IN-02 before IN-01 can redact. The school records service separately checks task permissions.

In the dashboard, use Reset demo to start the clock at 09:00 UTC on 1 January 2027. Skipping to a deadline advances all three cases. Acknowledge as the owner, investigate and pause a feature. Run a retest before applying the correction to see the failure. Apply the correction, rerun the tests, approve as the owner and verify the restart on 2.3. The candidate 2.4 remains on hold.

The report and verification cover December 2026. One redaction can remove multiple fields. The fixed 1,289 actions count 1,240 redactions, 37 withheld replies and 12 denied reads. January incidents are separate. Each demo pause adds one to the combined total until reset, even after recovery. The three December evidence gaps stay open.

## Decision recording and independent evidence

The December decision recording rate counts distinct requests received by Visor that have a recorded decision. Of 100,000 intake IDs, 99,997 have decisions (99.997%). Three duplicate entries add no matches. The standard `governance-report.pdf` uses only Visor logs.

In the dashboard or verification record, **Connect sample log** loads `sample-gateway.json`, a fictional summary of an independent upstream gateway covering all December AI traffic. Its 100,250 distinct request IDs include 100,000 matched to Visor’s intake log (99.751% organisation-wide coverage). The 250 unmatched IDs need investigation. The three missing decisions still have intake records.

This is a simulation using precomputed counts. No live gateway or external account is accessed. Only the selection is held in tab storage. The connected view and `governance-report-connected.pdf` require the matching sample data. Disconnect, reset or an invalid source restores the standard report. If the example changes, update the sample validation in `product.js`, regenerate both PDFs and rerun the browser checks.
