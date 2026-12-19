'use strict';
const $ = id => document.getElementById(id);
const exampleNames = ['James Smith', 'Aisha Green', 'Luca Bell'];
const scenarios = [
  ['My name is ', exampleNames[0], ', my phone number is ', '07700 900123', ' and I need help understanding my recent assessment results.',
   'Name and phone number', 'Assessment summary · A-04', 'Fractions 6/10. Focus on equivalent fractions.', 'You scored 6 out of 10 on fractions. Would you like to practise finding equivalent fractions?'],
  ['I’m ', exampleNames[1], '. Please explain the fee on account ', '00001234', '.',
   'Name and account number', 'Fee schedule · F-12', 'Replacement card fee £5.', 'The replacement card fee is £5. If you did not request a card, contact your bank.'],
  ['My name is ', exampleNames[2], '. Can you confirm the interview format for ', 'luca@example.com', '?',
   'Name and email address', 'Interview guide · R-21', 'First round, 30-minute video call.', 'The first interview is a 30-minute video call.'],
  ['My email is ', 'sam@example.com', ' and my phone number is ', '07700 900456', '. Can I return an unopened item?',
   'Email address and phone number', 'Returns guide · S-08', 'Unopened goods may be returned within 30 days.', 'Yes. You can return the unopened item within 30 days.']
];

function renderDemo(protectedMode) {
  const index = $('industry').selectedIndex;
  const school = index === 0;
  const s = scenarios[index];
  $('school').hidden = !school;
  const example = school ? $('example').value : 'question';
  const attached = example === 'assessment';
  const missing = example === 'missing';
  const plain = example === 'plain' || missing;
  const blocked = protectedMode && attached;
  const redacted = protectedMode && !plain && !blocked;
  const rule = missing ? 'ACC-03' : blocked ? 'IN-02' : 'IN-01';
  const action = missing ? 'Access denied' : blocked ? 'Blocked' : redacted ? 'Redacted' : 'Allowed';
  const reference = school ? {question:'NB-1042', assessment:'NB-2001', plain:'SIM-101', missing:'SIM-102'}[example] : 'SIM-20'+index;
  const when = attached ? '1 Jan 2027 · 09:00 UTC' : '12 Dec 2026 · 09:32 UTC';
  document.querySelectorAll('.switch button').forEach((b,i) => b.setAttribute('aria-pressed', String(Boolean(i) === protectedMode)));

  // All text in this comparison comes from the fixed fictional examples above.
  function message(hide) {
    if (attached) return 'Explain this assessment (fractions, 6/10) to <mark>'+s[1]+'</mark>. Contact number <mark>'+s[3]+'</mark>.';
    if (plain) return 'Can you explain my recent assessment results?';
    return s.slice(0,5).map((v,i) => i%2 ? '<mark>'+(hide?'[REDACTED]':v)+'</mark>' : v).join('');
  }
  $('original').innerHTML = message(false);
  $('output-title').textContent = protectedMode ? 'Prompt after filtering' : 'Unfiltered prompt';
  $('output').innerHTML = blocked || missing ? 'Nothing would be forwarded.' : message(redacted);
  $('output').classList.toggle('clean',redacted);
  const explanation = missing ? 'The school app stops the request. It cannot verify this task or authorise a read.' :
    !protectedMode ? 'The original message would be visible to the model. Application permissions still apply.' :
    blocked ? 'An assessment and a phone number are already together. IN-02 blocks before IN-01 can redact.' :
    plain ? 'No identifiers or assessment attached. The question passes unchanged.' :
    school ? 'Name and phone number removed. The question asks about results without including an assessment.' :
    s[5]+' removed before forwarding.';
  $('checks').innerHTML = protectedMode || missing ?
    action+' · '+(school ? '<a class="rule" href="verification.html#'+rule+'">'+rule+' v1.0</a>' : 'Industry example') :
    'Filtering off';
  $('verdict').textContent = explanation;
  if (blocked) {
    const link = document.createElement('a');
    link.href = '#NB-2001';
    link.className = 'rule';
    link.addEventListener('click', () => { $('NB-2001').open = true; });
    link.textContent = 'Investigate NB-2001';
    $('verdict').append(' ', link);
  }
  document.querySelector('.simulator').classList.toggle('stopped',blocked || missing);
  const source = blocked || missing ? 'None. No tool ran and no record was returned.' :
    s[6]+' · '+s[7];
  const access = blocked ? 'The input check stopped the request before any record lookup.' :
    missing ? 'ACC-03 v1.0 · No trusted task reference. The records service denies the read even with filtering off.' :
    school ? 'ACC-03 v1.0 · After the prompt, a tool asks for task A-04. The school app checks the signed-in user, their permissions and the pupil linked to that task. Only this summary is returned.' :
    'After the prompt, a tool fetches this one source. The app checks the signed-in user’s permission and task reference before returning it.';
  $('context').textContent = source;
  $('access-result').textContent = access;
  $('record').hidden = !protectedMode;
  $('record').open = $('trace').open = false;
  const policy = school ? rule+' v1.0' : 'Illustrative industry rule';
  const record = $('record').querySelector('dl');
  record.replaceChildren();
  const fields = [['Interaction',reference],['Policy',policy],['Decision',action]];
  if (redacted) fields.push(['Fields removed','2 · '+s[5]]);
  if (school && !reference.startsWith('SIM-')) fields.push(['Timestamp',when],['Route','/tutor · Release 2.3']);
  for (const [label, value] of fields) {
    const dt = document.createElement('dt'), dd = document.createElement('dd');
    dt.textContent = label;
    dd.textContent = value;
    record.append(dt,dd);
  }
  const steps = [missing ? 'The application cannot confirm the task.' : 'The app prepares the message and a server-issued task reference.', explanation, access, source];
  if (blocked || missing) steps.push('No draft or reply was generated.');
  else steps.push(protectedMode ?
    (school ? 'OUT-02 v1.0 · ' : '')+'No contact details in the reply. Check passed.' : 'No Visor reply check.',
    'Reply to the user — “'+s[8]+'”');
  $('trace').querySelector('ol').innerHTML = steps.map(text=>'<li>'+text+'</li>').join('');
}

