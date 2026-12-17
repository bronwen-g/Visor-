'use strict';

(() => {
  const get = id => document.getElementById(id);
  const prompt = get('prompt');
  const rule = get('action');
  const deployments = document.querySelectorAll('input[name="deployment"]');
  const contact = /[\w.+-]+@[\w.-]+\.[a-z]{2,}|(?:\+44|\b0)7(?:[ -]?\d){9}\b/gi;

  function simulate() {
    const managed = document.querySelector('input[name="deployment"]:checked').value === 'endpoint';
    get('location').textContent = managed ? 'On the managed device' : 'At the filtering proxy';
    get('inspection').textContent = managed
      ? 'Visor checks the prompt locally before it leaves the device. Only administrators can disable protection on this managed device.'
      : 'The app routes the request through the proxy for inspection before it reaches the provider.';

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
      reason = 'The policy matched ' + matches + '. Remove the contact information to try again.';
      received = 'Nothing. The request stops ' + (managed ? 'on the device.' : 'at the proxy.');
    } else {
      decision = 'Redacted';
      reason = (managed ? 'The local gateway' : 'The proxy') + ' replaced ' + matches + ' before forwarding the request.';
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
