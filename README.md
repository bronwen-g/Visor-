# Visor

Run `python3 server.py` with Python 3.10 or newer and open http://localhost:3000/.
The AI policy demo is simulated. The early-access form makes a real same-origin
POST to `/signup`. No email is sent automatically.

## Waitlist

Only the address and UTC signup time are stored. Repeated addresses receive the
same confirmation without creating another record. There is no web endpoint
for reading registrations. Use the host’s private SQLite console to read
`SELECT email, joined_at FROM waitlist ORDER BY joined_at;` from
`../visor-data/waitlist.sqlite3` or the configured data directory.
Never commit the database or exports.

## Deployment

GitHub Pages alone cannot run the signup backend. Deploy this repository to
a Python host with persistent storage. Set VISOR_DATA_DIR to a private directory
on that volume outside the repository. Use a production WSGI server such as
Gunicorn (`gunicorn server:application`) behind HTTPS with request rate limits.
The bundled server is for development and private previews. Back up the database
privately and remove addresses when no longer needed.