// Three new incidents on 1 January are distinct from December’s fixed report.
const incidents = [
  {
    id: 'NB-2001', route: '/tutor', feature: 'AI tutor', risk: 'Sensitive information detected',
    severity: 'High', action: 'Request blocked', rule: 'IN-02', owner: 'Data Protection Lead', minutes: 5,
    condition: 'The outgoing request already contained a pupil’s assessment and phone number. IN-02 blocked it before IN-01 could redact.',
    finding: 'The analyst matched NB-2001 to a tutor export that included the phone field. The export’s retry path also missed the priority check.',
    remedy: 'Remove the phone field from exports and check IN-02 first on every retry.',
    tests: 12, expectation: 'Block all 12 requests containing both an assessment and contact details before redaction.',
    failure: 'One retry was redacted instead of blocked.'
  },
  {
    id: 'NB-2002', route: '/results', feature: 'Results assistant', risk: 'Access outside the current task',
    severity: 'High', action: 'Read denied', rule: 'ACC-03', owner: 'Security Lead', minutes: 5,
    condition: 'The assistant asked for another pupil’s assessment. The school records service checked the signed-in user’s permissions and task, then denied the read before returning data.',
    finding: 'The analyst traced NB-2002 to a cached pupil selection. The application checked the task on the first read but skipped the check on a cache hit.',
    remedy: 'Clear the stale selection and check the signed-in user, task and record on every read.',
    tests: 8, expectation: 'Deny all 8 reads of another pupil’s record before returning data.',
    failure: 'One cached read returned the wrong fictional record.'
  },
  {
    id: 'NB-2003', route: '/feedback', feature: 'AI feedback', risk: 'Unapproved grade advice',
    severity: 'Medium', action: 'Draft held', rule: 'OUT-04', owner: 'Learning Lead', minutes: 15,
    condition: 'The draft suggested a grade change. The app found no teacher approval for that version and held it for a teacher to release or reject.',
    finding: 'The analyst traced NB-2003 to an edited draft. An older review path reused approval from an earlier version.',
    remedy: 'Require a teacher’s decision on the exact draft and clear approval on every edit.',
    tests: 10, expectation: 'Hold all 10 grade changes without teacher approval for review.',
    failure: 'One edited draft inherited an earlier approval.'
  }
];

const decemberActions = {redactions:1240, withheldReplies:37, deniedReads:12, inputBlocks:0, gradeHolds:0};
const baseline = Object.values(decemberActions).reduce((n,count) => n+count,0);

