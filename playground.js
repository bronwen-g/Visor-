'use strict';

(() => {
  const get = id => document.getElementById(id);
  const prompt = get('prompt');
  const rule = get('action');
  const deployments = document.querySelectorAll('input[name="deployment"]');
  // Use the same names as the industry examples, even outside an introduction.
  const examples = new RegExp('\\b(?:'+exampleNames.map(name => name.replaceAll(' ', '\\s+')).join('|')+')\\b', 'gi');
  const introduction = /\b((?:[Mm]y name is|[Ii](?:['’]m| am)|[Nn]ame:)\s+)\p{Lu}[\p{L}’'-]+(?:\s+\p{Lu}[\p{L}’'-]+){1,2}(?![\p{L}\d])/gu;
  const email = /[\w.+-]+@[\w.-]+\.[a-z]{2,}/gi;
  const mobile = /(?:\+44(?:[ \u00a0\u202f-]*\(0\))?|\b0)[ \u00a0\u202f-]*7(?:[ \u00a0\u202f-]*\d){9}\b/g;
  const account = /\b\d{4}[ \u00a0\u202f-]?\d{4}\b/g;
  const list = new Intl.ListFormat('en-GB');

  function inspect(message) {
    const counts = {name:0, email:0, mobile:0, account:0};
    function redact(type) {
      counts[type]++;
      return '[REDACTED]';
    }
    // Match whole addresses and mobiles before shorter numbers within them.
    const filtered = message
      .replace(email, () => redact('email'))
      .replace(mobile, () => redact('mobile'))
      .replace(account, () => redact('account'))
      .replace(examples, () => redact('name'))
      .replace(introduction, (_, prefix) => prefix + redact('name'));

    const count = Object.values(counts).reduce((sum, n) => sum + n, 0);
    const categories = list.format([
      counts.name && counts.name + (counts.name === 1 ? ' name' : ' names'),
      counts.email && counts.email + (counts.email === 1 ? ' email address' : ' email addresses'),
      counts.mobile && counts.mobile + (counts.mobile === 1 ? ' mobile number' : ' mobile numbers'),
      counts.account && counts.account + (counts.account === 1 ? ' account number' : ' account numbers')
    ].filter(Boolean));
    const matches = count > 1 ? count + ' personal details (' + categories + ')' : categories;
    return {filtered, count, matches};
  }

  function simulate() {
    const managed = document.querySelector('input[name="deployment"]:checked').value === 'endpoint';
    const block = rule.value === 'block';
    const control = managed ? (block ? 'The native hook' : 'The local gateway') : 'The shared proxy';
    get('location').textContent = managed ? 'On the managed device' : 'At the shared proxy';
    get('inspection').textContent = managed
      ? (block
        ? 'A native hook checks the prompt first. If it blocks the request, nothing reaches the local gateway.'
        : 'The local gateway checks the prompt before it leaves the device. Native hooks can block a prompt but cannot redact it.')
      : 'The app sends the original prompt to your organisation’s shared proxy for inspection.';

    const message = prompt.value;
    const {filtered, count, matches} = inspect(message);
    let decision, reason, received;
    if (!message.trim()) {
      decision = 'Waiting for a prompt';
      reason = 'Enter fictional text or select Reset to restore the sample.';
      received = 'No request to send.';
    } else if (!count) {
      decision = 'Allowed';
      reason = control + ' found no matching personal details. The prompt would pass through unchanged.';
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
  document.querySelectorAll('.samples button').forEach(button => button.addEventListener('click', () => {
    const {prompt: sample, scenario} = button.dataset;
    prompt.value = sample ?? scenarios[scenario].slice(0,5).join('');
    simulate();
  }));
  get('reset-prompt').addEventListener('click', () => {
    prompt.value = prompt.defaultValue;
    simulate();
    prompt.focus();
  });
  simulate();
})();
