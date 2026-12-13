'use strict';
const LEGACY_PLAN=[{day:'Segunda',title:'Inferiores A',focus:'Quadríceps e interno de coxa',cardio:'15 min de bicicleta',minutes:15,items:[['Leg press 45°','3 × 10–12'],['Cadeira extensora','3 × 12'],['Cadeira adutora','3 × 12–15'],['Cadeira flexora','3 × 12'],['Cadeira abdutora','2 × 15'],['Panturrilha na máquina','3 × 15']]},{day:'Quarta',title:'Superiores',focus:'Costas, peito, ombros e braços',cardio:'25 min de esteira',minutes:25,items:[['Puxada alta na polia','3 × 10–12'],['Remada baixa na máquina','3 × 10–12'],['Supino na máquina','3 × 10–12'],['Desenvolvimento de ombros','2 × 10–12'],['Tríceps na polia com corda','3 × 12'],['Rosca bíceps na máquina','3 × 12']]},{day:'Sexta',title:'Inferiores B + braços',focus:'Glúteos, posteriores e braços',cardio:'20 min de esteira ou bicicleta',minutes:20,items:[['Hip thrust na máquina','3 × 10–12'],['Leg press 45°','3 × 12'],['Cadeira flexora','3 × 12'],['Cadeira adutora','3 × 15'],['Cadeira abdutora','2 × 15'],['Tríceps na polia com barra','2 × 12'],['Rosca bíceps na polia','2 × 12']]}];

const NEW_PLAN=[{"day":"Segunda","title":"Treino A","focus":"Quadríceps, adutores e glúteos","minutes":25,"cardio":"25 min de esteira","items":[["Agachamento hack","3 × 10–12"],["Leg press 45°","3 × 10–12"],["Cadeira extensora","3 × 12"],["Cadeira adutora","4 × 12–15"],["Elevação pélvica","3 × 10–12"],["Panturrilha na máquina","3 × 15"],["Abdominal","3 × 15"]]},{"day":"Quarta","title":"Treino B","focus":"Superiores completos","minutes":30,"cardio":"30 min de esteira","items":[["Puxada alta","3 × 10–12"],["Remada articulada","3 × 12"],["Supino máquina","3 × 12"],["Desenvolvimento máquina","3 × 12"],["Elevação lateral","3 × 12"],["Tríceps na polia com corda","3 × 12"],["Tríceps na polia com barra","2 × 12"],["Rosca Scott","3 × 12"]]},{"day":"Sexta","title":"Treino C","focus":"Posteriores, glúteos e braços","minutes":25,"cardio":"25 min de esteira","items":[["Mesa flexora","3 × 10–12"],["Stiff com halteres","3 × 12"],["Elevação pélvica","3 × 10–12"],["Cadeira abdutora","3 × 15"],["Cadeira adutora","3 × 15"],["Tríceps na polia","3 × 12"],["Rosca martelo","3 × 12"],["Abdominal","3 × 15"]]}];
function migrate(old,legacy,plan,now){
  const clone=x=>JSON.parse(JSON.stringify(x));
  const cycles=[];
  if(old && old.records && typeof old.records==='object' && !Array.isArray(old.records)){
    cycles.push({id:'legacy-v1',name:'Ciclo anterior',plan:clone(legacy),records:clone(old.records),legacy:true,original:clone(old),createdAt:null});
  }
  cycles.push({id:'cycle-v2-first',name:'Novo ciclo · 8 semanas',plan:clone(plan),records:{},createdAt:now});
  return {cycles,active:'cycle-v2-first',week:1,day:0,weights:Array.isArray(old?.weights)?clone(old.weights):[]};
}

