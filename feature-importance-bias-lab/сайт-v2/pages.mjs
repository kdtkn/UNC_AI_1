import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
const root='pages-build'
const base='/UNC_AI_1/cardiorank/'
for(const file of ['course/course.html','course/learning.js']){
 const path=root+'/'+file
 writeFileSync(path,readFileSync(path,'utf8').replaceAll('href="/','href="'+base).replaceAll("'/results?", "'"+base+"results?"))
}
for(const route of ['experiment','results','methods']){
 mkdirSync(root+'/'+route,{recursive:true})
 writeFileSync(root+'/'+route+'/index.html',readFileSync(root+'/index.html'))
}

