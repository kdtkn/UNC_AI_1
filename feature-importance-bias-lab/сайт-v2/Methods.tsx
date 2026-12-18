import React,{useEffect,useRef} from 'react'
import {useSearchParams,Link} from 'react-router-dom'
import * as ec from 'echarts/core'
import {ScatterChart,BarChart} from 'echarts/charts'
import {TooltipComponent,GridComponent} from 'echarts/components'
import {SVGRenderer} from 'echarts/renderers'
import {fmt} from './model'
ec.use([ScatterChart,BarChart,TooltipComponent,GridComponent,SVGRenderer])
function Chart({data,names,title}:{data:number[]|number[][],names?:string[],title:string}){
 const ref=useRef<HTMLDivElement>(null)
 useEffect(()=>{
 const chart=ec.init(ref.current!,undefined,{renderer:'svg'})
 const observer=new ResizeObserver(()=>chart.resize())
 observer.observe(ref.current!)
 return ()=>{observer.disconnect();chart.dispose()}
 },[])
 useEffect(()=>{
 const color='#fff8ee',axisLabel={color},splitLine={show:false}
 ec.getInstanceByDom(ref.current!)?.setOption({
 animationDuration:250,animationDurationUpdate:250,animation:!matchMedia('(prefers-reduced-motion: reduce)').matches,
 tooltip:{trigger:'item'},grid:{top:15,left:8,right:52,bottom:10,containLabel:true},
 xAxis:{type:'value',axisLabel,splitLine,min:0,max:names?.length===3?.11:names?.length===2?.22:1},
 yAxis:names?{type:'category',data:names,inverse:true,axisLabel}:{type:'value',axisLabel,splitLine,show:data.length>100},
 series:[names?{type:'bar',barWidth:30,label:{show:true,position:'right',color},data:data.map((value,i)=>({value,itemStyle:{color:i===names.length-1?'#ff746b':'#c9a6e8'}}))}:{type:'scatter',symbolSize:6,data,itemStyle:{color:data.length>100?'#c9a6e8':'#ff766b'}}]
 })
 })
 return <div ref={ref} role="img" aria-label={title} className={data.length===100?'short':'plot'}/>
}
export default function Methods(){
 const [q,set]=useSearchParams(),corr=q.get('lesson')==='corr'
 function update(key:string,value:string,replace=false){const p=new URLSearchParams(q);p.set(key,value);set(p,{replace,preventScrollReset:true})}
 const n=Math.max(2,Math.min(100,Math.round(Number(q.get('count'))||50))),r=Math.max(0,Math.min(1,Number(q.get('rho')??.7)||0))
 const dots=(k:number)=>Array.from({length:100},(_,i)=>[i%k/(k-1),Math.floor(i/k)])
 const cloud=Array.from({length:200},(_,i)=>{const a=i/200,b=(i*73%199)/199;return [a,r*a+Math.sqrt(1-r*r)*b]})
 const scores=(corr?[.055-.05*r,.065-.05*r,.09]:[.02,.02+.09*(n-2)/48]).map(v=>+v.toFixed(3)),names=corr?['IL-6','hs-CRP','Вместе']:['А','Б']
 return <section><h2>Почему методы расходятся?</h2><p>Разберём два источника ошибки на простых примерах. Здесь используются только демоданные.</p>
 <div className="group wide">{['01　Много уникальных значений','02　Связанные признаки'].map((t,i)=><button key={i} aria-pressed={!!i===corr} onClick={()=>update('lesson',i?'corr':'noise')}>{t}</button>)}</div>
 <div className="frame" key={String(corr)}><div className="split"><div><h3>{corr?'IL-6 и hs-CRP':'Два шумовых признака'}</h3>
 {corr?<Chart data={cloud} title="Чем выше корреляция, тем ближе точки к диагонали"/>:<>{[2,n].map((k,i)=><div key={i}>{i?'Б':'А'} · {k} знач. · 100 наблюдений<Chart data={dots(k)} title={k+' разных значений'}/></div>)}</>}
 <label>{corr?'Корреляция':'Число значений Б'}　{fmt(corr?r:n)}<input type="range" min={corr?0:2} max={corr?1:100} step={corr?.01:1} value={corr?r:n} onChange={e=>update(corr?'rho':'count',e.target.value,true)}/></label></div>
 <div><h3>{corr?'Падение ROC-AUC':'Что видит MDI'}</h3><Chart data={scores} names={names} title={names.map((a,i)=>a+' '+scores[i]).join(', ')}/>
 <p>{corr?'ROC-AUC показывает, как хорошо модель отличает один класс от другого. Если перемешать значения одного показателя, второй может сохранить часть информации. При совместной перестановке эта подсказка исчезает.':'Шум — случайные числа. Дерево ищет границу, которая лучше разделит классы. MDI учитывает, насколько однороднее стали группы. '+(n===2?'Здесь у столбцов одинаковое число границ.':'У Б до '+(n-1)+' границ вместо одной. Больше попыток — выше шанс случайно получить удачное разделение.')}</p></div></div>
 <div className="actions"><button onClick={()=>corr?update('lesson','noise'):update('count','50')}>{corr?'← Назад':'Сбросить'}</button>{corr?<Link className="primary" to={'/experiment?'+q}>К эксперименту →</Link>:<button className="primary" onClick={()=>update('lesson','corr')}>Дальше к корреляции →</button>}</div></div></section>
}
