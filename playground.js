'use strict';

(() => {
  const get = id => document.getElementById(id);
  const prompt = get('prompt');
  const rule = get('action');
  const deployments = document.querySelectorAll('input[name="deployment"]');
  // Accept horizontal spaces (including non-breaking spaces) and hyphens after +44 and between digits.
  const contact = /[\w.+-]+@[\w.-]+\.[a-z]{2,}|(?:\+44(?:[ \u00a0\u202f-]*\(0\))?|\b0)[ \u00a0\u202f-]*7(?:[ \u00a0\u202f-]*\d){9}\b/gi;

  function simulate() {
    const managed = document.querySelector('input[name="deployment"]:checked').value === 'endpoint';
    const block = rule.value === 'block';
    const control = managed ? (block ? 'The native hook' : 'The local gateway') : 'The shared proxy';
    get('location').textContent = managed ? 'On the managed device' : 'At the shared proxy';
    get('inspection').textContent = managed
      ? (block
        ? 'A native hook checks the prompt first. If it blocks the request, nothing reaches the local gateway.'
        : 'The local gateway checks the prompt before it leaves the device. Native hooks can block a prompt but cannot redact it.')
      : 'In this planned deployment, the app sends the original prompt to your organisation’s proxy for inspection.';

    const message = prompt.value;
    let emails = 0, phones = 0;
    const filtered = message.replace(contact, match => {
      if (match.includes('@')) emails++;
      else phones++;
      return '[REDACTED]';
    });
    const count = emails + phones;
    const categories = [
      emails && emails + (emails === 1 ? ' email address' : ' email addresses'),
      phones && phones + (phones === 1 ? ' mobile number' : ' mobile numbers')
    ].filter(Boolean).join(' and ');
    const matches = count > 1 ? count + ' contact details (' + categories + ')' : categories;
    let decision, reason, received;
    if (!message.trim()) {
      decision = 'Waiting for a prompt';
      reason = 'Enter fictional text or select Reset to restore the sample.';
      received = 'No request to send.';
    } else if (!count) {
      decision = 'Allowed';
      reason = control + ' found no matching contact details. The prompt would pass through unchanged.';
      received = message;
    } else if (block) {
      decision = 'Blocked';
      reason = control + ' detected ' + matches + ' and stopped the entire request.';
      received = 'Nothing. The request stops ' + (managed ? 'on the device.' : 'at the proxy.');
    } else {
      decision = 'Redacted';
      reason = control + ' replaced ' + matches + ' before forwarding.';
      received = filtered;
    }
    get('decision').textContent = decision;
    get('reason').textContent = reason;
    get('received').textContent = received;
  }

  deployments.forEach(option => option.addEventListener('change', simulate));
  rule.addEventListener('change', simulate);
  prompt.addEventListener('input', simulate);
  document.querySelectorAll('[data-prompt]').forEach(button => button.addEventListener('click', () => {
    prompt.value = button.dataset.prompt;
    simulate();
  }));
  get('reset-prompt').addEventListener('click', () => {
    prompt.value = prompt.defaultValue;
    simulate();
    prompt.focus();
  });
  simulate();
})();