const STORAGE='meu-treino-v3', OLD='meu-treino-v1', PREVIOUS='meu-treino-v2';
const $=id=>document.getElementById(id), clone=x=>JSON.parse(JSON.stringify(x));
const date=()=>new Date().toISOString(), today=()=>{const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')};
const uid=()=>date()+'-'+Math.random().toString(36).slice(2,9);
let state, blocked=false;
const bounded=(v,min,max)=>Math.max(min,Math.min(max,Math.trunc(Number(v)||min)));
const obj=x=>x&&typeof x==='object'&&!Array.isArray(x);
function validPlan(p){return Array.isArray(p)&&p.length===3&&p.every(d=>obj(d)&&typeof d.day==='string'&&typeof d.title==='string'&&typeof d.focus==='string'&&typeof d.cardio==='string'&&Number.isFinite(d.minutes)&&d.minutes>=0&&Array.isArray(d.items)&&d.items.length>0&&d.items.every(i=>Array.isArray(i)&&typeof i[0]==='string'&&i[0].trim()&&typeof i[1]==='string'&&/^[1-9]\d? × [1-9]\d?(–[1-9]\d?)?$/.test(i[1])&&Number(i[1].split(' × ')[0])<=20));}
function validState(s){return obj(s)&&Array.isArray(s.cycles)&&s.cycles.length&&s.cycles.every(c=>obj(c)&&typeof c.id==='string'&&typeof c.name==='string'&&validPlan(c.plan)&&obj(c.records)&&Object.values(c.records).every(r=>obj(r)&&(!r.plan||validPlan([r.plan,r.plan,r.plan]))&&(!r.sets||obj(r.sets)&&Object.values(r.sets).every(a=>Array.isArray(a)&&a.every(obj)))))&&new Set(s.cycles.map(c=>c.id)).size===s.cycles.length&&s.cycles.some(c=>c.id===s.active)&&Array.isArray(s.weights)&&s.weights.every(obj);}
function freshState(){const id=uid();return {cycles:[{id,name:'Ciclo 1 · 8 semanas',plan:clone(NEW_PLAN),records:{},createdAt:date()}],active:id,week:1,day:0,weights:[]};}
try{const raw=localStorage.getItem(STORAGE);if(raw){state=JSON.parse(raw);if(!validState(state))throw Error('Dados inválidos');}else state=freshState();}catch(e){console.warn(e);blocked=true;state=freshState();}
state.week=bounded(state.week,1,8);state.day=bounded(state.day,0,2);
const cycle=()=>state.cycles.find(c=>c.id===state.active), key=()=>state.week+'-'+state.day;
const rec=(k=key(),c=cycle())=>c.records[k]||{checks:{},loads:{},sets:{},cardioDone:false,cardioMinutes:'',notes:'',done:false};
const planFor=(k=key(),c=cycle())=>rec(k,c).plan||c.plan[Number(k.split('-')[1])];
function save(){if(blocked){$('saveStatus').textContent='Não foi possível ler os dados existentes. Nada será sobrescrito. Exporte os dados originais.';return false;}try{localStorage.setItem(STORAGE,JSON.stringify(state));localStorage.removeItem(OLD);localStorage.removeItem(PREVIOUS);$('saveStatus').textContent='Salvo automaticamente neste aparelho.';return true;}catch(e){$('saveStatus').textContent='Não foi possível salvar. Exporte um backup!';return false;}}
function update(patch,redraw=true){if(blocked||cycle().legacy)return;const r=rec();cycle().records[key()]={...r,plan:r.plan||clone(planFor()),...patch,updatedAt:date()};save();if(redraw)render();}
function el(tag,cls,text){const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;}
function button(text,fn,cls='secondary'){const b=el('button',cls,text);b.type='button';b.onclick=fn;return b;}
function numberInput(value,label,step='0.1'){const n=el('input','load');n.type='number';n.min='0';n.step=step;n.inputMode=step==='1'?'numeric':'decimal';n.value=value??'';n.setAttribute('aria-label',label);return n;}
function norm(n){const a=n.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().replace(/\s+/g,' ');return ({'puxada alta na polia':'puxada alta','supino na maquina':'supino maquina','desenvolvimento de ombros':'desenvolvimento maquina'})[a]||a;}
function present(v){return v!==''&&v!==null&&v!==undefined&&Number.isFinite(Number(v))&&Number(v)>=0;}
function loadHistory(name,exclude=false){
 const rows=[];
 state.cycles.forEach((c,ci)=>Object.entries(c.records).sort(([a],[b])=>{const [aw,ad]=a.split('-').map(Number),[bw,bd]=b.split('-').map(Number);return aw-bw||ad-bd;}).forEach(([k,r])=>{
  if(exclude&&c.id===state.active&&k===key())return;
  const p=planFor(k,c);if(!p)return;
  p.items.forEach(([n],i)=>{if(norm(n)!==norm(name))return;
   const ss=(r.sets?.[i]||[]).filter(s=>present(s.load));
   const values=ss.length?ss.map(s=>Number(s.load)):present(r.loads?.[i])?[Number(r.loads[i])]:[];
   if(values.length){const times=ss.map(s=>s.at).filter(Boolean).sort();rows.push({label:'C'+(ci+1)+' S'+k.split('-')[0]+' '+['A','B','C'][Number(k.split('-')[1])],last:values[values.length-1],max:Math.max(...values),at:times[times.length-1]||r.updatedAt||c.createdAt||'',ci});}
  });
 }));
 return rows.sort((a,b)=>a.at.localeCompare(b.at)||a.ci-b.ci);
}
function setsFor(i,count,r=rec()){return Array.from({length:count},(_,j)=>({...r.sets?.[i]?.[j]}));}
function writeSet(i,j,count,patch,redraw=false){const ss=setsFor(i,count);ss[j]={...ss[j],...patch,at:date()};update({sets:{...rec().sets,[i]:ss}},redraw);}
const progression=['Adaptação e ajuste das cargas','Adaptação e ajuste das cargas','Aumento gradual das cargas','Aumento gradual das cargas','Progressão de cargas ou repetições','Progressão de cargas ou repetições','Consolidação e avaliação da evolução','Consolidação e avaliação da evolução'];
function render(){
 const c=cycle(),r=rec(),p=planFor(),locked=blocked||c.legacy;
 const records=Object.values(c.records),finished=records.filter(r=>r.done).length,minutes=records.reduce((s,r)=>s+(r.cardioDone?Math.max(0,Number(r.cardioMinutes)||0):0),0);
 $('total').textContent=finished+'/24';$('cardioTotal').textContent=minutes+' min';$('currentWeek').textContent=state.week+'/8';$('pct').textContent=Math.round(finished/24*100)+'%';$('ring').style.setProperty('--p',Math.min(100,finished/24*100)+'%');
 const picker=$('cycleSelect');picker.replaceChildren();state.cycles.forEach(x=>{const o=el('option','',x.name);o.value=x.id;picker.append(o)});picker.value=c.id;
 $('cycleHint').textContent=c.legacy?'Histórico da ficha anterior (somente leitura).':progression[state.week-1];
 $('editPlan').disabled=locked;$('newCycle').disabled=blocked;
 const weeks=$('weeks');weeks.replaceChildren();for(let w=1;w<=8;w++){const b=button(String(w),()=>{state.week=w;save();render()},'week'+(state.week===w?' active':'')+(c.plan.every((_,d)=>rec(w+'-'+d).done)?' complete':''));b.setAttribute('aria-label','Semana '+w);weeks.append(b);}
 const days=$('days');days.replaceChildren();c.plan.forEach((p,d)=>{const done=rec(state.week+'-'+d).done,b=button('',()=>{state.day=d;save();render()},'day'+(state.day===d?' active':'')+(done?' complete':''));b.append(el('span','',p.day),el('b','',done?'✓ Concluído':['Treino A','Treino B','Treino C'][d]));days.append(b)});
 $('dayLabel').textContent='SEMANA '+state.week+' · '+p.day.toUpperCase();$('workoutTitle').textContent=p.title;$('focus').textContent=p.focus;$('status').textContent=r.done?'Concluído':'Em aberto';$('status').className='tag'+(r.done?' complete':'');$('cardioPlan').textContent=p.cardio;
 const ex=$('exercises');ex.replaceChildren();
 p.items.forEach(([name,target],i)=>{
  const count=Number(target.split(' × ')[0]),ss=setsFor(i,count,r),row=el('div','exercise series-ex'),head=el('div','series-head'),check=el('input'),desc=el('div');
  const old=r.loads?.[i],h=loadHistory(name,true),last=h.length?h[h.length-1].last:null;
  check.type='checkbox';check.checked=c.legacy?!!r.checks?.[i]:ss.every(s=>s.done);check.disabled=locked;check.setAttribute('aria-label','Concluir exercício '+name);
  check.onchange=()=>{const done=check.checked,stamp=date();update({sets:{...rec().sets,[i]:setsFor(i,count).map(s=>({...s,done,at:stamp}))}})};
  desc.append(el('b','',name),el('small','',target+' repetições'+(last!==null?' · Última carga: '+last+' kg':'')));head.append(check,desc);row.append(head);
  if(c.legacy){row.append(el('small','',present(old)?'Carga registrada na ficha anterior: '+old+' kg (por exercício)':'Sem carga registrada'));ex.append(row);return;}
  const grid=el('div','series-grid');grid.append(el('span','','Série'),el('span','','Carga (kg)'),el('span','','Reps'),el('span','','Feita'));
  ss.forEach((s,j)=>{const load=numberInput(s.load,'Carga de '+name+' série '+(j+1)),reps=numberInput(s.reps,'Repetições de '+name+' série '+(j+1),'1'),done=el('input');load.placeholder=last===null?'—':String(last);reps.placeholder=target.split(' × ')[1];load.disabled=reps.disabled=done.disabled=locked;done.type='checkbox';done.checked=!!s.done;done.setAttribute('aria-label','Concluir série '+(j+1)+' de '+name);
   load.oninput=()=>writeSet(i,j,count,{load:load.value});load.onchange=()=>renderProgress();reps.oninput=()=>writeSet(i,j,count,{reps:reps.value});done.onchange=()=>writeSet(i,j,count,{done:done.checked},true);
   grid.append(el('span','',String(j+1)),load,reps,done);
  });row.append(grid);ex.append(row);
 });
 ['cardioDone','cardioMinutes','cardioSpeed','cardioDistance','notes','finish'].forEach(id=>$(id).disabled=locked);
 $('cardioDone').checked=!!r.cardioDone;['cardioMinutes','cardioSpeed','cardioDistance','notes'].forEach(id=>$(id).value=r[id]??'');
 $('finish').textContent=r.done?'Reabrir treino ↺':'Concluir treino ✓';$('finish').className='primary'+(r.done?' done':'');
 renderProgress();
}
$('cycleSelect').onchange=e=>{$('editor').hidden=true;$('cycleForm').hidden=true;state.active=e.target.value;state.week=1;state.day=0;save();render()};
$('newCycle').onclick=()=>{if(blocked)return;$('cycleName').value='Ciclo '+(state.cycles.length+1);$('cycleForm').hidden=false;};
$('cancelCycle').onclick=()=>{$('cycleForm').hidden=true;};
$('createCycle').onclick=()=>{if(blocked)return;const name=$('cycleName').value;if(!name.trim()){$('cycleName').focus();return;}$('cycleForm').hidden=true;const source=cycle().legacy?NEW_PLAN:cycle().plan,c={id:uid(),name:name.trim(),plan:clone(source),records:{},createdAt:date()};state.cycles.push(c);state.active=c.id;state.week=1;state.day=0;save();render()};
$('cardioDone').onchange=e=>update({cardioDone:e.target.checked,cardioMinutes:!rec().cardioMinutes&&e.target.checked?String(planFor().minutes):rec().cardioMinutes});
['cardioMinutes','cardioSpeed','cardioDistance','notes'].forEach(id=>$(id).oninput=e=>update({[id]:e.target.value},false));
$('finish').onclick=()=>update({done:!rec().done,completedAt:rec().done?null:date()});
let deadline=0,timer=null;
function tick(){const s=Math.max(0,Math.ceil((deadline-Date.now())/1000));$('timerDisplay').textContent=String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0');if(!s){clearInterval(timer);timer=null;$('timerDisplay').textContent='Descanso concluído!';try{navigator.vibrate?.(200)}catch(e){}}}
[60,90,120].forEach(s=>$('rest'+s).onclick=()=>{clearInterval(timer);deadline=Date.now()+s*1000;tick();timer=setInterval(tick,250)});
$('restStop').onclick=()=>{clearInterval(timer);timer=null;deadline=0;$('timerDisplay').textContent='00:00'};
document.addEventListener('visibilitychange',()=>{if(timer)tick()});
let editing=null,editingId=null;
function drawEditor(){const root=$('editorRows');root.replaceChildren();editing.forEach((p,d)=>{const card=el('div','editor-day');card.append(el('h3','','Treino '+['A','B','C'][d]));const field=(label,value,fn,type='text')=>{const l=el('label','field-label',label),n=el('input','load');n.type=type;n.value=value;if(type==='number'){n.min='0';n.step='1';}n.oninput=()=>fn(n.value);l.append(n);card.append(l)};
 field('Título',p.title,v=>p.title=v);field('Foco',p.focus,v=>p.focus=v);field('Cardio (descrição)',p.cardio,v=>p.cardio=v);field('Meta de cardio em minutos',p.minutes,v=>p.minutes=Number(v),'number');
 p.items.forEach((item,i)=>{const group=el('div','edit-item'),n=el('input','load'),s=el('input','load');n.value=item[0];s.value=item[1];n.setAttribute('aria-label','Nome do exercício');s.setAttribute('aria-label','Séries × repetições');n.oninput=()=>item[0]=n.value;s.oninput=()=>item[1]=s.value;group.append(n,s,button('Remover',()=>{p.items.splice(i,1);drawEditor()}));card.append(group)});
 card.append(button('+ Exercício',()=>{p.items.push(['Novo exercício','3 × 12']);drawEditor()}));root.append(card)});}
$('editPlan').onclick=()=>{if(blocked||cycle().legacy)return;editing=clone(cycle().plan);editingId=cycle().id;drawEditor();$('editor').hidden=false;$('editor').scrollIntoView({behavior:'smooth'})};
$('cancelEdit').onclick=()=>{$('editor').hidden=true;editing=null};
$('savePlan').onclick=()=>{if(blocked||!editing||editingId!==cycle().id){$('editor').hidden=true;return;}editing.forEach(p=>p.items.forEach(i=>{i[0]=i[0].trim();i[1]=i[1].trim().replace(/\s*[xX×]\s*/,' × ').replace(/\s*[-–]\s*/,'–')}));
 if(!validPlan(editing)){alert('Use nomes preenchidos, 1 a 20 séries e formato como 3 × 10–12. Cada dia deve ter ao menos um exercício.');return;}
 const c=cycle();Object.entries(c.records).forEach(([k,r])=>{if(!r.plan)r.plan=clone(planFor(k,c))});c.plan=clone(editing);save();$('editor').hidden=true;editing=null;render();};
function chart(root,rows,unit){root.replaceChildren();if(!rows.length){root.append(el('p','small','Ainda não há registros.'));return;}const max=Math.max(1,...rows.map(r=>r.value)),min=Math.min(0,...rows.map(r=>r.value));const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 320 130');svg.setAttribute('role','img');svg.setAttribute('aria-label','Gráfico de evolução em '+unit);const coords=rows.map((r,i)=>[15+(rows.length===1?145:i*290/(rows.length-1)),110-90*(r.value-min)/(max-min)]);const make=(tag,attrs)=>{const x=document.createElementNS('http://www.w3.org/2000/svg',tag);Object.entries(attrs).forEach(([k,v])=>x.setAttribute(k,String(v)));svg.append(x);return x;};make('line',{x1:15,y1:110,x2:305,y2:110,stroke:'#eed9e2'});make('polyline',{points:coords.map(p=>p.join(',')).join(' '),fill:'none',stroke:'#c97e9f','stroke-width':2});coords.forEach(([x,y])=>make('circle',{cx:x,cy:y,r:3,fill:'#c97e9f'}));root.append(svg);const list=el('div','chart-values');rows.forEach(r=>{const line=el('div');line.append(el('span','',r.label),el('b','',r.value+' '+unit));list.append(line)});root.append(list);}
function renderProgress(){const c=cycle(),select=$('exerciseGraph'),selected=select.value,choices=new Map();state.cycles.forEach(c=>{c.plan.forEach(p=>p.items.forEach(([n])=>choices.set(norm(n),n)));Object.values(c.records).forEach(r=>r.plan?.items.forEach(([n])=>choices.set(norm(n),n)))});select.replaceChildren();choices.forEach((n,k)=>{const o=el('option','',n);o.value=k;select.append(o)});if(choices.has(selected))select.value=selected;
 chart($('loadChart'),loadHistory(select.value).map(x=>({label:x.label,value:x.max})),'kg');
 chart($('weightChart'),state.weights.filter(w=>present(w.kg)&&Number(w.kg)>0&&typeof w.day==='string').sort((a,b)=>a.day.localeCompare(b.day)).map(w=>({label:w.day.split('-').reverse().join('/'),value:Number(w.kg)})),'kg');
 chart($('frequencyChart'),Array.from({length:8},(_,i)=>({label:'Semana '+(i+1),value:[0,1,2].filter(d=>rec((i+1)+'-'+d,c).done).length})),'treinos');
}
$('exerciseGraph').onchange=renderProgress;$('weightDate').value=today();$('addWeight').onclick=()=>{if(blocked)return;const day=$('weightDate').value,kg=Number($('weightKg').value);if(!day||!Number.isFinite(kg)||kg<=0){alert('Informe data e peso válidos.');return;}state.weights=state.weights.filter(w=>w.day!==day);state.weights.push({day,kg});save();$('weightKg').value='';renderProgress()};
function download(payload,name){const url=URL.createObjectURL(new Blob([JSON.stringify(payload,null,2)],{type:'application/json'})),a=el('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1500)}
$('export').onclick=()=>{if(blocked){let raw={};try{raw={v3:localStorage.getItem(STORAGE),v1:localStorage.getItem(OLD),v2:localStorage.getItem(PREVIOUS)}}catch(e){}download(raw,'meu-treino-dados-originais.json');return;}download({app:'Meu Treino',version:3,exportedAt:date(),state},'meu-treino-backup-'+today()+'.json')};
$('import').onchange=async e=>{const file=e.target.files?.[0];if(!file)return;try{const data=JSON.parse(await file.text());if(data.app!=='Meu Treino'||![1,2,3].includes(data.version))throw Error('Backup inválido');if(data.version===1&&(!obj(data.state)||!obj(data.state.records)||!Object.values(data.state.records).every(obj)))throw Error('Backup antigo inválido');const incoming=data.version===1?migrate(data.state,LEGACY_PLAN,NEW_PLAN,date()):data.state;if(!validState(incoming))throw Error('Estrutura inválida');
 if(blocked){alert('Os dados locais não puderam ser lidos. Exporte os dados originais antes de tentar recuperar o armazenamento.');return;}
 if(!confirm('Importar ciclos e pesos deste backup sem apagar os registros atuais?'))return;
 for(const source of incoming.cycles){if(data.version===1&&!source.legacy)continue;const existing=state.cycles.find(c=>c.id===source.id);if(!existing){state.cycles.push(clone(source));continue;}if(JSON.stringify(existing)===JSON.stringify(source))continue;
 const collision=Object.keys(source.records).some(k=>k in existing.records&&JSON.stringify(source.records[k])!==JSON.stringify(existing.records[k]));if(collision||JSON.stringify(existing.plan)!==JSON.stringify(source.plan)){state.cycles.push({...clone(source),id:uid(),name:source.name+' (backup importado)'});}else{existing.records={...clone(source.records),...existing.records};}}
 for(const w of incoming.weights){if(!state.weights.some(x=>x.day===w.day&&Number(x.kg)===Number(w.kg)))state.weights.push(clone(w));}
 save();render();alert('Backup importado. Os registros atuais foram preservados.');}catch(err){alert('Não foi possível importar: '+err.message)}finally{e.target.value=''}};
$('resetData').onclick=()=>{$('resetConfirm').hidden=false;};
$('cancelReset').onclick=()=>{$('resetConfirm').hidden=true;};
$('confirmReset').onclick=()=>{if(blocked)return;const before=state;state=freshState();if(!save()){state=before;return;}$('resetConfirm').hidden=true;$('editor').hidden=true;$('cycleForm').hidden=true;$('restStop').onclick();render();};
render();save();
if('serviceWorker'in navigator&&location.protocol.startsWith('http')){window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).then(r=>r.update()).catch(console.warn));}
