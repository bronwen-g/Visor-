'use strict';
(() => {
  const get = id => document.getElementById(id);
  const code = get('code');
  const colour = get('colour');
  const tabs = [...document.querySelectorAll('.languages button')];
  const rows = [...document.querySelectorAll('.simulation li')];
  const copyLabel = get('copy-code').querySelector('span');
  const copyButton=get('copy-code');
  const progress = get('progress');
  const run = get('run-code');
  const examples = [
    ['example.py', `# Example only · Proposed Visor API
message = "Email me at sam@example.com"
policy = "redact"

result = visor.protect(
    message=message,
    policy=policy
)
print(result)`],
    ['example.js', `// Example only · Proposed Visor API
const message = "Email me at sam@example.com";
const policy = "redact";

const result = await visor.protect({
  message,
  policy
});
console.log(result);`],
    ['example.go', `// Example only · Proposed Visor API
message := "Email me at sam@example.com"
policy := "redact"

result, err := visor.Protect(message, policy)
if err != nil {
    return err
}
fmt.Println(result)`]
  ];
  const drafts = examples.map(item => item[1]);
  let active = 0, timer, copyTimer, revision = 0;

  function syncScroll() {
    colour.scrollTop = code.scrollTop;
    colour.scrollLeft = code.scrollLeft;
  }
  function highlight() {
    const tokens = /(#[^\n]*|\/\/[^\n]*)|("(?:\\.|[^"\\\n])*"?)|\b(const|await|if|return|nil)\b|\b(\w+)(?=\()/g;
    let index=0;
    colour.replaceChildren();
    for (const match of code.value.matchAll(tokens)) {
      const token=document.createElement('span');
      token.className=match[1]?'comment':match[2]?'literal':match[3]?'keyword':'call';
      token.textContent=match[0];
      colour.append(code.value.slice(index,match.index),token);
      index=match.index+match[0].length;
    }
    colour.append(code.value.slice(index)+'\n');
    syncScroll();
  }
  function update() {
    revision++;
    clearTimeout(timer);
    clearTimeout(copyTimer);
    copyButton.classList.remove('confirmed');copyLabel.textContent='Copy code';
    drafts[active]=code.value;
    run.disabled=false;
    progress.textContent='';
    const hints=['Run the example to check the message.','See what the model would receive.','Review the simulated reply.'];
    rows.forEach((row,i)=>{
      row.classList.remove('arrived','pending');
      row.querySelector('p').textContent=hints[i];
    });
    highlight();
  }
  function select(i) {
    active=i;
    tabs.forEach((tab,j)=>{
      tab.tabIndex=i===j?0:-1;
      tab.setAttribute('aria-selected',String(i===j));
    });
    get('source').setAttribute('aria-labelledby',tabs[i].id);
    get('filename').textContent=examples[i][0];
    code.value=drafts[i];
    code.scrollTop=code.scrollLeft=0;
    update();
  }
  tabs.forEach((tab,i)=>{
    tab.onclick=()=>select(i);
    tab.onkeydown=e=>{
      const target={ArrowLeft:(i+2)%3,ArrowRight:(i+1)%3,Home:0,End:2}[e.key];
      if(typeof target==='number'){
        e.preventDefault();
        select(target);
        tabs[target].focus();
      }
    };
  });
  code.oninput=update;
  code.onscroll=syncScroll;
  get('reset-code').onclick=()=>{drafts[active]=examples[active][1];select(active);};
  get('copy-code').onclick=async()=>{
    const current=revision;
    clearTimeout(copyTimer);
    try {
      await navigator.clipboard.writeText(code.value);
      if(current!==revision)return;
      copyLabel.textContent='Copied';
      copyButton.classList.add('confirmed');
    } catch {
      if(current!==revision)return;
      code.focus();
      code.select();
      copyLabel.textContent='Selected';
      progress.textContent='Use your device’s Copy command.';
    }
    copyTimer=setTimeout(()=>{copyButton.classList.remove('confirmed');copyLabel.textContent='Copy code';},2400);
  };

  // Accept only edits to the two quoted literals. Never interpret pasted code.
  function readFields(){
    const fields=[];
    const normalise = text => text.replace(/"([^"\n\\]*)"/g,(_,value)=>{
      fields.push(value);
      return '""';
    }).trim();
    const template=examples[active][1].replace(/"[^"]*"/g,'""');
    if(normalise(code.value)!==template || fields.length!==2)
      throw Error('Edit only the two quoted values. Use Reset to restore the example.');
    if(!fields[0].trim()||fields[0].length>500)throw Error('Use a message of 1–500 characters.');
    if(!['redact','block'].includes(fields[1]))throw Error('Choose “redact” or “block” for policy.');
    return fields;
  }
  run.onclick=()=>{
    let message,policy;
    try { [message,policy]=readFields(); }
    catch(error){progress.textContent=error.message;return;}
    let count=0;
    const filtered=message.replace(/[\w.+-]+@[\w.-]+\.[a-z]{2,}|(?:\+44|\b0)7(?:[ -]?\d){9}\b/gi,()=>{
      count++;
      return '[REDACTED]';
    });
    const blocked=count>0 && policy==='block';
    const decision=count===0?'Allowed · No matching fields':(blocked?'Blocked':'Redacted')+' · '+count+' sensitive field'+(count===1?'':'s');
    const results=[decision,blocked?'Stopped before model access.':filtered,
      blocked?'Request denied by the selected policy.':count?'I can help here without your contact details.':'Message received. How can I help?'];
    run.disabled=true;
    progress.textContent='Simulating…';
    if (matchMedia('(max-width:910px)').matches) {
      document.querySelector('.runbar').scrollIntoView({block:'start',behavior:motion.matches?'smooth':'instant'});
    }
    rows.forEach(row=>{row.classList.remove('arrived');row.querySelector('p').textContent='Waiting…';row.classList.add('pending');});
    function show(i){
      rows[i].querySelector('p').textContent=results[i];
      rows[i].classList.remove('pending');
      rows[i].classList.add('arrived');
      if(i<2)timer=setTimeout(()=>show(i+1),motion.matches?480:0);
      else {run.disabled=false;progress.textContent='Simulation complete';}
    }
    timer=setTimeout(()=>show(0),motion.matches?230:0);
  };
  select(0);
})();
