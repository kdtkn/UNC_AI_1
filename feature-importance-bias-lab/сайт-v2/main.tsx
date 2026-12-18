import React,{lazy,Suspense,useState,useEffect} from 'react'
import {createRoot} from 'react-dom/client'
import {BrowserRouter,Link,NavLink,useLocation,useSearchParams,Routes,Route} from 'react-router-dom'
import {motion,MotionConfig} from 'framer-motion'
import {ChartNoAxesColumnIncreasing,Menu,RotateCcw,ArrowRight,Link2,Download,X} from 'lucide-react'
import * as Dialog from '@radix-ui/react-dialog'
import {model,methods,fmt,pairs,useNotice} from './model'
import './style.css'
const Heart=lazy(()=>import('./Heart'))
const Methods=lazy(()=>import('./Methods'))
function useLab(){
 const [q,set]=useSearchParams(),data=model(q)
 const change=(v:Record<string,string|number>)=>{const p=new URLSearchParams(q);for(const [k,val] of Object.entries(v))p.set(k,String(val));set(p,{preventScrollReset:true})}
 return {...data,q,change,reset:()=>set(data.real?'source=real':'',{preventScrollReset:true})}
}
function Header(){
 const {real,q,change}=useLab(),[open,toggle]=useState(false)
 return <header><Link className="brand" to={'/?'+q}><ChartNoAxesColumnIncreasing size={38} strokeWidth={3}/>CardioRank</Link>
 <nav className={open?'show':''} onClick={()=>toggle(false)}>{['Эксперимент','Методы','Результаты'].map((n,i)=><NavLink key={n} to={'/'+['experiment','methods','results'][i]+'?'+q}>{n}</NavLink>)}<a href={import.meta.env.BASE_URL+"course/course.html"}>Обучение</a></nav>
 <select aria-label="Источник данных" className="source" value={real?'real':'demo'} onChange={e=>change({source:e.target.value,feature:''})}><option value="demo">Демоданные</option><option value="real">Cleveland</option></select>
 <button className="menu" aria-label="Меню" aria-expanded={open} onClick={()=>toggle(!open)}><Menu/></button></header>
}
function Help(){return <Dialog.Root><Dialog.Trigger className="textlink">Как читать карту?</Dialog.Trigger><Dialog.Portal><Dialog.Overlay className="overlay"/><Dialog.Content className="drawer"><Dialog.Close aria-label="Закрыть"><X/></Dialog.Close><Dialog.Title>Как читать карту?</Dialog.Title><Dialog.Description>Выберите строку и столбец. Их пересечение задаёт условия эксперимента.</Dialog.Description>
 <h3>По горизонтали</h3>Кардинальность — сколько разных значений принимает столбец. У ответа «да» или «нет» их два.
 <h3>По вертикали</h3>Заданная корреляция показывает силу линейной связи. Чем ближе к единице, тем согласованнее растут два показателя. Реальная связь может отличаться от заданной.
 <h3>Число в клетке</h3>Ранг — место в списке по важности. Первое место означает самую высокую оценку. В Cleveland показано среднее место за пять запусков.
 <h3>Что попробовать</h3>Выберите ячейку, затем переключите метод. Сравните места при одинаковых условиях.</Dialog.Content></Dialog.Portal></Dialog.Root>}
