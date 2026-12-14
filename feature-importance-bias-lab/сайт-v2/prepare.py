from pathlib import Path
import csv, json, subprocess, shutil, re
site=Path('../сайт')
out=Path('public/course')
out.mkdir(exist_ok=True)
for f in ['style.css','learning.css','navigation.css','code-course.css','heart-icon.svg','python-worker.js','cleveland.csv','scenario_results.csv','repeated_results.csv','pyodide-0.27.7']:
    src=site/f
    if src.is_dir(): shutil.copytree(src,out/f,dirs_exist_ok=True)
    else: shutil.copyfile(src,out/f)
for f in ['course.html','learning.js','solutions.js','curriculum.js']:
    s=(site/f).read_text('utf-8-sig')
    s=re.sub(r'^\["MDI-OOB".*$', '["Сравнение","Важность показывает, как модель использует столбец. Ранг показывает его место среди других. Сравнивай места, поскольку у двух оценок разные единицы."]],',s,flags=re.M)
    s=s.replace(',"mdi_oob"','').replace(r', \"mdi_oob\"','').replace(r',\"mdi_oob\"','').replace('трёх названий','двух названий')
    s=s.replace('трёх столбцов MARS','двух столбцов MARS').replace('heart-icon.svg','/logo.svg').replace('results.html','/results?source=real').replace('about.html','/methods?source=real').replace('index.html','/').replace('fib-code','cr-code').replace('fib-course','cr-course').replace('Feature Importance Bias Lab','CardioRank').replace('</head>','<link rel="stylesheet" href="/course.css"></head>')
    if f=='curriculum.js':
        s+='\nlessons[11].theory.push(["Как повторить сравнение исследователя","E00 — исходный лес. В N01–N03 добавлен шум с 2, 10 и 50 значениями. В E01–E09 меняется связь с возрастом, в U01–U03 она нелинейная. Сопоставь E09 с N03 при одинаковой кардинальности и одинаковом seed. Так мы отделяем эффект связи от числа значений.","m = results.pivot(index=\\"repeat_id\\", columns=\\"experiment_id\\", values=\\"mdi_mean_absolute_rank_shift\\")\\nd = m[\\"E09\\"] - m[\\"N03\\"]\\nprint(d.mean(), d.std())"],["Как читать код","pivot ставит номера повторов в строки, сценарии в столбцы, а средний абсолютный сдвиг мест исходных признаков (MARS) в ячейки. Вычитание сопоставляет строки по номеру повтора. mean даёт среднюю разницу, std показывает разброс. Попробуй заменить E09 на U03 и mdi на pi. В результатах можно проверить все 14 пар."]);'
    (out/f).write_text(s,'utf8')
def read(file):
    raw=subprocess.check_output(['git','show','de9a2ff:feature-importance-bias-lab/'+file+'.csv']).decode('utf-8-sig')
    return list(csv.DictReader(raw.splitlines()))
real={}
mars={}
for r in read('experiments/repeated_results'):
    if r['feature']=='age': mars.setdefault(r['experiment_id'],[]).append([float(r[m+'_mean_absolute_rank_shift']) for m in ['mdi','pi']])
    name=r['feature'] if '_' not in r['feature'] else 'Добавленный признак'
    a=real.setdefault(r['experiment_id'],{}).setdefault(name,[])
    a.append([float(r[k]) for k in ('mdi','pi_mean','mdi_rank','pi_rank')])
assert len(real)==16 and all(len(a)==5 for d in real.values() for a in d.values())
for r in read('research/methods'):
    if r['method'] in ('mdi','pi'):
        j=int(r['method']=='pi')
        assert abs(sum(a[j] for a in mars[r['experiment_id']])/5-float(r['mars_mean']))<1e-7
pairs=[r for r in read('research/contrasts') if r['method'] in ('mdi','pi')]
Path('real.json').write_text(json.dumps(dict(real=real,pairs=pairs,mars=mars),ensure_ascii=False),'utf8')
demo=[]
for x,k in enumerate([5,10,20,50,100]):
    for y,c in enumerate([.9,.7,.5,.3,.1]):
        i=[5,4,3,2,1][x] if y==0 else min(5,5-x+(y//2 if x<4 else 1+y//3))
        j=min(5,i+max(0,3-y)) if x else 5
        a=[1,2,3,4]; a.insert(i-1,0)
        b=[1,2,3,4]; b.insert(j-1,0)
        for t,n in enumerate(['Антитромбин III','Тропонин I','IL-6','hs-CRP','D-димер']):
            m,p=a.index(t)+1,b.index(t)+1
            u,v=(x+1)*.25,(5-y)*.5
            demo.append(dict(biomarker=n,cardinality=k,correlation=c,mdiImportance=(6-m)/15,permutationImportance=(6-p)/100,mdiRank=m,permutationRank=p,mdiBias=u,permutationBias=v,confidenceInterval=[[u-.18,u+.18],[v-.18,v+.18]],repetitions=0,dataSource='Учебный пример',isDemo=True))
Path('demo.json').write_text(json.dumps(demo,ensure_ascii=False),'utf8')


