import demo from './demo.json'
import research from './real.json'
import {create} from 'zustand'
export const {pairs}=research
const raw:Record<string,Record<string,number[][]>>=research.real
const labels:Record<string,string>={age:'Возраст',sex:'Пол',cp:'Тип боли в груди',trestbps:'Давление в покое',chol:'Холестерин',fbs:'Сахар натощак',restecg:'ЭКГ в покое',thalach:'Максимальный пульс',exang:'Стенокардия при нагрузке',oldpeak:'Депрессия ST',slope:'Наклон ST',ca:'Число сосудов',thal:'Результат теста thal'}
export const mean=(a:number[])=>a.reduce((s,n)=>s+n,0)/a.length
export const fmt=(n:number,d=2)=>Number(n.toFixed(d)).toLocaleString('ru-RU',{maximumFractionDigits:d})
export const methods=['MDI','Permutation']
export const useNotice=create<{message:string,set:(message:string)=>void}>(set=>({message:'',set:message=>set({message})}))
export function model(q:URLSearchParams){
 const real=q.get('source')==='real', ks=real?[2,10,50]:[5,10,20,50,100], cs=real?[.8,.5,.1]:[.9,.7,.5,.3,.1]
 const k=ks.includes(Number(q.get('k')))?Number(q.get('k')):50,c=cs.includes(Number(q.get('c')))?Number(q.get('c')):cs[1]
 const method=q.get('method')==='pi'?1:0
 const id=(x:number,y:number)=>'E0'+(ks.indexOf(x)*3+cs.length-cs.indexOf(y))
 function rows(x=k,y=c,code=id(x,y)){
 if(!real)return demo.filter(d=>d.cardinality===x&&d.correlation===y).map(d=>({name:d.biomarker,r:[d.mdiRank,d.permutationRank],scores:[d.mdiImportance,d.permutationImportance]}))
 return Object.entries(raw[code]||{}).map(([key,a])=>({name:labels[key]||key,r:[2,3].map(i=>mean(a.map(b=>b[i]))),scores:[0,1].map(i=>mean(a.map(b=>b[i])))}))
 }
 const list=rows(),name=list.find(t=>t.name===q.get('feature'))?.name||list[0].name
 function point(x=k,y=c){
 const row=rows(x,y).find(t=>t.name===name)!
 const d=demo.find(t=>t.cardinality===x&&t.correlation===y)
 const runs=real?[0,1].map(i=>(research.mars as Record<string,number[][]>)[id(x,y)].map(a=>a[i])):[]
 const values=real?runs.map(mean):[d!.mdiBias,d!.permutationBias]
 const range=real?runs.map(a=>[Math.min(...a),Math.max(...a)]):d!.confidenceInterval
 const letter=range[0][0]>range[1][1]?'M':range[1][0]>range[0][1]?'P':'–'
 return {...row,values,range,letter}
 }
 return {real,ks,cs,k,c,method,id,rows,list,name,point}
}
export type Data=ReturnType<typeof model>

