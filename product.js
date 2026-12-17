'use strict';
const $ = id => document.getElementById(id);
const scenarios = [
  ['My name is ', 'James Smith', ', my phone number is ', '07700 900123', ' and I need help understanding my recent assessment results.',
   'Name and phone number', 'Assessment summary · A-04', 'Fractions 6/10. Focus on equivalent fractions.', 'You scored 6 out of 10 on fractions. Would you like to practise finding equivalent fractions?'],
  ['I’m ', 'Aisha Green', '. Please explain the fee on account ', '00001234', '.',
   'Name and account number', 'Fee schedule · F-12', 'Replacement card fee £5.', 'The replacement card fee is £5. If you did not request a card, contact your bank.'],
  ['My name is ', 'Luca Bell', '. Can you confirm the interview format for ', 'luca@example.com', '?',
   'Name and email address', 'Interview guide · R-21', 'First round, 30-minute video call.', 'The first interview is a 30-minute video call.'],
  ['My email is ', 'sam@example.com', ' and my phone number is ', '07700 900456', '. Can I return an unopened item?',
   'Email address and phone number', 'Returns guide · S-08', 'Unopened goods may be returned within 30 days.', 'Yes. You can return the unopened item within 30 days.']
];

function renderDemo(protectedMode) {
  const s = scenarios[$('industry').selectedIndex];
  document.querySelectorAll('.switch button').forEach((b,i) => b.setAttribute('aria-pressed', String(Boolean(i) === protectedMode)));
  const message = hide => s.slice(0,5).map((v,i) => i%2 ? '<mark>'+(hide?'[REDACTED]':v)+'</mark>' : v).join('');
  $('original').innerHTML = message(false);
  $('output').innerHTML = message(protectedMode);
  $('output').classList.toggle('clean',protectedMode);
  $('verdict').innerHTML = protectedMode ?
    '<strong>Personal information detected</strong><br>2 sensitive data fields identified<br>✓ Information redacted · Policy applied · Interaction recorded' :
    '<strong>Full message shared</strong><br>Both sensitive fields reach the model. No Visor policy or decision record applies.';
  $('record').hidden = !protectedMode;
  $('record').open = $('trace').open = false;
  const timestamp = new Date().toISOString().replace('T',' ').slice(0,19)+' UTC';
  const id = Math.random().toString(16).slice(2,10).toUpperCase();
  $('record').querySelector('dl').innerHTML = protectedMode ?
    '<dt>Policy</dt><dd>IN-01 · Remove personal data</dd><dt>Timestamp</dt><dd>'+timestamp+'</dd><dt>Action</dt><dd>Redact two fields</dd><dt>Interaction ID</dt><dd>SIM-'+id+'</dd>' : '';
  $('checks').textContent = protectedMode ? s[5] : 'No checks applied';
  const steps = [
    'The app supplies the message and a reference to the current task.',
    s[5] + (protectedMode ? ' removed before model access.' : ' visible to the model.'),
    'The simulated model reads one source using the task reference. No other records or web pages are accessed.',
    s[6] + ' — ' + s[7],
    protectedMode ? 'OUT-02 checks the reply for contact details. Check passed and decision recorded.' : 'The draft returns without a Visor response check.',
    'Reply to the user — “'+s[8]+'”'
  ];
  $('trace').querySelector('ol').innerHTML = steps.map(text=>'<li>'+text+'</li>').join('');
}

// Fictional incidents stay in this page. Neither escalation nor approval contacts anyone.
const incidents = [
  {
    risk: 'Sensitive information detected', severity: 'High', action: 'Request blocked',
    owner: 'Data Protection Lead', minutes: 5, feature: 'AI tutor',
    next: 'Pause the AI tutor',
    evidence: 'The AI tutor tried to send a pupil’s assessment with their contact details. Visor blocked the request before it reached the model.',
    check: 'All 12 test requests containing contact details were blocked.'
  },
  {
    risk: 'Access outside the current task', severity: 'High', action: 'Access restricted',
    owner: 'Security Lead', minutes: 5, feature: 'Results assistant',
    next: 'Pause the results assistant',
    evidence: 'The results assistant tried to read another pupil’s assessment. Visor restricted access to the current pupil’s records.',
    check: 'All 8 attempts to read another pupil’s records were denied.'
  },
  {
    risk: 'Unapproved advice in a reply', severity: 'Medium', action: 'Reply withheld',
    owner: 'Learning Lead', minutes: 15, feature: 'AI feedback',
    next: 'Pause AI feedback',
    evidence: 'AI feedback suggested a change to a grade without teacher approval. Visor withheld the reply before the pupil saw it.',
    check: 'All 10 replies suggesting grade changes were held for review.'
  }
];

