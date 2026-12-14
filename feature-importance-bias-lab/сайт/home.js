'use strict';
const p=new URLSearchParams(location.search);if(p.has('experiment'))location.replace('research.html'+location.search);else if(location.hash==='#repeats')location.replace('results.html');else if(location.hash==='#course'||/^#lesson-\d+(?:-(theory|practice))?$/.test(location.hash))location.replace('course.html'+location.hash);
try{const done=new Set(JSON.parse(localStorage.getItem('fib-code-course-v2')||'[]').filter(x=>Number.isInteger(x)&&x>=0&&x<12));if(done.size){const status=document.getElementById('home-progress'),a=document.getElementById('start-course');status.hidden=false;status.textContent='Пройдено '+done.size+' из 12 модулей';const next=Array.from({length:12},(_,i)=>i).find(i=>!done.has(i));a.href='course.html#lesson-'+((next??0)+1);a.textContent=next===undefined?'Повторить курс →':'Продолжить обучение →';}}catch{}

if (location.origin === 'http://127.0.0.1:8518') {
  document.querySelector('.path-card:last-child .secondary').href = 'http://127.0.0.1:8517/';
} else if (location.protocol === 'file:') {
  const local = document.createElement('a');
  local.href = 'http://127.0.0.1:8517/';
  local.className = 'local-dashboard';
  local.textContent = 'Локальная версия Streamlit ↗';
  local.target = '_blank';
  local.rel = 'noopener';
  document.querySelector('.path-card:last-child').append(local);
}
