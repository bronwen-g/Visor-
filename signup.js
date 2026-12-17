const form = document.querySelector('#pilot form');
const email = form.querySelector('#email');
const submit = form.querySelector('button');
const error = form.querySelector('#error');
const thanks = document.querySelector('#thanks');

email.addEventListener('input', () => {
  error.textContent = '';
  email.removeAttribute('aria-invalid');
});

form.addEventListener('submit', async event => {
  event.preventDefault();
  if (submit.disabled) return;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12000);
  submit.disabled = true;
  email.readOnly = true;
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
      body: JSON.stringify({email: email.value.trim()}),
      signal: controller.signal
    });
    if (response.status === 429) {
      error.textContent = 'Too many requests. Please wait a minute and try again.';
      return;
    }
    if (response.status === 400) {
      email.setAttribute('aria-invalid', 'true');
      error.textContent = 'Please check your email address and try again.';
      email.focus();
      return;
    }
    if (!response.ok || await response.json() !== true) throw new Error();
    form.reset();
    document.querySelector('#join').hidden = true;
    thanks.hidden = false;
    thanks.focus();
  } catch {
    error.textContent = 'We couldn’t confirm your request. Please try again in a moment.';
  } finally {
    clearTimeout(timeout);
    submit.disabled = false;
    email.readOnly = false;
    submit.removeAttribute('aria-busy');
    submit.firstChild.textContent = 'Request a pilot ';
  }
});
