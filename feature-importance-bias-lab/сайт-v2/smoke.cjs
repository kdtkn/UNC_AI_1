const {chromium}=require('playwright')
const assert=require('node:assert')
;(async()=>{
 const b=await chromium.launch({channel:'msedge',headless:true,args:['--enable-unsafe-swiftshader']})
 try{
 const p=await b.newPage()
 const errors=[]
 p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)})
 p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,200))})
 const go=path=>p.goto('http://127.0.0.1:'+(process.env.COURSE_ONLY?4174:4173)+path)
 if(!process.env.COURSE_ONLY){ await go('/')
 await p.waitForSelector('h1')
 await p.waitForTimeout(1800)
 await p.screenshot({path:'test-home.png'})
 for(const route of ['/','/experiment','/results','/results?view=map&source=real','/methods','/methods?lesson=corr']){
 if(route!=='/')await go(route)
 await p.waitForSelector('main section')
 for(const width of [1920,1440,1280,1024,768,390,360]){
 await p.setViewportSize({width,height:820})
 await p.waitForTimeout(100)
 const w=await p.evaluate(()=>document.documentElement.scrollWidth)
 if(w>width)errors.push(route+' overflow '+width+' '+w)
 }
 }
 await p.setViewportSize({width:1280,height:800})
 await go('/experiment')
 assert.deepEqual(await p.locator('strong').allTextContents(),['2','4'])
 await p.locator('.gridmap button').first().click()
 await p.getByText('Permutation',{exact:true}).first().click()
 await p.locator('a.primary').click()
 await p.locator('tbody button').last().click()
 await Promise.all([p.waitForEvent('download'),p.getByText('Скачать CSV').click()])
 await p.locator('button.primary').click()
 await p.waitForSelector('.gridmap button');await p.locator('.source').selectOption('real')
 await p.waitForSelector('section section')
 console.log(p.url());assert.equal(await p.locator('.gridmap button').count(),9)
 console.log('Site',errors)}
 await go('/course/course.html#lesson-1-practice')
 for(let i=0;i<12;i++){
 await p.evaluate(i=>location.hash='lesson-'+(i+1)+'-practice',i)
 await p.waitForFunction(i=>document.querySelector('[aria-current=true][data-lesson]')?.dataset.lesson===String(i),i)
 await p.locator('textarea').fill(await p.evaluate(i=>workedSolutions[i][0],i))
 await p.getByText('Отправить решение',{exact:true}).click()
 try{await p.waitForFunction(()=>/принято|Ошибка|Не удалось|не прош|дольше/.test(document.querySelector('.code-workbench [role=status]').innerText),null,{timeout:60000})}catch{}
 const status=await p.locator('.code-workbench [role=status]').innerText()
 console.log(i+1,status)
 if(!status.includes('принято'))errors.push((await p.locator('.console-output').innerText()).slice(-350))
 }
 assert.deepEqual(errors,[])
 }finally{await b.close()}
})()



