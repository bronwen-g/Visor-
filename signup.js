const form = document.querySelector('#access form');
const fields = form.querySelectorAll('input');
const submit = form.querySelector('button');
const error = form.querySelector('#error');
const thanks = document.querySelector('#thanks');

form.addEventListener('input', () => {
  error.textContent = '';
});

form.addEventListener('submit', async event => {
  event.preventDefault();
  if (submit.disabled) return;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12000);
  submit.disabled = true;
  const details = Object.fromEntries(new FormData(form));
  fields.forEach(field => field.readOnly = true);
  submit.setAttribute('aria-busy', 'true');
  submit.firstChild.textContent = 'Sending… ';
  error.textContent = '';
  try {
    const response = await fetch(form.action, {
      method: 'POST',
      mode: 'same-origin',
      redirect: 'error',
      credentials: 'omit',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify(details),
      signal: controller.signal
    });
    if (response.status === 429) {
      error.textContent = 'Too many requests. Please wait a minute and try again.';
      return;
    }
    if (response.status === 400) {
      error.textContent = 'Please check all four fields and try again.';
      return;
    }
    if (!response.ok || await response.json() !== true) throw new Error();
    form.reset();
    document.querySelector('#join').hidden = true;
    thanks.hidden = false;
    document.querySelector('#access').setAttribute('aria-labelledby','thanksTitle');
    thanks.focus();
  } catch {
    error.textContent = 'We couldn’t confirm your request. Please try again in a moment.';
  } finally {
    clearTimeout(timeout);
    submit.disabled = false;
    fields.forEach(field => field.readOnly = false);
    submit.removeAttribute('aria-busy');
    submit.firstChild.textContent = 'Join the waitlist ';
  }
});