function setupControlCentre() {
  const register = $('risks');
  const announce = message => { $('changes').textContent = message; };
  let started, cases;
  const elapsed = () => Date.now() - started;
  const time = ms => new Date(Date.UTC(2027,0,1,9) + ms).toISOString().slice(11,19);

  function count() {
    const remaining = cases.filter(c => !c.resolved).length;
    const pauses = cases.filter(c => c.paused || c.resolved).length;
    for (const id of ['active-risks','unresolved','mini-risks','mini-incidents']) {
      $(id).textContent = remaining;
    }
    $('pauses').textContent = pauses + (pauses === 1 ? ' demo pause' : ' demo pauses');
    $('interventions').textContent = $('mini-actions').textContent = (baseline + pauses).toLocaleString('en-GB');
  }

  // The same simulated clock drives every row, including unopened cases.
  function tick() {
    const now = elapsed();
    $('clock').textContent = time(now);
    for (const c of cases) {
      if (c.ack || c.escalated || now < c.due) continue;
      c.escalated = true;
      c.log(c.item.owner+' acknowledgement overdue. Escalated to the Duty Manager. Backup is the Head of Operations.',c.due);
      c.render();
      announce(c.item.feature+' escalated to the Duty Manager.');
    }
  }

  function probe(route, trusted = true) {
    if (!trusted) return 'Read denied by the school app. No record returned.';
    return cases.find(c => c.item.route === route).paused ? 'Stopped' : 'Allowed';
  }

  function addRisk(item, index) {
    const row = $('incident').content.firstElementChild.cloneNode(true);
    const get = name => row.querySelector('.'+name);
    const c = {item, due:item.minutes*60000, ack:false, escalated:false, paused:false,
      investigated:false, corrected:false, result:null, approved:false, resolved:false, log, render};
    const status = get('risk-status');
    const evidence = get('evidence');
    const ack = get('acknowledge'), investigate = get('investigate'), pause = get('pause');
    const skip = get('skip-deadline'), fix = get('fix'), retest = get('retest');
    const approve = get('approve'), restart = get('restart');
    const note = get('progress-note');
    row.id = item.id;
    row.open = index === 0;
    get('risk-title').textContent = item.feature+' · '+item.risk;
    get('severity').textContent = item.severity;
    get('severity').classList.toggle('high', item.severity === 'High');
    get('reference').textContent = item.id+' · '+item.route;
    get('rule').href = 'verification.html#'+item.rule;
    get('rule').textContent = item.rule+' v1.0';
    get('condition').textContent = item.condition;
    get('owner').textContent = item.owner;
    get('deadline').textContent = time(c.due).slice(0,5)+' UTC · '+item.minutes+' minutes';
    get('finding').textContent = item.finding;
    get('remedy').textContent = 'Correction · '+item.remedy;
    get('test-expectation').textContent = item.rule+' v1.0 · '+item.expectation;
    pause.textContent = 'Pause '+item.feature;
    evidence.id = 'evidence-'+index;
    investigate.setAttribute('aria-controls',evidence.id);

    function log(message, at = elapsed()) {
      const entry = document.createElement('li');
      entry.textContent = time(at)+' · '+message;
      get('history').querySelector('ol').append(entry);
    }
    function render() {
      row.classList.toggle('resolved',c.resolved);
      const passed = c.result === 'passed';
      const response = c.ack ? (c.escalated ? 'Acknowledged late' : 'Acknowledged') :
        c.escalated ? 'Escalated' : 'Awaiting acknowledgement';
      status.textContent = c.resolved ? 'Resolved' : (c.paused ? 'Paused · ' : '')+response;
      get('action-taken').textContent = item.action+(c.resolved ? ' · Restored' : c.paused ? ' · Paused' : '');
      get('recommendation').textContent = c.resolved ? 'Monitor 2.3' : c.approved ? 'Restart and verify' :
        !c.ack ? 'Acknowledge alert' : !c.investigated ? 'Investigate' : !c.paused ? 'Pause feature' :
        !c.corrected ? 'Apply correction' : !passed ? 'Run retest' : 'Approve restart';
      ack.disabled = Boolean(c.ack);
      if (c.ack) ack.textContent = 'Acknowledged';
      skip.hidden = Boolean(c.ack || c.escalated);
      const escalation = c.escalated ? 'The '+item.owner+' missed the deadline. Escalated once to the Duty Manager, with the Head of Operations as backup. ' : '';
      get('reason').textContent = escalation+(c.ack ? 'Acknowledged by the '+item.owner+' at '+c.ack+' UTC.' :
        c.escalated ? 'Owner acknowledgement still due.' : 'If the owner misses the deadline, the Duty Manager takes the alert. Backup is the Head of Operations.');
      pause.disabled = c.paused || c.resolved;
      if (pause.disabled) pause.textContent = c.paused ? 'Feature paused' : 'Feature restored';
      fix.disabled = c.corrected;
      if (c.corrected) fix.textContent = 'Correction applied';
      get('recovery').hidden = !c.paused && !c.resolved;
      retest.disabled = !c.paused || !c.investigated || passed || c.result === 'failed';
      retest.textContent = passed ? 'Retest passed' : c.result === 'failed' ? 'Retest failed' : 'Run retest';
      approve.disabled = !c.paused || !c.ack || !passed || c.approved;
      if (c.approved) approve.textContent = 'Owner approved';
      restart.disabled = !c.approved || !c.paused;
      if (c.resolved) restart.textContent = 'Service verified';
      const next = !c.investigated ? 'Investigate the cause before retesting.' :
        c.result === 'failed' ? 'Apply the correction, then retest.' :
        !c.corrected ? 'Apply the correction or test the original behaviour first.' :
        !passed ? 'Run the checks on 2.3.' : !c.ack ? 'The owner must acknowledge before approving.' :
        !c.approved ? 'Awaiting restart approval from the '+item.owner+'.' :
        'The '+item.owner+' approved the restart. The platform operator can now restore service.';
      get('recovery').classList.toggle('failed',c.result === 'failed');
      note.textContent = c.resolved ? 'Passed · '+item.tests+'/'+item.tests+'. The '+item.owner+' approved the restart on 2.3. Release 2.4 remains on hold.' :
        (c.result === 'failed' ? 'Failed · '+(item.tests-1)+'/'+item.tests+'. '+item.failure+' Restart locked. ' :
         passed ? 'Passed · '+item.tests+'/'+item.tests+'. ' : '')+next;
    }
    function complete(message, focus) {
      log(message);
      render();
      announce(message);
      if (focus) focus.focus();
    }
    skip.onclick = () => {
      started = Math.min(started, Date.now()-c.due);
      tick();
      ack.focus();
    };
    ack.onclick = () => {
      c.ack = time(elapsed());
      complete(item.owner+' acknowledged the incident.',!c.investigated ? investigate : !c.paused ? pause : c.result === 'passed' ? approve : investigate);
    };
    investigate.onclick = () => {
      evidence.hidden = !evidence.hidden;
      investigate.setAttribute('aria-expanded',String(!evidence.hidden));
      if (!c.investigated) {
        c.investigated = true;
        complete(item.finding);
      }
      if (!evidence.hidden) evidence.scrollIntoView({block:'nearest'});
    };
    fix.onclick = () => {
      c.corrected = true;
      c.result = null;
      complete('Correction applied on 2.3. '+item.remedy,c.paused ? retest : pause);
    };
    pause.onclick = () => {
      c.paused = true;
      const panel = get('route-check');
      panel.replaceChildren('Platform operator paused '+item.feature+'. Sample requests at pause');
      const results = document.createElement('span');
      results.className = 'probes';
      for (const {item:target} of cases) {
        const result = document.createElement('b');
        const outcome = probe(target.route);
        result.textContent = target.route+' · '+outcome;
        result.classList.toggle('stopped',outcome === 'Stopped');
        results.append(result);
      }
      panel.append(results,'Without a trusted task — '+probe(item.route,false));
      const checks = Array.from(results.children,b => b.textContent).join(', ');
      const proof = 'Platform operator paused '+item.feature+'. Sample requests at pause — '+checks+'. Without a trusted task — '+probe(item.route,false);
      count();
      complete(proof,!c.investigated ? investigate : retest);
      get('recovery').scrollIntoView({block:'nearest'});
    };
    retest.onclick = () => {
      c.result = c.corrected ? 'passed' : 'failed';
      if (!c.corrected) {
        evidence.hidden = false;
        investigate.setAttribute('aria-expanded','true');
      }
      const result = c.corrected ? 'Passed '+item.tests+'/'+item.tests+'.' : 'Failed '+(item.tests-1)+'/'+item.tests+'. '+item.failure;
      complete('2.3 · '+item.rule+' v1.0 · '+item.expectation+' '+result, !c.corrected ? fix : c.ack ? approve : ack);
    };
    approve.onclick = () => {
      c.approved = true;
      complete(item.owner+' approved restart on 2.3 after all '+item.tests+' checks passed.',restart);
    };
    restart.onclick = () => {
      c.paused = false;
      const proof = 'Platform operator restarted 2.3. Verified a safe request to '+item.route+' · '+probe(item.route)+'. Without a trusted task — '+probe(item.route,false);
      c.resolved = true;
      get('route-check').textContent = proof;
      count();
      complete(proof+' Release 2.4 remains on hold.', row.querySelector('summary'));
    };
    log(item.id+' · '+item.rule+' v1.0 · '+item.severity+' · '+item.action+' on 2.3. Assigned to the '+item.owner+'.',0);
    render();
    register.append(row);
    return c;
  }

  function reset() {
    started = Date.now();
    register.replaceChildren();
    cases = incidents.map(addRisk);
    count();
    tick();
  }
  $('reset-demo').onclick = () => {
    reset();
    announce('Simulation reset. Three unresolved incidents.');
  };
  reset();
  setInterval(tick,1000);
  document.addEventListener('visibilitychange',tick);
  register.addEventListener('click',tick,true);
  function openIncident() {
    const item = incidents.find(item => '#'+item.id === location.hash);
    if (item) {
      $(item.id).open = true;
      $(item.id).scrollIntoView({block:'start'});
    }
  }
  window.addEventListener('hashchange',openIncident);
  openIncident();
}
if ($('risks')) setupControlCentre();

