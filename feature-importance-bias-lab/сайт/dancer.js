(() => {
  const host = document.querySelector('.hero');
  const canvas = document.createElement('canvas');
  canvas.className = 'dancer';
  canvas.setAttribute('aria-hidden','true');
  host.append(canvas);
  if (!window.THREE || !canvas.getContext('webgl2',{alpha:true,antialias:true})) return;
  const T=THREE, V=T.Vector3, scene=new T.Scene();
  const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true});
  host.classList.add('has-3d');
  const camera=new T.OrthographicCamera(-2.45,2.45,3.98,-.62,.1,30);
  camera.position.set(0,1.6,10);
  camera.lookAt(0,0,0);
  scene.add(new T.HemisphereLight(0xfff3ef,0xad546c,1.55));
  function light(x,y,z,c,p) {
    const l=new T.DirectionalLight(c,p);
    l.position.set(x,y,z);scene.add(l);
  }
  light(-4,6,4,0xffeee0,2.3);
  light(3,3,-4,0xff8292,4);
  light(4,1,2,0xd1aeff,.8);
  const group=(parent,x=0,y=0,z=0)=>{
    const g=new T.Group(); parent.add(g);g.position.set(x,y,z);return g;
  };
  const mat=(color,roughness=.38)=>new T.MeshStandardMaterial({color,roughness});
  const red=mat(0xff4356,.29), coral=mat(0xff756b), ivory=mat(0xfff0d7), ink=mat(0x260d25,.25), pink=mat(0xee2858), lilac=mat(0xc197ff);
  const sphere=new T.SphereGeometry(1,32,24);
  function ball(parent,m,x,y,z,w,h=w,d=w){
    const o=new T.Mesh(sphere,m);parent.add(o);o.position.set(x,y,z);o.scale.set(w,h,d);return o;
  }
  const pivot=group(scene), body=group(pivot);
  // Rounded heart built from nested contours on both sides.
  const path=new T.Shape();
  path.moveTo(0,.54);
  path.bezierCurveTo(-.53,1.17,-1.35,.41,-.73,-.22);
  path.bezierCurveTo(-.48,-.48,-.09,-.78,0,-.8);
  path.bezierCurveTo(.09,-.78,.48,-.48,.73,-.22);
  path.bezierCurveTo(1.35,.41,.53,1.17,0,.54);
  const shape=new T.ExtrudeGeometry(path,{depth:.24,bevelSegments:16,bevelSize:.16,bevelThickness:.36,curveSegments:32});
  shape.translate(0,0,-.12);
  const pos=shape.attributes.position;
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i), y=pos.getY(i);
    pos.setZ(i,pos.getZ(i)*(1.26-.26*(x*x+y*y)));
  }
  shape.computeVertexNormals();
  // Average normals at shared bevel vertices to keep the glossy surface continuous.
  const normals=shape.attributes.normal, shared=new Map(), keys=[];
  for(let i=0;i<pos.count;i++){
    const key=[pos.getX(i),pos.getY(i),pos.getZ(i)].map(n=>Math.round(n*10000)).join(',');
    keys.push(key);
    if(!shared.has(key)) shared.set(key,new V());
    shared.get(key).add(new V().fromBufferAttribute(normals,i));
  }
  keys.forEach((key,i)=>{
    const n=shared.get(key).normalize();
    normals.setXYZ(i,n.x,n.y,n.z);
  });
  body.add(new T.Mesh(shape,red));
  const eyes=[];
  for(const s of [-1,1]){
    const eye=group(body,s*.36,.12,.58);eyes.push(eye);
    ball(eye,ink,0,0,0,.096,.142,.06);
    ball(eye,ivory,-.023,.047,.056,.028);
    ball(body,pink,s*.56,-.054,.565,.119,.052,.025);
  }
  const smile=new T.QuadraticBezierCurve3(new V(-.14,-.066,.603),new V(0,-.27,.61),new V(.14,-.066,.603));
  body.add(new T.Mesh(new T.TubeGeometry(smile,24,.023,10),ink));
  const limbs=[];
  for(const s of [-1,1]){
    const shoe=group(pivot), palm=group(pivot);
    ball(shoe,ivory,s*.055,-.075,.035,.275,.065,.30);
    ball(shoe,coral,s*.055,0,.035,.265,.14,.29);
    ball(shoe,ivory,s*.14,-.007,.17,.18,.106,.166);
    for(let i=0;i<2;i++)ball(shoe,ivory,0,.105,.05+i*.07,.117,.021,.025);
    ball(palm,ivory,0,0,0,.156,.13,.115);
    for(let i=-1;i<=1;i++)ball(palm,ivory,i*.091,.108,0,.056,.113-.018*Math.abs(i),.07).rotation.z=-i*.22;
    ball(palm,ivory,-s*.134,.021,.035,.06,.105,.067).rotation.z=s*.65;
    ball(palm,lilac,0,-.103,0,.133,.05,.106);
    function limb(x,y,end,r,m){
      const start=group(body,x,y,0),link=ball(pivot,m,0,0,0,r,1,r);
      limbs.push({start,end,link});
    }
    limb(s*.26,-.53,shoe,.093,coral);
    limb(s*.82,.05,palm,.079,coral);
    shoe.name=s<0?'left':'right';palm.name=s<0?'wave':'support';
  }
  const obj=name=>pivot.getObjectByName(name);
  const left=obj('left'),right=obj('right'),wave=obj('wave'),support=obj('support');
  const c=document.createElement('canvas');c.width=c.height=128;
  const ctx=c.getContext('2d'),gradient=ctx.createRadialGradient(64,64,0,64,64,64);
  gradient.addColorStop(0,'#fff');gradient.addColorStop(1,'#fff0');ctx.fillStyle=gradient;ctx.fillRect(0,0,128,128);
  const tex=new T.CanvasTexture(c);
  function spot(parent,color,w,d,opacity){
    const floor=new T.Mesh(new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({map:tex,color,transparent:true,opacity,depthWrite:false}));
    floor.rotation.x=-Math.PI/2;parent.add(floor);return floor;
  }
  spot(scene,0xff606f,4.7,3.7,.54);
  const shadows=[left,right,support].map(()=>spot(scene,0x10000c,1.12,1.2,.96));
  // Beat, torso x/y, roll, yaw, left and right ankle targets, supporting hand x/y.
  const poses=[
    [0,0,1.31,0,0,-.51,.14,.51,.14,1.34,.99],
    [1,-.28,1.19,13,-22,-.51,.14,.84,.42,1.03,1.9],
    [2,0,1.34,0,0,-.51,.14,.51,.14,1.32,1],
    [3,.26,1.16,-14,22,-.85,.46,.51,.14,1.49,.77],
    [4,-.14,1.04,-32,0,-.51,.14,.51,.14,0,.13],
    [5,-.46,1.18,-71,0,-1.43,.93,-.7,.24,0,.13],
    [6,-.30,1.52,-132,0,-.69,2.94,-1.55,1.73,0,.13],
    [7,-.14,1.59,-148,0,.29,3.03,-1.5,2.13,0,.13],
    [8,-.1,1.57,-151,90,.52,2.9,-1.32,2.56,0,.13],
    [9,-.15,1.55,-145,180,.1,3.17,-1.66,1.89,0,.13],
    [10,-.1,1.57,-151,270,.52,2.9,-1.32,2.56,0,.13],
    [11,-.14,1.59,-148,360,.29,3.03,-1.5,2.13,0,.13],
    [12,-.36,1.41,-111,360,-1.29,2.66,-1.62,1.11,0,.13],
    [13,-.46,1.18,-71,360,-1.43,.93,-.7,.24,0,.13],
    [14,-.14,1.04,-32,360,-.51,.14,.51,.14,0,.13],
    [15,.18,1.28,-10,370,-.78,.38,.51,.14,1.39,1.89],
    [16,0,1.31,0,360,-.51,.14,.51,.14,1.34,.99]
  ];
  const up=new V(0,1,0),v=new V(),rad=Math.PI/180;
  function pose(t, greeting=0){
    const i=Math.floor(t),u=t-i,k=u*u*(3-2*u);
    const [,x,y,a,b,l,h,r,j,p,q]=poses[i].map((n,m)=>n+(poses[i+1][m]-n)*(m===4&&i>=7&&i<11?u:k));
    body.position.set(x,y,0);body.rotation.z=a*rad;pivot.rotation.y=b*rad;
    // Transfer the load before swinging the trailing foot across the floor.
    left.position.set(l,h,0);right.position.set(r,j,0);
    if(i===4 || i===13){
      const f=i===4?k:1-k;

      right.position.y=.14+.36*Math.sin(Math.PI*f)+.10*f;
    }
    left.rotation.z=Math.min(1,h-.14)*-1.6;right.rotation.z=Math.min(1,j-.14)*-2.2;
    support.position.set(p,q,0);support.rotation.z=-1.57+.92*T.MathUtils.smoothstep(q,.42,1.9);
    if(q<.42) support.rotation.z=-Math.PI/2-q*.1;
    wave.position.set(-1.33,1.51-.5*Math.cos(t*Math.PI)+Math.min(1,Math.max(0,(-a-60)/80))*.46,.18);
    const balance=T.MathUtils.smoothstep(-a,45,128);
    wave.position.lerp(new V(1.15,1.87+.22*Math.sin(t*Math.PI),.18),balance);
    wave.position.y+=.76*Math.sin(Math.PI*balance);
    wave.rotation.z=.95+.55*Math.sin(t*Math.PI)-2.15*balance;
    if(greeting>0){
      const lift=T.MathUtils.smoothstep(greeting,0,.2)*(1-T.MathUtils.smoothstep(greeting,.8,1));
      const swing=Math.sin((greeting-.2)*10*Math.PI);
      body.rotation.z=-.12*lift;
      body.position.y+=lift*(.05+.035*swing);
      wave.position.x+=lift*(.18*swing-.14*Math.sin(Math.PI*lift));
      wave.position.y+=lift*(1.16+.05*swing);
      wave.position.z+=.28*lift;
      wave.rotation.z+=lift*(-.78-.64*swing);
    }
    for(const eye of eyes)eye.scale.y=1-.92*Math.pow(Math.max(0,Math.cos((t-2)*Math.PI/4)),90);
    body.updateMatrix();
    for(const {start,end,link} of limbs){
      v.copy(start.position).applyMatrix4(body.matrix);
      link.position.lerpVectors(v,end.position,.5);
      v.sub(end.position);link.scale.y=v.length()/2+.04;
      link.quaternion.setFromUnitVectors(up,v.normalize());
    }
    [left,right,support].forEach((o,n)=>{
      const shadow=shadows[n];shadow.position.copy(o.position).applyQuaternion(pivot.quaternion);
      shadow.material.opacity=.98*Math.max(0,1-shadow.position.y*1.65);shadow.position.y=.006;
    });
    renderer.render(scene,camera);
  }
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const introMs=2200;
  let visible=false,id,start;
  function frame(ms){
    if(visible && start===undefined) start=ms;
    const elapsed=Math.max(0,ms-(start??ms));
    if(reduced.matches) pose(0);
    else if(elapsed<introMs) pose(0,elapsed/introMs);
    else pose(((elapsed-introMs)/375)%16);
    if(visible&&!reduced.matches) id=requestAnimationFrame(frame);
  }
  function refresh(){cancelAnimationFrame(id);frame(performance.now())}
  new ResizeObserver(()=>{
    const w=Math.min(1100,Math.round(canvas.clientWidth*devicePixelRatio));
    renderer.setSize(w,Math.round(w*.94),false);refresh();
  }).observe(canvas);
  new IntersectionObserver(([e])=>{visible=e.isIntersecting;refresh()}).observe(canvas);
  reduced.addEventListener('change',refresh);
})();
