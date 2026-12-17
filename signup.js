const form = document.querySelector('form');
const email = document.querySelector('#email');
const submit = form.querySelector('button');
const error = document.querySelector('#error');
const thanks = document.querySelector('#thanks');

async function register(address, signal) {
  const response = await fetch('./signup', {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify({email: address}),
    signal
  });
  if (!response.ok || await response.json() !== true) throw new Error('Registration failed');
}

email.addEventListener('input', () => { error.textContent = ''; });
form.addEventListener('submit', async event => {
  event.preventDefault();
  if (submit.disabled) return;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12000);
  submit.disabled = true;
  email.readOnly = true;
  submit.setAttribute('aria-busy', 'true');
  submit.firstChild.textContent = 'Joining… ';
  error.textContent = '';
  try {
    await register(email.value.trim(), controller.signal);
    form.reset();
    document.querySelector('#join').hidden = true;
    thanks.hidden = false;
    thanks.focus();
  } catch {
    error.textContent = 'We couldn’t confirm your signup. Check your connection and try again.';
  } finally {
    clearTimeout(timeout);
    submit.disabled = false;
    email.readOnly = false;
    submit.removeAttribute('aria-busy');
    submit.firstChild.textContent = 'Join the waitlist ';
  }
});