function setupControlCentre() {
  const register = $('risks');
  const initialInterventions = 1290;
  const announce = message => { $('changes').textContent = message; };
  function count() {
    const remaining = register.querySelectorAll('.risk:not(.resolved)').length;
    const interventions = initialInterventions + register.querySelectorAll('.risk.contained').length;
    for (const id of ['active-risks','unresolved','mini-risks','mini-incidents']) {
      $(id).textContent = remaining;
    }
    $('interventions').textContent = $('mini-actions').textContent = interventions.toLocaleString('en-GB');
  }

  const cancellations = [];
  function addRisk(item, index) {
    const row = $('incident').content.firstElementChild.cloneNode(true);
    const get = name => row.querySelector('.'+name);
    const panel = get('case');
    const status = get('risk-status');
    const investigate = get('investigate');
    const pause = get('pause');
    const escalate = get('escalate');
    const skip = get('skip-deadline');
    const retest = get('retest');
    const approve = get('approve');
    const restart = get('restart');
    const note = get('progress-note');
    row.open = index === 0;
    get('risk-title').textContent = item.risk;
    get('severity').textContent = item.severity;
    get('severity').classList.toggle('high', item.severity === 'High');
    status.textContent = 'Awaiting acknowledgement';
    get('action-taken').textContent = item.action;
    get('owner').textContent = item.owner;
    // Start the deadline on first viewing, and keep it running if the row closes.
    let timer;
    const observer = new IntersectionObserver(entries => {
      if (!panel.isConnected || !row.open || skip.hidden || !entries.some(e => e.isIntersecting)) return;
      observer.disconnect();
      timer = setTimeout(() => refer(true), item.minutes * 60000);
    });
    function stopDeadline() {
      observer.disconnect();
      clearTimeout(timer);
      skip.hidden = true;
      escalate.disabled = true;
    }
    cancellations.push(stopDeadline);

    get('deadline').textContent = item.minutes+' minutes';
    get('recommendation').textContent = item.next;
    get('reason').textContent = 'No response in '+item.minutes+' minutes? Visor escalates automatically.';
    const evidence = get('evidence');
    evidence.textContent = item.evidence;
    evidence.id = 'evidence-'+index;
    investigate.setAttribute('aria-controls',evidence.id);
    investigate.onclick = () => {
      evidence.hidden = !evidence.hidden;
      investigate.setAttribute('aria-expanded',String(!evidence.hidden));
      if (!evidence.hidden) evidence.scrollIntoView({block:'nearest'});
    };

    function refer(automatic) {
      const focused = document.activeElement;
      stopDeadline();
      status.textContent = pause.disabled ? 'Paused · Escalated' : 'Escalated';
      const message = automatic
        ? 'No response within '+item.minutes+' minutes. Visor automatically escalated to the '+item.owner+'.'
        : 'Escalated to the '+item.owner+' for review.';
      get('reason').textContent = message;
      announce(item.feature+'. '+message);
      if (focused === skip || focused === escalate) {
        [pause, retest, approve].find(button => !button.disabled).focus({preventScroll:true});
        get('reason').scrollIntoView({block:'nearest'});
      }
    }
    skip.onclick = () => refer(true);
    escalate.onclick = () => refer(false);

    pause.onclick = () => {
      pause.disabled = true;
      row.classList.add('contained');
      status.textContent = 'Paused · '+status.textContent;
      get('action-taken').textContent = item.action+' · Feature paused';
      get('recommendation').textContent = 'Retest safeguards';
      get('recovery').hidden = false;
      note.textContent = item.feature+' paused. Restart requires a successful retest and approval from the '+item.owner+'.';
      count();
      announce(note.textContent);
      retest.focus({preventScroll:true});
      get('recovery').scrollIntoView({block:'nearest'});
    };
    retest.onclick = () => {
      retest.textContent = 'Retest passed';
      retest.disabled = true;
      approve.disabled = false;
      get('recommendation').textContent = 'Get owner approval';
      note.textContent = item.check+' The '+item.owner+' must approve the restart.';
      announce(note.textContent);
      approve.focus();
    };
    approve.onclick = () => {
      if (!skip.hidden) get('escalation').hidden = true;
      stopDeadline();
      approve.textContent = 'Owner approved';
      approve.disabled = true;
      restart.disabled = false;
      get('recommendation').textContent = 'Restart the feature';
      status.textContent = 'Restart authorised';
      note.textContent = 'The '+item.owner+' reviewed the passing tests and authorised the restart.';
      announce(note.textContent);
      restart.focus();
    };
    restart.onclick = () => {
      row.classList.add('resolved');
      status.textContent = 'Resolved';
      get('action-taken').textContent = item.action+' · Feature restored';
      get('recommendation').textContent = 'Continue monitoring';
      restart.disabled = true;
      restart.textContent = 'Restarted';
      note.textContent = item.feature+' restarted. Retest results and approval from the '+item.owner+' recorded.';
      count();
      announce(note.textContent);
      row.querySelector('summary').focus();
    };
    register.append(row);
    observer.observe(panel);
  }

  function reset() {
    cancellations.forEach(cancel => cancel());
    cancellations.length = 0;
    register.replaceChildren();
    incidents.forEach(addRisk);
    count();
  }
  $('reset-demo').onclick = () => {
    reset();
    announce('Simulation reset. Three unresolved incidents.');
  };
  reset();
}
if ($('risks')) setupControlCentre();

