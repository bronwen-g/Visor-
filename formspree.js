'use strict';
const form = document.querySelector('#access form');
const submit = form.querySelector('button[type="submit"]');
const error = document.querySelector('#error');
const thanks = document.querySelector('#thanks');
const fields = form.querySelectorAll('input');
const label = submit.firstChild;
const original = label.textContent;

form.addEventListener('input', () => { error.textContent = ''; });
form.addEventListener('submit', async event => {
  event.preventDefault();
  if (submit.disabled || form.elements.namedItem('_gotcha').value) return;
  const payload = new FormData(form);
  for (const [name, value] of payload) payload.set(name, value.trim());
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);
  submit.disabled = true;
  fields.forEach(field => field.readOnly = true);
  submit.setAttribute('aria-busy', 'true');
  label.textContent = 'Joining… ';
  error.textContent = '';
  try {
    const response = await fetch(form.action, {
      method: 'POST', body: payload, headers: {Accept: 'application/json'},
      credentials: 'omit', redirect: 'error', signal: controller.signal,
      referrerPolicy: 'strict-origin'
    });
    if (response.status === 429) {
      error.textContent = 'Too many requests. Please wait a few minutes and try again.';
      return;
    }
    if ([400,422].includes(response.status)) {
      error.textContent = 'Please check your work email and the other fields, then try again.';
      return;
    }
    if (!response.ok) throw new Error();
    const result = await response.json();
    if (result?.ok !== true || result.errors?.length) throw new Error();
    form.reset();
    document.querySelector('#join').hidden = true;
    thanks.hidden = false;
    document.querySelector('#access').setAttribute('aria-labelledby','thanksTitle');
    thanks.focus();
  } catch {
    error.textContent = 'We couldn’t confirm your registration. Please try again in a moment.';
  } finally {
    clearTimeout(timeout);
    submit.disabled = false;
    fields.forEach(field => field.readOnly = false);
    submit.removeAttribute('aria-busy');
    label.textContent = original;
  }
});