function Grid({all=false}){
 const {ks,cs,k,c,point,method,change,real}=useLab()
 return <div><div className="axis">Заданная корреляция</div><div className="gridmap" style={{gridTemplateColumns:'38px repeat('+ks.length+',1fr)'}}>
 {cs.map(y=><React.Fragment key={y}><span>{fmt(y)}</span>{ks.map(x=>{
 const p=point(x,y),r=p.r[method],pct=(1-(r-1)/(real?13:4))*100
 const tip=x+' значений · ρ = '+fmt(y)+' · '+methods.map((m,i)=>m+' '+fmt((all?p.values:p.r)[i])).join(' / ')
 return <button key={x} aria-label={tip} data-tip={tip} aria-pressed={x===k&&y===c} onClick={()=>change({k:x,c:y})} style={{background:all?({'M':'#ff796f','P':'#d2acf5','–':'#746071'}[p.letter]):'color-mix(in srgb,#ff7468 '+pct+'%, #391836)',color:(all?p.letter!=='–':pct>=55)?'#180414':'#fff8ee'}}>{all?p.letter:fmt(r)}</button>})}</React.Fragment>)}<span/>{ks.map(x=><span key={x}>{x}</span>)}</div>
 <div className="center">Число уникальных значений</div>{all&&<p>M — больше у MDI · P — у Permutation · – диапазоны пересекаются</p>}</div>
}
function Controls(){
 const {name,list,method,change,reset}=useLab()
 return <div className="controls frame"><label>Признак <select value={name} onChange={e=>change({feature:e.target.value})}>{list.map(t=><option key={t.name}>{t.name}</option>)}</select></label><div className="group">{methods.map((m,i)=><button key={m} aria-pressed={method===i} onClick={()=>change({method:i?'pi':'mdi'})}>{m}</button>)}</div><button onClick={reset}><RotateCcw size={19}/>Сбросить</button></div>
}
function Experiment({home=false}){
 const {real,k,c,cs,ks,q,point,change,name,id}=useLab(),{r}=point()
 const {message,set}=useNotice()
 function step(title:string,values:number[],v:number,key:string){
 const i=values.indexOf(v)
 return <div className="line">{title}<div className="step"><button aria-label={title+' уменьшить'} disabled={!i} onClick={()=>change({[key]:values[i-1]})}>−</button>{fmt(v)}<button aria-label={title+' увеличить'} disabled={i===values.length-1} onClick={()=>change({[key]:values[i+1]})}>+</button></div></div>
 }
 return <section><div className="line"><h2>Карта рангов</h2><Help/></div>
 {!home&&<Controls/>}
 <div className="split"><Grid/><div><h3>{home?name:'Выбранная точка'}</h3>
 {step('Значений',ks,k,'k')}{step('Корреляция',[...cs].reverse(),c,'c')}
 <div key={name+k+c} className="ranks">{methods.map((m,i)=><div key={m}>{m}<strong>{fmt(r[i])}</strong></div>)}</div>
 <p>{real?id(k,c)+' · Средние места за 5 запусков. Меняем добавленный столбец, связанный с возрастом.':'1 — первое место из 5. Учебные значения.'} {difference(r)}</p>
 <Link className="primary" to={home?'/experiment?'+q:'/results?'+new URLSearchParams({...Object.fromEntries(q),view:'point'})}>{home?'Открыть эксперимент':'Сравнить ранги'} <ArrowRight/></Link>
 {!home&&<button onClick={async()=>{try{await navigator.clipboard.writeText(location.href);set('Ссылка скопирована')}catch{set(location.href)}setTimeout(()=>set(''),3500)}}><Link2 size={18}/>{message||'Копировать ссылку'}</button>}</div></div></section>
}
function difference(r:number[]){const d=r[1]-r[0];return d?'При перестановке место '+(d>0?'ниже':'выше')+' на '+fmt(Math.abs(d))+'.':'Места совпадают.'}
function Home(){
 const {q}=useLab()
 return <><section className="hero"><div><h1>Когда важность<br/>обманчива</h1><p>Как кардинальность и корреляция меняют ранг биомаркеров</p><div className="actions"><Link className="primary" to={'/experiment?'+q}>К эксперименту <ArrowRight/></Link><Link to={'/methods?'+q}>Как это работает?</Link></div></div><Heart/></section>
 <Experiment home/><section className="intro"><h2>Почему шум попадает в лидеры?</h2><p>Модель учится по примерам. Если у случайного столбца много значений, дерево может найти удачную границу по совпадению. А если два столбца похожи, один способен заменить другой при проверке.</p><div className="actions"><Link className="primary" to={'/methods?'+q}>Разобрать оба эффекта →</Link><a href={import.meta.env.BASE_URL+"course/course.html"}>Пройти курс с нуля →</a></div></section></>
}
function download(rows:(string|number)[][]){
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob(['\uFEFF'+rows.map(row=>row.join(';')).join('\r\n')],{type:'text/csv;charset=utf-8'}))
 a.download='CardioRank.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
}
function Results(){
 const {real,k,c,ks,cs,point,list,name,q,change}=useLab(),all=q.get('view')==='map',p=point()
 const [sort,set]=useState(1),[direction,dir]=useState(1)
 const heads=['Признак','MDI','Permutation','Сдвиг']
 const rows=list.map(t=>[t.name,...t.r,+(t.r[1]-t.r[0]).toFixed(2)]).sort((a,b)=>direction*(sort?Number(a[sort])-Number(b[sort]):String(a[sort]).localeCompare(String(b[sort]),'ru')))
 
 return <section><h2>{all?(real?'Где сильнее меняются ранги?':'Где сильнее смещение?'):'Сравнение рангов'}</h2>
 <div className="tabs">{['Выбранная точка','Вся карта'].map((t,i)=><button key={t} aria-pressed={all===!!i} onClick={()=>change({view:i?'map':'point'})}>{t}</button>)}</div>
 {all?<div className="split frame"><Grid all/><div><h3>{k} значений · ρ = {fmt(c)}</h3><p>Средний абсолютный сдвиг мест</p>{methods.map((m,i)=><div key={m}>{m} · {fmt(p.values[i])}<div className="bar" style={{width:p.values[i]*35+'%',background:i?'var(--purple)':'var(--red)'}}/>{real?'Мин–макс':'Условный интервал'} {p.range[i].map(n=>fmt(n)).join(' — ')}</div>)}
 <h3>Что проверить</h3><p>{real?'Сравните со случайным столбцом той же кардинальности в таблице ниже.':'Перемешайте связанные признаки вместе, затем каждый по отдельности.'}</p>
 <details><summary>Как задан контроль</summary>{real?'Исключаем добавленный столбец из рейтинга и заново нумеруем 13 исходных признаков. Сравниваем их места в каждом запуске с E00 при том же seed. Усредняем модули разниц по признакам и пяти запускам. Диапазон отражает разброс запусков. Статистическая значимость не проверялась.':'Условная точка отсчёта — независимые признаки с одинаковой кардинальностью. Величины и интервалы заданы для иллюстрации, измерений не проводилось.'}</details></div></div>:<>
 <div className="line frame"><span>{name}　 /　 {k} значений　 /　 ρ = {fmt(c)}</span><Link to={'/experiment?'+q}>Изменить ↗</Link></div>
 <div className="split"><div className="scroll frame"><table><thead><tr>{heads.map((h,i)=><th key={h}><button onClick={()=>{dir(i===sort?-direction:1);set(i)}}>{h}{i===sort?direction===1?' ↑':' ↓':''}</button></th>)}</tr></thead><tbody>{rows.map(([n,a,b,d])=><tr key={n} className={n===name?'picked':''} onClick={()=>change({feature:n})}><td><button>{n}</button></td><td>{fmt(+a)}</td><td>{fmt(+b)}</td><td>{+d>0?'↓ ': +d<0?'↑ ':''}{fmt(Math.abs(+d))}</td></tr>)}</tbody></table></div>
 <div className="frame"><h3>{name}</h3><div key={name} className="big"><span>{fmt(p.r[0])}</span> → <span>{fmt(p.r[1])}</span></div><p>{difference(p.r)}</p><hr/>Расхождение рангов само по себе не доказывает систематическое смещение. {real?'Показаны средние места за пять повторов.':'Это учебный пример.'}</div></div></>}
 <div className="actions"><Link to={'/experiment?'+q}>← К эксперименту</Link><button onClick={()=>download(all?[['source','k','rho','MDI','PI','MDI_min','MDI_max','PI_min','PI_max'],...cs.flatMap(y=>ks.map(x=>[real?'Cleveland':'demo',x,y,...point(x,y).values,...point(x,y).range.flat()]))]:[['source','k','rho',...heads],...rows.map(row=>[real?'Cleveland':'demo',k,c,...row])])}><Download size={18}/>Скачать CSV</button>
 {all?<a className="primary" href="https://github.com/varvaras888/UNC_AI_1/tree/ml-researcher">Открытый код ↗</a>:<button className="primary" onClick={()=>change({view:'map'})}>Изучить всю карту →</button>}</div>
 {real&&<Research/>}</section>
}
function Research(){
 const {rows,q,change}=useLab()
 const pair=pairs.find(a=>a.pair===q.get('pair'))?.pair||'E09-N03'
 const codes=['E00',...Array.from({length:9},(_,i)=>'E0'+(i+1)),'N01','N02','N03','U01','U02','U03']
 const code=codes.find(x=>x===q.get('run'))||'N03'
 return <section><h2>Что изменилось относительно шума?</h2><p>В Cleveland 303 наблюдения и 13 исходных признаков. В каждом из 16 сценариев лес обучили пять раз на одном разбиении. Сравниваем запуски с одинаковым начальным числом генератора случайности (seed).</p>
 <h3>Все 16 сценариев</h3>
 <label>Сценарий　<select value={code} onChange={e=>change({run:e.target.value})}>{codes.map(x=><option key={x}>{x}</option>)}</select></label>
 <p>E00 — модель до добавления столбца. В таблице приведены средние оценки и места за пять повторов. Меньшее число в столбце места означает более высокую позицию.</p>
 <div className="scroll"><table><thead><tr><th>Признак</th><th>MDI</th><th>Место MDI</th><th>Permutation</th><th>Место PI</th></tr></thead><tbody>{rows(undefined,undefined,code).sort((a,b)=>a.r[0]-b.r[0]).map(a=><tr key={a.name}><td>{a.name}</td><td>{fmt(a.scores[0],5)}</td><td>{fmt(a.r[0])}</td><td>{fmt(a.scores[1],5)}</td><td>{fmt(a.r[1])}</td></tr>)}</tbody></table></div>
 <h3>Парные сравнения</h3><label>Пара сценариев　<select value={pair} onChange={e=>change({pair:e.target.value})}>{pairs.filter(a=>a.method==='mdi').map(a=><option key={a.pair}>{a.pair}</option>)}</select></label>
 <p>N — шум, E01–E09 — связь с возрастом, U — нелинейная зависимость. Внутри каждой тройки N и U число значений растёт от 2 до 10 и 50. Вычитаем второй сценарий из первого.</p>
 <p>Для E01–E03 задано 2 значения, для E04–E06 — 10, для E07–E09 — 50. В каждой тройке заданная корреляция растёт от 0,1 до 0,5 и 0,8.</p>
 <div className="scroll"><table><thead><tr><th>Изменение</th><th>MDI</th><th>Permutation</th></tr></thead><tbody>{Object.entries({importance:'Важность добавленного признака',rank:'Его место',age_shift:'Важность возраста',age_rank_shift:'Место возраста',mean_abs_shift:'Средний модуль сдвига оценок',mars:'Средний модуль сдвига мест',rho:'Сходство рейтинга с E00',auc_delta:'ROC-AUC'}).map(([key,title])=><tr key={key}><td>{title}</td>{pairs.filter(a=>a.pair===pair).map(a=><td key={a.method}>{['mean','std'].map(s=>fmt(Number(a[(key+'_'+s) as keyof typeof a]),5)).join(' ± ')}</td>)}</tr>)}</tbody></table></div>
 <p>Показаны средняя разность и стандартное отклонение пяти пар. Отрицательная разность мест означает подъём в рейтинге. ROC-AUC оценивает качество одной модели, поэтому совпадает в обоих столбцах.</p><a className="textlink" href={import.meta.env.BASE_URL+"course/course.html#lesson-12-theory"}>Разобрать расчёт в Python →</a></section>
}
class Errors extends React.Component<{children:React.ReactNode},{failed:boolean}>{
 state={failed:false}
 static getDerivedStateFromError(){return {failed:true}}
 render(){return this.state.failed?<section><h2>Не удалось открыть страницу</h2><a href={import.meta.env.BASE_URL}>Загрузить главную заново →</a></section>:this.props.children}
}
function App(){
 const {pathname}=useLocation()
 useEffect(()=>{window.scrollTo(0,0)},[pathname])
 return <MotionConfig reducedMotion="user"><Header/><motion.main key={pathname} initial={{opacity:0}} animate={{opacity:1}} transition={{duration:.26}}><Suspense fallback={<p>Загрузка…</p>}><Routes><Route path="/" element={<Home/>}/><Route path="/experiment" element={<Experiment/>}/><Route path="/results" element={<Results/>}/><Route path="/methods" element={<Methods/>}/><Route path="*" element={<Link to="/">Страница не найдена. На главную →</Link>}/></Routes></Suspense></motion.main>
 <footer><span>CardioRank · Ellevater · УрФУ</span><Link to="/results?source=real">Исследование Cleveland</Link><a href="https://unc-ai-feature-importance.streamlit.app/">Визуализация в Streamlit ↗</a></footer></MotionConfig>
}
createRoot(document.getElementById('root')!).render(<Errors><BrowserRouter basename={import.meta.env.BASE_URL}><App/></BrowserRouter></Errors>)



