'use strict';
function parseCSV(text){const records=[];let row=[],field='',quoted=false;const finish=()=>{row.push(field);field='';records.push(row);row=[];};text=text.replace(/^\uFEFF/,'');for(let i=0;i<text.length;i++){const c=text[i];if(c==='"'){if(quoted&&text[i+1]==='"'){field+='"';i++;}else quoted=!quoted;}else if(c===','&&!quoted){row.push(field);field='';}else if((c==='\n'||c==='\r')&&!quoted){if(c==='\r'&&text[i+1]==='\n')i++;finish();}else field+=c;}if(quoted)throw Error('Незакрытая кавычка в CSV');if(field||row.length)finish();const headers=records.shift()||[];return records.filter(r=>r.some(Boolean)).map(r=>{if(r.length!==headers.length)throw Error('Некорректное число столбцов CSV');return Object.fromEntries(headers.map((h,i)=>[h,r[i]]));});}
const num=x=>x==null||x===''||!Number.isFinite(Number(x))?null:Number(x);
const fmt=x=>num(x)===null?'—':num(x).toLocaleString('ru-RU',{maximumFractionDigits:4,minimumFractionDigits:3});
const avg=a=>{const b=a.map(num).filter(x=>x!==null);return b.length?b.reduce((x,y)=>x+y,0)/b.length:null;};
let scenarios=[],features=[];
const initialRun=new URLSearchParams(location.search).get('experiment');let initialSelection=false;
const groupKeys=['ROC-AUC','Average Precision','Accuracy','Precision','Recall','F1-score','OOB Accuracy'];
function table(target,head,rows){const t=el('table'),thead=el('thead'),tr=el('tr');head.forEach(h=>{const th=el('th',h);th.scope='col';tr.append(th);});thead.append(tr);t.append(thead);const body=el('tbody');rows.forEach(row=>{const r=el('tr');row.forEach(v=>r.append(el('td',v)));body.append(r);});t.append(body);$(target).replaceChildren(t);return t;}
function load(text,kind){const a=parseCSV(text),required=['experiment_id','model_seed',...(kind==='scenario'?['ROC-AUC','requested_cardinality','requested_correlation',...['mdi','pi','mdi_oob'].flatMap(m=>[m+'_mean_absolute_rank_shift',m+'_spearman'])]:['feature','mdi','pi_mean','mdi_oob'])];if(!a.length||required.some(k=>!Object.hasOwn(a[0],k)))throw Error('Выбран CSV с неподходящей структурой');if(kind==='scenario')scenarios=a;else features=a;refresh();}
function fillSelect(id,values){const e=$(id),old=e.value;e.replaceChildren(...values.map(v=>{const o=el('option',v);o.value=v;return o;}));if(values.includes(old))e.value=old;}
function refresh(){const ids=[...new Set(scenarios.map(r=>r.experiment_id))].sort(),seeds=[...new Set(scenarios.map(r=>r.model_seed))].sort();$('load-status').textContent=errors.join('; ');$('counts').textContent='Загружено: '+scenarios.length+' запусков, '+ids.length+' конфигураций; '+features.length+' строк важности признаков.';if(!scenarios.length)return;$('repeat-ui').hidden=false;fillSelect('run',ids);fillSelect('seed',seeds);if(!initialSelection&&initialRun&&ids.includes(initialRun)){$('run').value=initialRun;initialSelection=true;}renderRepeat();}
function renderRepeat(){const id=$('run').value,seed=$('seed').value,m=$('method').value,mars=m+'_mean_absolute_rank_shift',sp=m+'_spearman';const r=scenarios.find(x=>x.experiment_id===id&&x.model_seed===seed);$('repeat-metrics').replaceChildren();
$('key-scores').replaceChildren();
const title=id==='E00'?'Контроль':/^E/.test(id)?'Связь с возрастом':/^N/.test(id)?'Шум':/^U/.test(id)?'Нелинейная связь':'Эксперимент';
$('scenario-title').textContent=id+' · '+title;
if(r){for(const k of [...groupKeys,mars,sp,'requested_cardinality','requested_correlation','train_cardinality','test_cardinality','test_correlation_with_age','test_spearman_with_age']){const names={[mars]:'MARS',[sp]:'Spearman рангов',requested_cardinality:'k заданное',requested_correlation:'r заданное',train_cardinality:'k train',test_cardinality:'k test',test_correlation_with_age:'Pearson с age (test)',test_spearman_with_age:'Spearman с age (test)'};const card=el('div',null,'metric');card.append(el('span',names[k]||k),el('strong',fmt(r[k])));const key=['ROC-AUC',mars,sp].includes(k);
$(key?'key-scores':'repeat-metrics').append(card);}}else $('repeat-metrics').append(el('p','Такой запуск отсутствует.'));
const score=m==='pi'?'pi_mean':m;const data=features.filter(x=>x.experiment_id===id&&x.model_seed===seed&&num(x[score])!==null).sort((a,b)=>num(b[score])-num(a[score]));const chart=$('feature-chart');chart.replaceChildren();if(!data.length)chart.append(el('p','Загрузите repeated_results.csv для графика.'));else{const lo=Math.min(0,...data.map(x=>+x[score])),hi=Math.max(0,...data.map(x=>+x[score])),range=hi-lo||1,z=-lo/range*100;for(const x of data){const v=+x[score],pos=(v-lo)/range*100,line=el('div',null,'feature-line'),track=el('span',null,'track'),axis=el('span',null,'axis'),bar=el('span',null,'fill'+(v<0?' neg':''));axis.style.left=z+'%';bar.style.left=Math.min(z,pos)+'%';bar.style.width=Math.abs(pos-z)+'%';track.append(axis,bar);line.append(el('span',x.feature),track,el('span',fmt(v)));chart.append(line);}}
table('rank-table',['Признак','Ранг среди всех','Ранг среди исходных','Сдвиг ранга','Сдвиг важности'],data.map(x=>[x.feature,fmt(x[m+'_rank']),fmt(x[m+'_original_rank']),fmt(x[m+'_rank_shift']),fmt(x[m+'_importance_shift'])]));
const ks=[2,10,50],rs=[0.1,0.5,0.8],values=ks.map(k=>rs.map(c=>avg(scenarios.filter(x=>/^E0[1-9]$/.test(x.experiment_id)&&num(x.requested_cardinality)===k&&num(x.requested_correlation)===c).map(x=>x[mars]))));const max=Math.max(0.001,...values.flat().filter(x=>x!==null));const heat=table('heatmap',['k / r',...rs.map(String)],values.map((row,i)=>[String(ks[i]),...row.map(fmt)]));[...heat.tBodies[0].rows].forEach((row,i)=>[...row.cells].slice(1).forEach((c,j)=>{const v=values[i][j];if(v!==null)c.style.background='rgba(255,104,101,'+(0.08+0.35*v/max)+')';}));
const ids=[...new Set(scenarios.map(x=>x.experiment_id))].sort();table('summary',['Сценарий','n','ROC-AUC среднее','MARS среднее','MARS min','MARS max','Spearman среднее'],ids.map(id=>{const a=scenarios.filter(x=>x.experiment_id===id),v=a.map(x=>num(x[mars])).filter(x=>x!==null);return[id,a.length,fmt(avg(a.map(x=>x['ROC-AUC']))),fmt(avg(v)),fmt(v.length?Math.min(...v):null),fmt(v.length?Math.max(...v):null),fmt(avg(a.map(x=>x[sp])))];}));table('repeat-table',['Сценарий','Seed','k (зад.)','r (зад.)','Pearson test','ROC-AUC','MARS','Spearman'],scenarios.map(x=>[x.experiment_id,x.model_seed,x.requested_cardinality||'—',x.requested_correlation||'—',fmt(x.test_correlation_with_age),fmt(x['ROC-AUC']),fmt(x[mars]),fmt(x[sp])]));}
for(const id of ['run','seed','method'])$(id).addEventListener('change',renderRepeat);
const errors=[];
for(const [id,kind,name] of [['scenario-file','scenario','scenario_results.csv'],['feature-file','feature','repeated_results.csv']]){$(id).addEventListener('change',async e=>{try{if(e.target.files[0])load(await e.target.files[0].text(),kind);}catch(err){$('load-status').textContent=err.message;}});if(location.protocol==='http:'||location.protocol==='https:')fetch(name).then(r=>{if(!r.ok)throw Error('Файл недоступен: '+name);return r.text();}).then(t=>load(t,kind)).catch(err=>{errors.push(err.message);$('load-status').textContent=errors.join('; ')+' — используйте ручную загрузку CSV.';});}

function selectView(){
 const links=[...document.querySelectorAll('#views a')];
 const current=links.find(a=>a.hash===location.hash)||links[0];
 const view=current.hash.slice(1);
 for(const link of links){
  if(link===current)link.setAttribute('aria-current','page');
  else link.removeAttribute('aria-current');
 }
 for(const section of document.querySelectorAll('[data-view]')){
  section.hidden=section.dataset.view!==view;
 }
 for(const key of ['run','seed'])$(key).parentElement.hidden=!['feature-chart','rank-table'].includes(view);
}
$('views').addEventListener('click',e=>{
 const a=e.target.closest('a');
 if(!a||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
 e.preventDefault();
 if(location.hash!==a.hash)history.pushState(null,'',a.hash);
 selectView();
});
window.addEventListener('hashchange',selectView);
selectView();
if(location.protocol==='file:'){
 $('load-status').textContent='Чтобы увидеть результаты, выбери оба CSV-файла из папки сайта.';
 $('data-files').open=true;
 $('data-files').querySelector('details').open=true;
}
