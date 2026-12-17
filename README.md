# Visor

## Disclaimer

This website was created to visualise the idea behind Visor and show how the platform could work. The code in this repository in no way reflects the high standards of security, reliability, testing and maintainability we expect from engineers working directly on Visor’s production platform.

## Local development

Run `python3 server.py` with Python 3.10 or newer and open http://localhost:3000/.
The AI policy demo is simulated. The pilot form makes a real same-origin
POST to `/pilot`. No email is sent automatically. The development server binds to
loopback by default. Only set `HOST=0.0.0.0` for a controlled preview.

Run `python3 -m unittest -v` for the offline server tests. They use a temporary
database and do not need live signups.

## Pilot requests and previous early access signups

Only the address and UTC signup time are stored. Repeated addresses receive the
same confirmation without creating another record. There is no web endpoint
for reading registrations. Use the host’s private SQLite console to read
`SELECT email, requested_at FROM pilots ORDER BY requested_at;` from
`../visor-data/waitlist.sqlite3` or the configured data directory.
Never commit the database or exports.

## Deployment

GitHub Pages alone cannot run the signup backend. Deploy this repository to
a Python host with persistent storage. Set VISOR_DATA_DIR to a private directory
on that volume outside the repository. Use a production WSGI server such as
Gunicorn (`gunicorn server:application`) behind HTTPS with request rate limits.
The bundled server is for development and private previews. Back up the database
privately and remove addresses when no longer needed.

The application accepts same-origin JSON requests up to 1 KiB. The two forms
share a per-process rate limit of ten submissions per peer, replenishing one
every six seconds. The app uses the immediate network peer and ignores forwarded
IP headers. At a reverse proxy, configure per-client limits there and ensure
the WSGI server receives the correct client address from trusted proxies only.
Enforce HTTPS and HSTS at the TLS terminator. Set request timeouts and body
size limits there as well. Keep email addresses and request bodies out of logs.
The server applies a restrictive content security policy and disallows framing.
The form records interest without verifying ownership of the address.

Earlier registrations remain separate in the waitlist table. The former early-access page redirects to the pilot dialog.

## Visor Protected badge

The [SVG badge](visor-protected.svg) is a static design preview. It does not
check a domain, certify compliance or verify live coverage. Use it publicly
only for workflows where Visor policies are active and decisions can be audited.
Link it to an accurate explanation of which features are covered and remove
it if coverage ends.

Copy the SVG to your own site. Replace the example link with your public AI
governance page and adjust the image path to match the file location.

```html
<a href="/ai-governance">
  <img src="/visor-protected.svg" width="256" height="76"
       alt="Visor Protected — Governed and auditable AI. View coverage.">
</a>
```

The badge uses no scripts, tracking or third-party resources.