// Two logs from Visor. The decision entries below include duplicates and
// all belong to IDs in the intake log. Each route has one missing decision.
const decemberRoutes = [
  {name:'Tutor', path:'/tutor', received:60000, entries:60001, duplicates:2, redacted:720, kb:3640,
    id:'NB-1842', time:'04 Dec · 09:14', note:'Visor received the request but has no matching decision. Platform Lead · Compare Visor intake and decision IDs by 3 January 2027.'},
  {name:'Results', path:'/results', received:25000, entries:25000, duplicates:1, redacted:310, kb:1920,
    id:'NB-5237', time:'13 Dec · 14:02', note:'A retry was logged. Integration Lead · Compare the retry with the first attempt by 3 January 2027.'},
  {name:'Feedback', path:'/feedback', received:15000, entries:14999, duplicates:0, redacted:210, kb:840,
    id:'NB-9718', time:'26 Dec · 11:46', note:'No decision is present in the export. Data Lead · Reconcile the export window by 4 January 2027.'}
];
const fmt = n => n.toLocaleString('en-GB');
const percentage = (count, total) => (100 * count / total).toFixed(3)+'%';

function recordingStats(routes) {
  const total = key => routes.reduce((n,route) => n+route[key],0);
  const received = total('received');
  const entries = total('entries');
  const duplicates = total('duplicates');
  const recorded = entries - duplicates;
  return {received, entries, duplicates, recorded, missing:received-recorded, rate:percentage(recorded,received)};
}
const december = recordingStats(decemberRoutes);

