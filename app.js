const find = selector => document.querySelector(selector);
const dialog = find('dialog');
const request = find('#request');
const policy = find('#policy');
const menu = find('#menu');
const examples = [
  ['Customer support', 'Protect customer details', 'An agent wants help drafting a refund email. Remove the customer’s address before sharing the request with an AI assistant.', 'Draft a refund reply to alex@example.com.', 'alex@example.com', 'a customer email address'],
  ['Engineering', 'Review code before sharing', 'A developer asks an AI assistant to debug a connection. Stop the request when it includes a private access key.', 'Debug this connection. API_KEY=demo_secret_42', 'demo_secret_42', 'an access key'],
  ['Finance', 'Keep forecasts confidential', 'An analyst wants a summary of a draft forecast. Route unpublished figures to a reviewer before they leave the team.', 'Summarise our unpublished revenue forecast of £4.2m.', '£4.2m', 'an unpublished revenue figure']
];
function update() {
  const [, , , prompt, value, type] = examples[request.selectedIndex];
  find('blockquote').textContent = prompt;
  const outcomes = [
    'Blocked. The request contains ' + type + '. Nothing is shared.',
    'Pending approval. A reviewer must approve sharing ' + type + ' with the AI tool.',
    'Allowed after redaction. The AI tool would receive “' + prompt.replace(value, '[removed]') + '”'
  ];
  find('[role=status]').textContent = outcomes[policy.selectedIndex];
}
function showDemo(index = 0, action = 0) {
  request.selectedIndex = index;
  policy.selectedIndex = action;
  update();
  dialog.showModal();
}
examples.forEach(([team, title, description], index) => {
  request.add(new Option(team));
  const item = document.createElement('details');
  item.innerHTML = '<summary>' + team + ' · ' + title + '</summary><p>' + description + '</p><button>Try this example →</button>';
  item.open = index === 0;
  item.querySelector('button').onclick = () => showDemo(index, [2,0,1][index]);
  find('#examples').append(item);
});
request.onchange = policy.onchange = update;
document.querySelectorAll('[data-demo]').forEach(button => button.onclick = () => showDemo());
find('.close').onclick = () => dialog.close();
function toggleMenu(open) {
  menu.setAttribute('aria-expanded', String(open));
  menu.textContent = open ? '×' : '☰';
  find('nav').classList.toggle('open', open);
}
menu.onclick = () => toggleMenu(menu.getAttribute('aria-expanded') !== 'true');
find('nav').onclick = () => toggleMenu(false);
document.addEventListener('keydown', event => {
  if (event.key === 'Escape') toggleMenu(false);
});
