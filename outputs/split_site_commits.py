import os,subprocess,tempfile
from pathlib import Path
def git(*args,data=None):
    return subprocess.check_output(['git',*args],input=data).strip().decode()
root='feature-importance-bias-lab/'
site=root+'сайт/'
def read(ref,path):
    return subprocess.check_output(['git','show',ref+':'+site+path])
def replace(path,*pairs):
    b=read('',path)
    for old,new in pairs:b=b.replace(old.encode(),new.encode())
    git('update-index','--add','--cacheinfo','100644',git('hash-object','-w','--stdin',data=b),site+path)
def commit(title,*files,ref='51c6493'):
    global head
    if files:git('restore','--staged','--source='+ref,'--',*[site+x if not x.startswith('/') else root+x[1:] for x in files])
    tree=git('write-tree')
    assert tree!=git('rev-parse',head+'^{tree}'),title
    head=git('commit-tree',tree,'-p',head,'-m',title)
    print(head,title)
assert git('branch','--show-current')=='ml-engineer-assistant'
old=git('rev-parse','51c6493')
assert git('rev-parse','HEAD')==old
with tempfile.TemporaryDirectory() as d:
    os.environ['GIT_INDEX_FILE']=d+'/index'
    for public in (False,True):
        head='3dffd72' if public else 'e58dde5'
        git('read-tree',head)
        if public:
            commit('Добавить танцующее SVG-сердечко','navigation.css','dancing-heart.svg',ref='aa7b152')
            commit('Добавить 3D-сердечко с приветствием и брейкдансом','index.html','navigation.css','dancer.js','three.min.js','three-LICENSE.txt',ref='e58dde5')
        replace('course.html',('curriculum.js?v=6','curriculum.js?v=7'))
        commit('Начать первый урок с определения набора данных и уточнить цель исследования','curriculum.js')
        replace('index.html',('class="secondary"','class="primary"'),('src="home.js"','src="home.js?v=heart"'))
        commit('Унифицировать кнопки трёх маршрутов на главной','home.js')
        replace('course.html',('learning.js?v=7','learning.js?v=8'))
        commit('Подготавливать Python в фоне и разделить тайм-ауты загрузки и проверки','learning.js','python-worker.js','/prepare_course.py',*([] if public else ['/.gitignore']))
        for page in ['index.html','research.html','about.html']:
            replace(page,('kdtkn/UNC_AI_1/tree/ml-engineer-assistant/feature-importance-bias-lab','varvaras888/UNC_AI_1/tree/main'),('/blob/334a4d4/','/blob/main/'))
        commit('Направить ссылки GitHub на main командного репозитория')
        commit('Обновить значок вкладки и логотип на всех страницах','index.html','course.html','research.html','about.html','results.html','style.css','heart-icon.svg')
        if public:
            commit('Разместить Pyodide и зависимости курса рядом с сайтом','pyodide-0.27.7',ref='c7ce8fd')
            assert git('write-tree')==git('rev-parse','c7ce8fd^{tree}')
        else:
            assert git('write-tree')==git('rev-parse','51c6493^{tree}')
            local=head
    git('update-ref','refs/heads/ml-engineer-assistant',local,old)
    git('update-ref','refs/heads/work/site-publication-split',head)