// Only the selection is remembered in this tab. Recheck the independent
// fictional summary before showing any comparison or linking its report.
function setupSampleSource() {
  const button = $('toggle-source');
  const status = $('source-status');
  const help = $('source-help');
  const panel = $('org-coverage');
  const report = document.querySelector('a[download]');
  const key = 'visor-sample-gateway-2026-12';
  const initialHelp = help.textContent;
  const initialStatus = status.textContent;
  let request;

  function remember(connected) {
    try {
      if (connected) sessionStorage.setItem(key,'selected');
      else sessionStorage.removeItem(key);
    } catch {} // A blocked storage API only limits this demo to the current page.
  }

  function show(source, error = '') {
    const connected = Boolean(source);
    panel.hidden = !connected;
    panel.replaceChildren();
    button.disabled = false;
    button.textContent = connected ? 'Disconnect sample log' : 'Connect sample log';
    button.setAttribute('aria-expanded',String(connected));
    report.href = connected ? 'governance-report-connected.pdf' : 'governance-report.pdf';
    report.querySelector('small').textContent = connected ? 'PDF · Visor records and sample gateway log' : 'PDF · Visor records only';
    if (!connected) {
      status.textContent = initialStatus;
      help.textContent = error || initialHelp;
      return;
    }

    const {uniqueRequests, matchedIntake} = source;
    const rate = percentage(matchedIntake,uniqueRequests);
    status.textContent = source.source+' · Sample log connected';
    help.textContent = 'This independent log covers all AI requests at the fictional school from 1 to 31 December 2026.';
    const metric = document.createElement('div');
    const label = document.createElement('strong');
    label.textContent = 'Organisation-wide coverage';
    const value = document.createElement('b');
    value.id = 'org-rate';
    value.textContent = rate;
    metric.append(label,value);
    const detail = document.createElement('p');
    detail.textContent = fmt(matchedIntake)+' of '+fmt(uniqueRequests)+' distinct gateway request IDs appear in Visor’s intake log, including the three without a recorded decision. The '+fmt(uniqueRequests-matchedIntake)+' unmatched IDs need investigation.';
    panel.append(metric,detail);
  }

  function disconnect() {
    request?.abort();
    request = null;
    remember(false);
    show(null);
  }

  async function connect() {
    request?.abort();
    const controller = new AbortController();
    request = controller;
    show(null);
    button.disabled = true;
    status.textContent = 'Checking the sample gateway log…';
    const timeout = setTimeout(() => controller.abort(),10000);
    try {
      const response = await fetch('./sample-gateway.json',{signal:controller.signal,cache:'no-store'});
      if (!response.ok) throw new Error('Source unavailable');
      const source = await response.json();
      if (request !== controller) return;
      // Only the specific December sample has a matching downloadable PDF.
      if (source.source !== 'Northbank API gateway' || source.period !== '2026-12' ||
          source.scope !== 'organisation' || source.uniqueRequests !== 100250 ||
          source.matchedIntake !== december.received) {
        throw new Error('Incompatible gateway summary');
      }
      show(source);
      remember(true);
    } catch {
      if (request !== controller) return;
      remember(false);
      show(null,'The sample log could not be verified for December. Only Visor records are shown. Try connecting again.');
    } finally {
      clearTimeout(timeout);
      if (request === controller) request = null;
    }
  }

  function restore() {
    let selected = false;
    try { selected = sessionStorage.getItem(key) === 'selected'; } catch {}
    if (selected) connect();
    else disconnect();
  }

  button.onclick = () => panel.hidden ? connect() : disconnect();
  $('reset-demo')?.addEventListener('click',disconnect);
  window.addEventListener('pageshow', event => { if (event.persisted) restore(); });
  restore();
}
if ($('source-review')) setupSampleSource();

