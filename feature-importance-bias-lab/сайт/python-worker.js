let py=null;
const loaded=new Set(), files=new Set();
const status=s=>self.postMessage({status:s});
self.onmessage=async({data})=>{
 let phase='environment';
 try{
  if(!py){
   status('Загрузка ядра Python (один раз за сеанс)…');
   importScripts('https://cdn.jsdelivr.net/pyodide/v0.27.7/full/pyodide.js');
   py=await loadPyodide();
  }
  const source=[data.setup,data.code,data.check].join('\n');
  const packages=['pandas'];
  if(/\b(?:numpy|np)\b/.test(source))packages.push('numpy');
  if(/\bsklearn\b/.test(source))packages.push('scikit-learn');
  const plotting=/\b(?:plt|matplotlib|seaborn)\b|\.plot\s*\(/.test(source);
  if(plotting)packages.push('matplotlib');
  if(/spearman|\.corr\s*\(/.test(source))packages.push('scipy');
  const needed=packages.filter(p=>!loaded.has(p));
  if(needed.length){
   status('Загрузка библиотек: '+needed.join(', ')+'…');
   await py.loadPackage(needed);
   needed.forEach(p=>loaded.add(p));
  }
  for(const name of ['cleveland.csv','scenario_results.csv','repeated_results.csv']){
   if(files.has(name)||!source.includes(name))continue;
   status('Загрузка данных: '+name+'…');
   const res=await fetch(new URL(name,self.location.href));
   if(!res.ok)throw Error('Не удалось загрузить '+name+' (HTTP '+res.status+')');
   py.FS.writeFile(name,new Uint8Array(await res.arrayBuffer()));
   files.add(name);
  }
  status('Выполнение Python…');
  py.setStdout({batched:s=>self.postMessage({out:s+'\n'})});
  py.setStderr({batched:s=>self.postMessage({out:s+'\n'})});
  const g=py.toPy({});
  try{
   if(plotting)await py.runPythonAsync("import matplotlib\nmatplotlib.use('Agg')\nimport matplotlib.pyplot as plt\nplt.close('all')",{globals:g});
   await py.loadPackagesFromImports(data.setup+'\n'+data.code);
   await py.runPythonAsync(data.setup,{globals:g});
   phase='student';
   await py.runPythonAsync(data.code,{globals:g});
   if(data.check){
    status('Проверка решения…');
    await py.runPythonAsync(data.check,{globals:g});
   }
   phase='environment';
   if(plotting){
    const plots=await py.runPythonAsync("import io, base64\n_images = []\nfor _n in plt.get_fignums():\n    _buf = io.BytesIO()\n    plt.figure(_n).savefig(_buf, format='png', bbox_inches='tight', dpi=110)\n    _images.append(base64.b64encode(_buf.getvalue()).decode('ascii'))\nplt.close('all')\n_images",{globals:g});
    try{self.postMessage({plots:plots.toJs()});}finally{plots.destroy();}
   }
   self.postMessage({done:true,passed:!!data.check});
  }finally{g.destroy();}
 }catch(e){self.postMessage({done:true,error:String(e),failure:phase==='student' && !!data.check});}
};