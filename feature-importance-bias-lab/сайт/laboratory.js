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
function refresh(){const ids=[...new Set(scenarios.map(r=>r.experiment_id))].sort(),seeds=[...new Set(scenarios.map(r=>r.model_seed))].sort();$('load-status').textContent=errors.join('; ');$('counts').textContent='Загружено: '+scenarios.length+' запусков, '+ids.length+' конфигураций; '+features.length+' строк важности признаков.';if(!scenarios.length)return;$('repeat-ui').hidden=false;fillSelect('run',ids);fillSelect('seed',seeds);if(!initialSelection&&initialRun&&ids.includes(initialRun)){$('run').value=initialRun;initialSelection=true;}renderRepeat();selectView();}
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
 const page=location.hash.slice(1) || (initialRun?'feature-chart':'map');
 const tab=['noise','relation'].includes(page)?1:['compare','shifts'].includes(page)?2:
   ['map','repeats'].includes(page)?0:3;
 document.querySelectorAll('#sections a').forEach((a,i)=>{
  if(tab===i)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');
 });
 $('archive').hidden=tab!==3;
 $('explorer').hidden=tab===3||!features.length||!scenarios.length;
 if(tab!==3){
  if(!$('explorer').hidden) draw(page);
  return;
 }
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
if(location.protocol==='file:'){
 $('load-status').textContent='Чтобы увидеть результаты, выбери оба CSV-файла из папки сайта.';
 $('data-files').open=true;
 $('data-files').querySelector('details').open=true;
}
const labels={age:'Возраст',sex:'Пол',cp:'Тип боли в груди',trestbps:'Давление в покое',chol:'Холестерин',fbs:'Сахар выше 120 мг/дл',restecg:'ЭКГ в покое',thalach:'Макс. пульс',exang:'Стенокардия при нагрузке',oldpeak:'Депрессия ST',slope:'Наклон ST',ca:'Число сосудов',thal:'Результат таллиевой пробы'};
const levels=[2,10,50], correlations=[0.1,0.5,0.8];
const defaults={feature:'thalach',method:'mdi',k:1,r:1,seed:42};
const state={...defaults};
const number=n=>n==null?'—':n.toLocaleString('ru-RU',{maximumFractionDigits:2});
const config=(k=state.k,r=state.r)=>'E0'+(3*k+r+1);
const rows=(id)=>features.filter(x=>x.experiment_id===id && +x.model_seed===state.seed);
const rank=(x,m)=>num(x?.[m+'_original_rank']);
const mars=(id,m)=>avg(scenarios.filter(x=>x.experiment_id===id).map(x=>x[m+'_mean_absolute_rank_shift']));
const names={mdi:'MDI',pi:'Permutation',mdi_oob:'MDI-OOB'};
const options=(items,current)=>Object.entries(items).map(([v,label])=>
 '<option value="'+v+'" '+(v==current?'selected':'')+'>'+label+'</option>').join('');