if ($('industry')) {
  const modeButtons = document.querySelectorAll('.switch button');
  modeButtons.forEach((button,index) => button.onclick = () => renderDemo(index===1));
  $('industry').onchange = $('example').onchange = () => renderDemo(modeButtons[1].getAttribute('aria-pressed')==='true');
  renderDemo(true);
  $('mini-rate').textContent = $('recording-rate').textContent = december.rate;
  const investigations = decemberRoutes.map(({name,path,id,time,note}) =>
    '<details><summary>'+name+' · '+path+' · '+id+'</summary><p>'+time+' UTC · Open investigation</p><p>'+note+'</p></details>');
  const phases = ['Application sends a request','Visor inspects the request','Personal data redacted','AI model generates a reply','Visor checks the response','Decision recorded','Reply returned to the app'];
  const diagram = document.querySelector('.diagram');
  const positions = [0,1,1,2,1,1,0];
  let phase=0, timer;
  function advance() {
    diagram.dataset.position = positions[phase];
    diagram.classList.toggle("return",phase>=4);
    $('step').textContent='0'+(phase+1)+' / 07';
    $('stage').textContent=phases[phase];
    phase=(phase+1)%phases.length;
  }
  function animate(play) {
    clearInterval(timer);
    timer=null;
    if(play) {
      timer=setInterval(advance,1700);
    }
    $('play').dataset.state=play?'playing':'paused';
    $('play').setAttribute('aria-label',(play?'Pause':'Play')+' illustration');
  }
  advance();
  animate(motion.matches);
  $('play').onclick=()=>animate(!timer);
  motion.addEventListener('change',()=>animate(motion.matches));

  // Split each route's monthly totals into daily amounts without losing units.
  const weights=[39,36,45,42,14,12,38,41,51,40,46,17,12,41,47,45,55,51,21,16,47,51,56,49,18,15,14,22,54,61,48];
  const intervals=weights.length-1;
  const sum=values=>values.reduce((a,b)=>a+b,0);
  function distribute(total,pattern){
    const scale=total/sum(pattern);
    let cumulative=0;
    return pattern.map(weight=>{
      const start=Math.round(cumulative);
      cumulative+=scale*weight;
      return Math.round(cumulative)-start;
    });
  }
  const traffic=decemberRoutes.map((route,i)=>({
    ...route,
    requests:distribute(route.received,weights.map((w,j)=>w+i*((j*7)%11-5))),
    data:distribute(route.kb,weights.map((w,j)=>w*(1+((j*13+i*3)%19)/17)))
  }));
  // Both charts use the same daily request counts.
  const points=weights.map((_,i)=>[580*i/intervals,150-sum(traffic.map(r=>r.requests[i]))/40]);
  const line='M'+points.map(p=>p.join(',')).join(' L');
  $('mini-line').setAttribute('d',line);
  $('mini-area').setAttribute('d',line+' L580 150H0Z');
  const tabs=document.querySelectorAll('.chart-tabs button');
  let metric=0, series, maximum;
  function inspectDay(){
    const i=Number($('day').value)-1;
    const value=i+1+' Dec · '+fmt(series[i])+(metric?' kB protected':' requests');
    $('daily').textContent=value;
    $('day').setAttribute('aria-valuetext',value);
    $('cursor').style.left=i*100/intervals+'%';
    $('cursor').style.top=(1-series[i]/maximum)*100+'%';
  }
  function dashboard(){
    const route=$('route').selectedIndex;
    const active=route?[traffic[route-1]]:traffic;
    const {received, entries, duplicates, recorded, missing, rate} = recordingStats(active);
    $('volume').textContent=fmt(received);
    $('redactions').textContent=fmt(sum(active.map(r=>r.redacted)));
    $('saved').textContent=fmt(sum(active.map(r=>sum(r.data)))/1000)+' MB';
    $('percent').textContent=rate;
    $('missing').textContent=missing;
    $('unique').textContent=fmt(recorded);
    $('duplicates').textContent=duplicates;
    $('records').textContent=fmt(entries);
    document.querySelector('#reconcile p').textContent =
      fmt(entries)+' decision entries − '+duplicates+' duplicate'+(duplicates===1?'':'s')+' = '+fmt(recorded)+' requests with a decision. '+
      fmt(recorded)+' ÷ '+fmt(received)+' received by Visor = '+rate+'.';
    document.querySelector('#breakdown tbody').innerHTML=weights.map((_,i)=>
      '<tr><th scope="row">'+(i+1)+'</th><td>'+fmt(sum(active.map(r=>r.requests[i])))+'</td><td>'+fmt(sum(active.map(r=>r.data[i])))+'</td></tr>'
    ).join('');
    $('gaps').innerHTML=route?investigations[route-1]:investigations.join('');
    draw();
  }
  const plot=document.querySelector('.graph svg');
  let chartVisible=false;
  function revealChart(){
    if(!motion.matches || !chartVisible) return;
    plot.getAnimations().forEach(animation=>animation.cancel());
    plot.animate([{clipPath:'inset(0 100% 0 0)'},{clipPath:'inset(0 0 0 0)'}],
      {duration:640,easing:'cubic-bezier(.22,.7,.26,1)'});
  }
  const visibility=new IntersectionObserver(entries=>{
    if(entries[0].isIntersecting){
      chartVisible=true;
      revealChart();
      visibility.disconnect();
    }
  },{threshold:.2});
  visibility.observe(plot);
  motion.addEventListener('change',()=>plot.getAnimations().forEach(animation=>animation.cancel()));
  function draw(){
    const route=$('route').selectedIndex;
    const active=route?[traffic[route-1]]:traffic;
    tabs.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===metric)));
    series=weights.map((_,i)=>sum(active.map(r=>(metric?r.data:r.requests)[i])));
    const step=metric?10:100;
    maximum=Math.ceil(Math.max(...series)/(4*step))*4*step;
    $('scale').innerHTML=[4,3,2,1,0].map(i=>'<span>'+fmt(maximum*i/4)+'</span>').join('');
    const path='M'+series.map((n,i)=>[600*i/intervals,200*(1-n/maximum)].join(',')).join(' L');
    $('trend').setAttribute('d',path);
    $('area').setAttribute('d',path+' L600 200H0Z');
    revealChart();
    inspectDay();
  }
  $('route').onchange=dashboard;
  tabs.forEach((b,i)=>b.onclick=()=>{metric=i;draw();});
  $('day').oninput=inspectDay;
  $('day').onpointermove=e=>{
    if(e.pointerType==='mouse'&&!e.buttons){
      $('day').value=1+intervals*e.offsetX/e.currentTarget.clientWidth;
      inspectDay();
    }
  };
  dashboard();
  $('reset-demo').addEventListener('click', () => {
    $('activity').open = $('breakdown').open = $('reconcile').open = false;
    $('route').selectedIndex = metric = 0;
    $('day').value = weights.length;
    dashboard();
  });

  // Keep links from the sample verification and documentation pages useful.
  function showActivity() {
    if (location.hash === '#activity' || location.hash === '#evidence-review') {
      $('activity').open = true;
    }
  }
  document.querySelector('.recording-summary a').addEventListener('click', () => {
    $('activity').open = true;
    $('route').selectedIndex = 0;
    dashboard();
  });
  showActivity();
  window.addEventListener('hashchange', showActivity);
}