const routes = [
  ['Tutor','/tutor','NB-1842','04 Dec · 09:14','The app logged a request, but no decision matches its ID. Compare the app and gateway logs for a missing ID.'],
  ['Results','/results','NB-5237','13 Dec · 14:02','A retry was logged. Check whether its decision was attached to the first attempt.'],
  ['Feedback','/feedback','NB-9718','26 Dec · 11:46','No decision is present in the export. Check the export window and reconcile the source log.']
];
if ($('industry')) {
  const modeButtons = document.querySelectorAll('.switch button');
  modeButtons.forEach((button,index) => button.onclick = () => renderDemo(index===1));
  $('industry').onchange = () => renderDemo(modeButtons[1].getAttribute('aria-pressed')==='true');
  renderDemo(true);
  const investigations = routes.map(([name,path,id,time,note]) =>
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
  const traffic=[[60000,720,3640,2],[25000,310,1920,1],[15000,210,840,0]].map(([requests,redacted,kb,duplicates],i)=>({
    redacted,duplicates,
    requests:distribute(requests,weights.map((w,j)=>w+i*((j*7)%11-5))),
    data:distribute(kb,weights.map((w,j)=>w*(1+((j*13+i*3)%19)/17)))
  }));
  // Both charts use the same daily request counts.
  const points=weights.map((_,i)=>[580*i/intervals,150-sum(traffic.map(r=>r.requests[i]))/40]);
  const line='M'+points.map(p=>p.join(',')).join(' L');
  $('mini-line').setAttribute('d',line);
  $('mini-area').setAttribute('d',line+' L580 150H0Z');
  const fmt=n=>n.toLocaleString('en-GB');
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
    const total=sum(active.map(r=>sum(r.requests)));
    const unique=total-active.length;
    const duplicates=sum(active.map(r=>r.duplicates));
    $('volume').textContent=fmt(total);
    $('redactions').textContent=fmt(sum(active.map(r=>r.redacted)));
    $('saved').textContent=fmt(sum(active.map(r=>sum(r.data)))/1000)+' MB';
    $('percent').textContent=(100*unique/total).toFixed(3)+'%';
    $('missing').textContent=active.length;
    $('unique').textContent=fmt(unique);
    $('duplicates').textContent=duplicates;
    $('records').textContent=fmt(unique+duplicates);
    document.querySelector('#reconcile p').textContent =
      fmt(unique+duplicates)+' records − '+duplicates+' duplicate'+(duplicates===1?'':'s')+' = '+fmt(unique)+' unique matches. '+
      fmt(total)+' expected − '+fmt(unique)+' matched = '+active.length+' unaccounted for.';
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
  showActivity();
  window.addEventListener('hashchange', showActivity);
}

const domains=['Visibility','Data protection','Accountability'];
const questions=[
  [0,'Do you know which AI models are being used across your organisation?','Model inventory','List every AI model, the apps using it and the team responsible.'],
  [0,'Can you identify what information is being shared with AI providers?','Data flows','Map the data fields sent to each provider and classify sensitive fields.'],
  [1,'Can you prevent sensitive information from reaching external AI models?','Sensitive inputs','Test a redaction rule using fictional personal data before sending requests.'],
  [1,'Are AI-generated responses checked against your organisation’s policies?','Response controls','Define blocked response types and test them before showing replies to users.'],
  [0,'Can you identify AI interactions that have bypassed your monitoring?','Monitoring gaps','Compare unique request IDs in application logs with governance decisions.'],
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
     'A managed API hook detects the phone number and blocks the prompt on the device.',
     'The provider receives nothing. No draft is generated.',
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