const seedChoice=()=>'<label>Seed <select data-key="seed">'+options({42:42,43:43,44:44,45:45,46:46},state.seed)+'</select></label>';
const point=()=>levels[state.k]+' значений · r = '+number(correlations[state.r]);
const csv='<a href="repeated_results.csv" download>↓ Скачать CSV</a>';
const tabs=(a,b,page,first,second)=>'<nav class="tabs"><a href="#'+a+'" class="'+(page===a?'active':'')+'">'+first+'</a><a href="#'+b+'" class="'+(page===b?'active':'')+'">'+second+'</a></nav>';
function grid(shifts){
 let html='<div class="matrix"><strong>Заданная корреляция</strong><div class="cells">';
 for(const r of [2,1,0]){
  html+='<span>'+number(correlations[r])+'</span>';
  for(const k of [0,1,2]){
   const id=config(k,r);
   let label,tone,detail="";
   if(shifts){
    const a=mars(id,'mdi'),b=mars(id,'pi');
    label=a==null||b==null?'—':Math.abs(a-b)<1e-9?'=':a>b?'M':'P';
    tone=label==='M'?'hot':label==='P'?'cool':'neutral';
    if(a!=null&&b!=null){
     const gap=Math.abs(a-b);
     tone+=' gap'+(gap<.5?1:gap<1?2:3);
     detail='<span>'+number(gap)+'</span>';
    }
   }else{
    const value=rank(rows(id).find(x=>x.feature===state.feature),state.method);
    label=number(value);
    tone=value==null?'neutral':value<=3?'hot rank'+value:value<=6?'cool':value<=9?'mid':'low';
   }
   html+='<button class="'+tone+'" data-cell="'+k+r+'" aria-label="'+levels[k]+' значений, r '+number(correlations[r])+', '+label+'" aria-pressed="'+(k===state.k&&r===state.r)+'">'+label+detail+'</button>';
  }
 }
 return html+'<span></span><span>2</span><span>10</span><span>50</span></div><div class="axis-name">Число уникальных значений</div><div class="legend">'+
 (shifts?'<b class="hot">M</b> MDI <b class="cool">P</b> Permutation <b class="neutral">=</b> Равны':
 '<b class="hot">1–3</b><b class="cool">4–6</b><b class="mid">7–9</b><b class="low">10–13</b> места')+'</div></div>';
}
function step(key,label,values){
 const i=state[key];
 return '<div class="step">'+label+'<div><button aria-label="Уменьшить — '+label+'" data-step="'+key+'" value="-1" '+(!i?'disabled':'')+'>−</button><b>'+number(values[i])+'</b><button aria-label="Увеличить — '+label+'" data-step="'+key+'" value="1" '+(i===2?'disabled':'')+'>+</button></div></div>';
}
function mapView(){
 const x=rows(config()).find(x=>x.feature===state.feature);
 return '<div class="line"><h1>Карта рангов</h1><button data-help>Как читать карту?</button></div>'+
 '<p id="guide" hidden>Каждая ячейка показывает место выбранного признака среди 13 исходных. Первое место — наибольшая важность. Меняются параметры добавленного признака, связанного с возрастом.</p>'+
 '<div class="toolbar"><label>Признак <select data-key="feature">'+options(labels,state.feature)+'</select></label>'+
 '<div class="picks">'+Object.entries(names).map(([m,title])=>'<button data-method="'+m+'" aria-pressed="'+(state.method===m)+'">'+title+'</button>').join('')+'</div>'+seedChoice()+'<button data-reset>↻ Сбросить</button></div>'+
 '<div class="split">'+grid(false)+'<aside><h2>Выбранная точка</h2>'+step('k','Значений',levels)+step('r','Корреляция',correlations)+
 '<div class="scores">'+Object.entries(names).map(([m,title])=>'<div class="'+m+'">'+title+'<strong>'+number(rank(x,m))+'</strong></div>').join('')+'</div><p>1 — первое место из 13</p><a class="primary" href="#compare">Сравнить ранги →</a></aside></div>';
}
function comparison(){
 const list=rows(config()).filter(x=>Object.hasOwn(labels,x.feature)).sort((a,b)=>rank(a,'mdi')-rank(b,'mdi'));
 const line=x=>{
  const a=rank(x,'mdi'),b=rank(x,'pi'),d=b-a;
  const dir=a==null||b==null?'—':d>0?'↓ '+d:d<0?'↑ '+(-d):'0';
  return '<button class="rankrow" data-feature="'+x.feature+'" aria-pressed="'+(x.feature===state.feature)+'"><span>'+labels[x.feature]+'</span><span>'+number(a)+'</span><span>'+number(b)+'</span><b class="'+(d>0?'mdi':d<0?'pi':'')+'">'+dir+'</b></button>';
 };
 const selected=list.find(x=>x.feature===state.feature);
 const a=rank(selected,'mdi'),b=rank(selected,'pi');
 return '<div class="toolbar"><strong>'+labels[state.feature]+'</strong>'+point()+seedChoice()+'<a href="#map">Изменить ↗</a></div>'+
 '<div class="split compare"><div class="ranklist"><div class="rankrow"><b>Признак</b><b class="mdi">MDI</b><b class="pi">Permutation</b><b>Сдвиг</b></div><div id="ranking">'+list.map(line).join('')+'</div></div>'+
 '<aside aria-live="polite"><h2>'+labels[state.feature]+'</h2><div class="big"><b class="mdi">'+number(a)+'</b> → <b class="pi">'+number(b)+'</b></div><p>'+
 (a==null||b==null?'Нет данных':a===b?'Оба метода дали одинаковый ранг.':'При перестановке признак '+(b>a?'опустился':'поднялся')+' на '+Math.abs(b-a)+' '+(Math.abs(b-a)===1?'позицию':Math.abs(b-a)<5?'позиции':'позиций')+'.')+
 '</p><hr>Расхождение рангов само по себе не доказывает смещение.</aside></div>'+
 '<div class="bottom"><a href="#map">← К эксперименту</a>'+csv+'<a href="#shifts" class="primary">Изучить всю карту →</a></div>';
}
function bars(values){
 const max=Math.max(.00001,...values.map(x=>Math.abs(x[1]||0)));
 return values.map(([label,value,tone])=>'<div class="measure"><span>'+label+'</span><div><i class="'+tone+'" style="width:'+100*Math.abs(value||0)/max+'%"></i></div><b>'+fmt(value)+'</b></div>').join('');
}
function shiftsView(){
 return '<p>Где сильнее меняются ранги относительно контроля E00?</p><div class="split framed">'+grid(true)+
 '<aside><h2>'+point()+'</h2><p>Средний сдвиг в позициях за пять повторов</p>'+
 bars([['MDI',mars(config(),'mdi'),'hot'],['Permutation',mars(config(),'pi'),'cool']])+
 '<hr><h3>Как сравниваем</h3><p>Буква показывает, у какого метода больше сдвиг. Число — разница в позициях. Чем она больше, тем ярче цвет.</p><details><summary>Как задан контроль</summary>Для каждого повтора сравниваем 13 исходных признаков с E00 при том же seed.</details></aside></div>'+
 '<div class="bottom"><a href="#heatmap">Карта MARS →</a><a href="https://github.com/varvaras888/UNC_AI_1/tree/main">Открытый код ↗</a><a class="primary" href="scenario_results.csv" download>Скачать CSV ↓</a></div>';
}
function methods(page){
 const noise=page==='noise',key=noise?'k':'r',values=noise?levels:correlations;
 const id=noise?'N0'+(state.k+1):config();
 const scores=(id,noise)=>avg(features.filter(x=>x.experiment_id===id&&(noise?x.feature.startsWith('independent_noise'):x.feature==='age')).map(x=>x.mdi));
 const dots=n=>'<div class="dots">'+Array.from({length:50},(_,i)=>'<i style="left:'+100*(i%n)/(n-1)+'%;bottom:'+(6+Math.floor(i/n)*4)+'px"></i>').join('')+'</div>';
 const chosen=number(values[state[key]]);
 const series=noise?[['2 значения',scores('N01',true),'cool'],[chosen+' знач.',scores(id,true),'hot']]:
 [['Контроль',scores('E00',false),'cool'],[id,scores(id,false),'hot']];
 return '<h1>Почему методы расходятся?</h1>'+tabs('noise','relation',page,'01　Много уникальных значений','02　Связанные признаки')+
 '<div class="split framed"><div><h2>'+(noise?'Два шумовых признака':'Ранг возраста')+'</h2>'+
 (noise?'А · 2 значения'+dots(2)+'Б · '+chosen+' значений'+dots(levels[state.k])+'<p>Схема для 50 наблюдений</p>':
 '<p>'+point()+' · средний ранг возраста за пять запусков</p>'+bars(['mdi','pi','mdi_oob'].map((m,i)=>[names[m],avg(features.filter(x=>x.experiment_id===id&&x.feature==='age').map(x=>x[m+'_original_rank'])),['hot','cool','mint'][i]]))+step('k','Значений',levels))+
 '<label class="slide">'+(noise?'Значений у Б':'Корреляция')+'<input type="range" min="0" max="2" data-range="'+key+'" value="'+state[key]+'" aria-valuetext="'+chosen+'"><b>'+chosen+'</b></label></div>'+
 '<aside><h2>'+(noise?'Что видит MDI':'Важность возраста по MDI')+'</h2><p>Среднее за пять запусков</p>'+bars(series)+'<hr><p>'+
 (noise?'Оба признака — шум. Чем больше значений, тем больше вариантов разбиения. Дереву проще найти случайный выигрыш.':'Когда два признака связаны, один может сохранить часть информации при перемешивании другого. Поэтому оценки важности могут расходиться.')+
 '</p></aside></div><div class="bottom"><button data-reset>Сбросить</button><a class="primary" href="'+(noise?'#relation">Дальше к корреляции':'#map">К эксперименту')+' →</a></div>';
}
function draw(page){
 const box=$('explorer');
 const scroll=$('ranking')?.scrollTop;
 const focus=document.activeElement;
 const key=['key','step','method','feature','range','cell'].find(k=>focus?.dataset[k]);
 box.innerHTML=['noise','relation'].includes(page)?methods(page):
 ['compare','shifts'].includes(page)?'<h1>Сравнение рангов</h1>'+tabs('compare','shifts',page,'Выбранная точка','Вся карта')+(page==='compare'?comparison():shiftsView()):mapView();
 if($('ranking')){
  const row=$('ranking').querySelector('[aria-pressed=true]');
  $('ranking').scrollTop=scroll??(row?row.offsetTop-row.offsetHeight:0);
 }
 if(key){
  const next=[...box.querySelectorAll('[data-'+key+']')].find(x=>x.dataset[key]===focus.dataset[key]&&x.value===focus.value);
  next?.focus({preventScroll:true});
 }
}
$('explorer').addEventListener('click',e=>{
 const button=e.target.closest('button');
 if(!button)return;
 const d=button.dataset;
 if('help' in d){$('guide').hidden=!$('guide').hidden;return;}
 if(d.cell)[state.k,state.r]=d.cell.split('').map(Number);
 if(d.step)state[d.step]+=Number(button.value);
 if(d.method)state.method=d.method;
 if(d.feature)state.feature=d.feature;
 if('reset' in d)Object.assign(state,defaults);
 draw(location.hash.slice(1));
});
$('explorer').addEventListener('change',({target})=>{
 const key=target.dataset.key||target.dataset.range;
 if(!key)return;
 state[key]=key==='feature'?target.value:Number(target.value);
 draw(location.hash.slice(1));
});
selectView();