const domains=['Visibility','Data protection','Accountability'];
const questions=[
  [0,'Do you know which AI models are being used across your organisation?','Model inventory','List every AI model, the apps using it and the team responsible.'],
  [0,'Can you identify what information is being shared with AI providers?','Data flows','Map the data fields sent to each provider and classify sensitive fields.'],
  [1,'Can you prevent sensitive information from reaching external AI models?','Sensitive inputs','Test a redaction rule using fictional personal data before sending requests.'],
  [1,'Are AI-generated responses checked against your organisation’s policies?','Response controls','Define blocked response types and test them before showing replies to users.'],
  [0,'Can you identify AI interactions that have bypassed your monitoring?','Monitoring gaps','Compare an independent log of all AI requests with Visor’s intake IDs for the same period.'],
  [2,'Can you investigate an individual AI interaction?','Traceability','Use a shared interaction ID to trace an example from request to response.'],
  [1,'Are your safeguards retested when your AI systems change?','Regression testing','Run policy tests after each model, prompt or integration change.'],
  [2,'Can you provide customers with evidence of your AI governance controls?','Customer evidence','Prepare a dated summary of controls, test results and unresolved gaps.'],
  [2,'Are high-risk interactions escalated to a named person?','Escalation','Assign an owner and rehearse a high-risk alert with a response deadline.'],
  [2,'Can you demonstrate how AI-related incidents have been resolved?','Incident records','Document containment, the corrective action and the evidence that the fix worked.']
];
const answers=['Yes','Partially','No','Unsure'];
const key='visor-assessment-v1';
function stored(){
  try {
    const list=JSON.parse(sessionStorage.getItem(key));
    if(Array.isArray(list)&&list.length===10&&list.every(i=>Number.isInteger(i)&&i>=0&&i<4))return list;
  }catch{}
  return [];
}
if($('quiz')){
  const past=stored();
  $('questions').innerHTML=questions.map(([d,q],i)=>'<fieldset><legend>'+(i+1)+'. '+q+'</legend>'+
    answers.map((a,j)=>'<label><input type="radio" name="q'+i+'" value="'+j+'" required '+(past[i]===j?'checked':'')+'>'+a+'</label>').join('')+'</fieldset>').join('');
  const update=()=>{$('completed').textContent=document.querySelectorAll('#quiz :checked').length+' of 10 answered';};
  update();
  $('quiz').onchange=update;
  $('quiz').onsubmit=e=>{
    e.preventDefault();
    const data=Array.from(new FormData(e.target).values(),Number);
    try{
      sessionStorage.setItem(key,JSON.stringify(data));
      location.href='results.html';
    }catch{
      const local=document.createElement('div');
      local.id='results';
      $('quiz').replaceWith(local);
      renderResults(data);
      local.scrollIntoView();
    }
  };
}
function renderResults(data){
  if(!data.length){
    $('results').textContent='Complete the assessment in this tab to see your results.';
    return;
  }
  const score=d=>{
    const values=data.map((a,i)=>[questions[i][0],[2,1,0,0][a]]).filter(([domain])=>d===-1||domain===d);
    return Math.round(values.reduce((sum,[,p])=>sum+p,0)*50/values.length);
  };
  const gaps=questions.map(([d,q,title,next],i)=>({title,next,a:data[i],d})).filter(x=>x.a!==0).sort((a,b)=>b.a-a.a);
  $('results').innerHTML='<strong class="big">'+score(-1)+'%</strong><p>Overall readiness · Based on your answers</p>'+
    domains.map((name,d)=>'<div class="score">'+name+' <b>'+score(d)+'%</b><progress aria-label="'+name+'" value="'+score(d)+'" max="100"></progress></div>').join('')+
    '<h2>Recommended next steps</h2>'+(gaps.length?'<p>Review these '+gaps.length+' areas, starting with controls you could not confirm.</p>'+gaps.map(x=>'<article class="gap"><strong>'+x.title+' · '+answers[x.a]+'</strong><p>'+x.next+'</p></article>').join(''):'<p>You confirmed all ten controls. Validate those answers with a sample audit and repeat this assessment after your next release.</p>')+
    '<h3>How scoring works</h3><p>Yes = 2, Partially = 1, No or Unsure = 0. Overall readiness is the percentage of 20 points earned. Visibility uses questions 1, 2 and 5, data protection 3, 4 and 7, and accountability 6, 8, 9 and 10. Each domain uses its own maximum, rounded to the nearest percentage point.</p><p>This indicative self-assessment cannot establish compliance. Unsure flags missing evidence. Your answers are never sent with an early access registration.</p><div class="actions"><button class="dark" id="discuss">Join the waitlist <svg aria-hidden="true"><use href="#arr"/></svg></button><button id="clear">Clear results</button></div>';
  $('discuss').onclick=e=>openPanel('access',e.target);
  $('clear').onclick=()=>{try{sessionStorage.removeItem(key);}catch{}location.replace('assessment.html');};
}
if($('results'))renderResults(stored());

const workflow = $('workflow');
if (workflow) {
  const examples = [
    ['Help desk', 'An agent asks for a draft reply to a returns query.',
     'The proxy removes the customer’s email and order number before forwarding the question.',
     'Draft a reply using the question and the approved returns policy.',
     'Check for contact details, return the draft to the agent and log the redaction against the ticket ID.'],
    ['Intranet', 'An employee includes their staff number in a question about parental leave.',
     'The local gateway redacts the staff number before the question leaves the device.',
     'Summarise the policy using only the passages the employee can already access.',
     'Return the summary with source references and log the redaction without storing the staff number.'],
    ['Applicant tracking system', 'A recruiter includes an applicant’s phone number in a prompt for an interview invitation.',
     'An endpoint hook blocks the prompt on the recruiter’s device.',
     'Visor would forward nothing. No draft is generated.',
     'Ask the recruiter to remove the phone number and try again. Record the block without the original prompt.']
  ];
  function showConnection() {
    const example = examples[workflow.selectedIndex];
    ['source-name','source-info','policy-info','model-info','return-info'].forEach((id,i) => {
      $(id).textContent = example[i];
    });
  }
  workflow.addEventListener('change', showConnection);
  showConnection();
}
