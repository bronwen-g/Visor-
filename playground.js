'use strict';

(() => {
  const get = id => document.getElementById(id);
  const prompt = get('prompt');
  const rule = get('action');
  const deployments = document.querySelectorAll('input[name="deployment"]');
  const contact = /[\w.+-]+@[\w.-]+\.[a-z]{2,}|(?:\+44|\b0)7(?:[ -]?\d){9}\b/gi;

  function simulate() {
    const managed = document.querySelector('input[name="deployment"]:checked').value === 'endpoint';
    get('location').textContent = managed ? 'On the managed device' : 'At the shared proxy';
    get('inspection').textContent = managed
      ? (rule.value === 'redact'
        ? 'The local gateway checks the prompt before it leaves the device. Native hooks can block a prompt but cannot redact it.'
        : 'A native hook checks the prompt on the device before it reaches the local gateway.')
      : 'The app sends the original prompt to your organisation’s proxy in the cloud or on your own network.';

    const message = prompt.value;
    let count = 0;
    const filtered = message.replace(contact, () => {
      count++;
      return '[REDACTED]';
    });
    const matches = count === 1 ? 'one contact detail' : count + ' contact details';
    let decision, reason, received;
    if (!message.trim()) {
      decision = 'Waiting for a prompt';
      reason = 'Enter fictional text or select Reset to restore the sample.';
      received = 'No request to send.';
    } else if (!count) {
      decision = 'Allowed';
      reason = 'The simulation found no matching contact details.';
      received = message;
    } else if (rule.value === 'block') {
      decision = 'Blocked';
      reason = (managed ? 'The native hook' : 'The shared proxy') + ' detected ' + matches + ' and stopped the request.';
      received = 'Nothing. The request stops ' + (managed ? 'on the device.' : 'at the proxy.');
    } else {
      decision = 'Redacted';
      reason = (managed ? 'The local gateway' : 'The shared proxy') + ' replaced ' + matches + ' before forwarding the request.';
      received = filtered;
    }
    get('decision').textContent = decision;
    get('reason').textContent = reason;
    get('received').textContent = received;
  }

  deployments.forEach(option => option.addEventListener('change', simulate));
  rule.addEventListener('change', simulate);
  prompt.addEventListener('input', simulate);
  get('reset-prompt').addEventListener('click', () => {
    prompt.value = prompt.defaultValue;
    simulate();
    prompt.focus();
  });
  simulate();
})();
