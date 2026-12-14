'use strict';
const $=id=>document.getElementById(id);
const el=(tag,txt,cls)=>{const e=document.createElement(tag);if(txt!=null)e.textContent=txt;if(cls)e.className=cls;return e;};
const KEY='cr-code-course-v2', DRAFT='cr-code-draft-v2-', ATTEMPTS='cr-code-attempts-v1';
let failures={};try{const saved=JSON.parse(localStorage.getItem(ATTEMPTS)||'{}');for(let i=0;i<lessons.length;i++)if(Number.isInteger(saved[i])&&saved[i]>=0)failures[i]=saved[i];}catch{}
function recordFailure(i){failures[i]=(failures[i]||0)+1;try{localStorage.setItem(ATTEMPTS,JSON.stringify(failures));}catch{}}
function canSeeSolution(i){return completed.has(i)||(failures[i]||0)>=5;}
let completed=new Set(),current=0,mode='theory',worker=null,busy=false,activeJob=null,timeout=null,workerReady=false;
try{completed=new Set(JSON.parse(localStorage.getItem(KEY)||'[]').filter(i=>Number.isInteger(i)&&i>=0&&i<lessons.length));}catch{}
function save(){try{localStorage.setItem(KEY,JSON.stringify([...completed]));}catch{}}
function progress(){$('progress').textContent='Решено задач: '+completed.size+' / '+lessons.length;$('progress-bar').value=completed.size;document.querySelectorAll('[data-lesson]').forEach(a=>{const i=+a.dataset.lesson;a.textContent=(completed.has(i)?'✓ ':String(i+1).padStart(2,'0')+' · ')+lessons[i].title;if(i===current)a.setAttribute('aria-current','true');else a.removeAttribute('aria-current');});}
function routeLink(i,m){return '#lesson-'+(i+1)+'-'+m;}
function link(txt,href,cls){const a=el('a',txt,cls);a.href=href;return a;}
function button(txt,handler,cls='secondary'){const b=el('button',txt,cls);b.type='button';b.addEventListener('click',handler);return b;}
function stop(reason='Выполнение остановлено.'){if(worker)worker.terminate();worker=null;workerReady=false;clearTimeout(timeout);if(activeJob){activeJob.status.textContent=reason;activeJob.status.className='bad';}busy=false;activeJob=null;syncButtons();}
function syncButtons(){const buttons=document.querySelectorAll('[data-run]');buttons.forEach(b=>b.disabled=busy);const b=$('stop-code');if(b)b.disabled=!busy;}
function ensureWorker(){
 if(!worker){
  worker=new Worker('python-worker.js?v=8');
  worker.onerror=e=>stop('Ошибка среды Python: '+e.message+'; попробуй запустить снова.');
 }
 return worker;
}
let preparedLesson=null;
function prepareLesson(l){
 if(busy || location.protocol==='file:' || navigator.connection?.saveData)return;
 try{
  if(worker && preparedLesson===l)return;
  const w=ensureWorker();
  preparedLesson=l;
  w.onmessage=({data})=>{
   if(w!==worker)return;
   const status=document.querySelector('.code-status');
   if(data.status && status)status.textContent=data.status;
   if(data.prepared){
    workerReady=true;
    if(status)status.textContent='Python готов. Можно запускать код.';
   }
   if(data.prepareError)stop();
  };
  w.postMessage({prepare:true,setup:l.setup,code:l.starter,check:l.check});
 }catch{stop();}
}
function launch(job,code,check){
 if(busy)return;
 try{ensureWorker();}catch(e){job.status.textContent='Не удалось создать Python Worker: '+e.message;return;}
busy=true;activeJob=job;job.output.textContent='';job.plots.replaceChildren();job.status.className='';job.status.textContent=workerReady?'Выполняется Python…':'Первый запуск: загрузка среды Python…';syncButtons();
worker.onmessage=({data})=>{if(activeJob!==job)return;
if(data.prepareError){job.output.textContent=data.prepareError;stop('Не удалось загрузить Python. Проверь подключение и повтори запуск. Попытка не засчитана.');return;}
if(data.running){
 clearTimeout(timeout);
 timeout=setTimeout(()=>stop('Код выполнялся дольше 45 секунд. Проверь циклы и повтори запуск. Попытка не засчитана.'),45000);
}
const j=activeJob;if(data.status)j.status.textContent=data.status;if(data.out)j.output.append(data.out);if(data.plots)for(const p of data.plots){const img=el('img');img.src='data:image/png;base64,'+p;img.alt='График, построенный кодом Python';j.plots.append(img);}if(data.done){clearTimeout(timeout);busy=false;activeJob=null;if(data.error){j.output.textContent+=(j.output.textContent?'\n':'')+data.error;j.status.textContent=check?'Задание не прошло проверку. Изучи ошибку.':'Ошибка выполнения.';j.status.className='bad';if(check&&data.failure===true)recordFailure(j.index);else if(check)j.status.textContent='Ошибка среды. Попытка не засчитана.';}else{workerReady=true;j.status.textContent=check?'Задание принято! Все проверки пройдены.':'Код выполнен.';j.status.className='ok';if(check){completed.add(j.index);save();progress();}}j.updateSolution();syncButtons();}};
timeout=setTimeout(()=>stop('Не удалось загрузить Python и библиотеки за 180 секунд. Проверь подключение. Попытка не засчитана.'),180000);
worker.postMessage({setup:job.setup,code,check});}
function editor(l,index){const wrap=el('div',null,'code-workbench');const label=el('label','Редактор Python');label.htmlFor='student-code';const area=el('textarea');area.id='student-code';area.spellcheck=false;area.autocapitalize='off';area.autocomplete='off';area.rows=12;try{area.value=localStorage.getItem(DRAFT+index)??l.starter;}catch{area.value=l.starter;}
area.addEventListener('input',()=>{try{localStorage.setItem(DRAFT+index,area.value);}catch{}});
area.addEventListener('keydown',e=>{if(e.key==='Tab'&&!e.shiftKey){e.preventDefault();area.setRangeText('    ',area.selectionStart,area.selectionEnd,'end');area.dispatchEvent(new Event('input'));}});
const out=el('pre','', 'console-output');out.setAttribute('aria-label','Вывод Python');const plots=el('div',null,'python-plots');const status=el('p','Запусти код или отправь решение на проверку.','code-status');status.setAttribute('role','status');const job={index,setup:l.setup,output:out,plots,status};const run=button('Запустить код',()=>launch(job,area.value,''));run.dataset.run='true';const check=button('Отправить решение',()=>launch(job,area.value,l.check),'primary');check.dataset.run='true';const halt=button('Остановить',()=>stop());halt.id='stop-code';halt.disabled=true;const reset=button('Сбросить код',()=>{area.value=l.starter;area.dispatchEvent(new Event('input'));});const controls=el('div',null,'actions');controls.append(run,check,halt,reset);const hint=el('details');hint.append(el('summary','Подсказка'),el('p',l.hint));const context=el('details');context.append(el('summary','Код окружения (выполняется перед решением)'),el('pre',l.setup));const help=el('details');help.append(el('summary','Как приступить к заданию'),el('p','Прочитай теорию, затем замени многоточия выражениями. Код окружения уже выполняется автоматически; его не нужно переписывать. Нажми «Запустить код» для просмотра результата или «Отправить решение» для проверки. При ошибке прочитай последнюю строку вывода и исправь код.'));const solutionBox=el('section',null,'worked-solution');const attemptInfo=el('p');attemptInfo.setAttribute('aria-live','polite');const solutionContent=el('div');solutionContent.hidden=true;const solutionButton=button('Показать пример решения',()=>{if(!canSeeSolution(index))return;solutionContent.hidden=!solutionContent.hidden;solutionButton.textContent=solutionContent.hidden?'Показать пример решения':'Скрыть пример решения';solutionButton.setAttribute('aria-expanded',String(!solutionContent.hidden));if(!solutionContent.hidden){const [code,steps]=workedSolutions[index];solutionContent.replaceChildren(el('h3','Один из вариантов решения'),el('pre',code),el('h3','Пошаговое объяснение'));steps.forEach(([title,body],i)=>solutionContent.append(el('h4',(i+1)+'. '+title),el('p',body)));}});solutionButton.setAttribute('aria-expanded','false');job.updateSolution=()=>{const n=failures[index]||0;const allowed=canSeeSolution(index);attemptInfo.textContent='Неудачных отправок: '+n+'. '+(completed.has(index)?'Задание решено — разбор доступен.':allowed?'Разбор доступен. Просмотр не засчитывает задание.':'До открытия разбора: '+(5-n)+'. Разбор также доступен после правильного решения.');solutionButton.disabled=!allowed;};job.updateSolution();solutionBox.append(attemptInfo,solutionButton,solutionContent);wrap.append(help,context,label,area,controls,hint,el('h3','Результат выполнения'),status,out,plots,solutionBox);return wrap;}
function render(){const l=lessons[current],box=$('lesson');if(busy)stop('Выполнение остановлено при переходе к другому шагу.');prepareLesson(l);box.replaceChildren(el('p','Модуль '+(current+1)+' / '+lessons.length,'experiment-code'),el('h2',l.title));const tabs=el('nav',null,'step-tabs');tabs.setAttribute('aria-label','Шаги урока');for(const [m,title] of [['theory','1. Теория'],['practice','2. Практика Python']]){const a=link(title,routeLink(current,m),'step-tab');if(mode===m)a.setAttribute('aria-current','page');tabs.append(a);}box.append(tabs);
if(mode==='theory'){for(const [title,body,example] of l.theory){box.append(el('h3',title),el('p',body));if(example)box.append(el('pre',example));}box.append(el('h3','Пример кода'),el('pre',l.example));const nav=el('div',null,'actions');nav.append(link('Перейти к практике →',routeLink(current,'practice'),'primary'));box.append(nav);}else{box.append(el('h3','Задание'),el('p',l.task),editor(l,current));}
const nav=el('div',null,'actions');if(current>0)nav.append(link('← Предыдущий модуль',routeLink(current-1,'theory'),'secondary'));if(current+1<lessons.length)nav.append(link('Следующий модуль →',routeLink(current+1,'theory'),'secondary'));else nav.append(link('Открыть лабораторию →','/UNC_AI_1/cardiorank/results?source=real','secondary'));box.append(nav);progress();syncButtons();}
lessons.forEach((l,i)=>{const a=link(l.title,routeLink(i,'theory'));a.dataset.lesson=i;$('course-nav').append(a);});
function route(){const m=location.hash.match(/^#lesson-(\d+)(?:-(theory|practice))?$/);current=m&&+m[1]>=1&&+m[1]<=lessons.length?+m[1]-1:0;mode=m&&m[2]==='practice'?'practice':'theory';render();if(location.hash)$('course').scrollIntoView({block:'start'});}
window.addEventListener('hashchange',route);route();

function resetCourse(){if(busy)stop();try{localStorage.removeItem('cr-course-v1');localStorage.removeItem(KEY);localStorage.removeItem(ATTEMPTS);for(let i=0;i<lessons.length;i++)localStorage.removeItem(DRAFT+i);}catch{}completed.clear();location.replace('course.html?v=7#lesson-1-theory');}
$('reset-course').addEventListener('click',()=>{if(confirm('Сбросить прогресс и все черновики кода на этом устройстве?'))resetCourse();});
if(new URLSearchParams(location.search).get('reset')==='1')resetCourse();
