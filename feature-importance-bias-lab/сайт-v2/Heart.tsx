import {Suspense,useMemo,useRef,Component,ReactNode} from 'react'
import {Canvas,useFrame} from '@react-three/fiber'
import {useGLTF} from '@react-three/drei'
import {MeshSurfaceSampler} from 'three/examples/jsm/math/MeshSurfaceSampler.js'
import * as T from 'three'
function Cloud(){
 const {scene}=useGLTF(import.meta.env.BASE_URL+'heart.glb')
 const ref=useRef<T.Group>(null)
 const [geo,skin]=useMemo(()=>{
 const mesh=scene.getObjectByProperty('isMesh',true) as T.Mesh
 const sampler=new MeshSurfaceSampler(mesh).build(),v=new T.Vector3(),n=new T.Vector3()
 const xyz=[],rgb=[],count=innerWidth<700||navigator.hardwareConcurrency<=4?17000:52000
 for(let i=0;i<count;i++){
 sampler.sample(v,n)
 xyz.push(v.x,v.y,v.z)
 const f=(.24+Math.random()*.7)*(1.25-.78*Math.abs(n.z))
 rgb.push(f*1.6,f*.27,f*.17)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
 g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
 return [g,mesh.geometry]
 },[scene])
 useFrame(({clock,pointer})=>{
 const t=clock.elapsedTime,g=ref.current!
 g.rotation.y+=((.25*Math.sin(t*.38)+pointer.x*.28)-g.rotation.y)*.04
 g.rotation.x+=(-pointer.y*.15-g.rotation.x)*.04
 g.scale.setScalar(1+.024*Math.pow(Math.sin(t*2.7),12))
 })
 return <group ref={ref} rotation={[0,0,.22]}><mesh geometry={skin}><meshStandardMaterial color="#471221" roughness={.68}/></mesh>
 {[.0075,.026].map((s,i)=><points key={s} geometry={geo}><pointsMaterial vertexColors size={s} transparent opacity={i?.046:.94} blending={T.AdditiveBlending} depthWrite={false}/></points>)}</group>
}
class Safe extends Component<{children:ReactNode},{error:boolean}>{
 state={error:false}
 static getDerivedStateFromError(){return {error:true}}
 render(){return this.state.error?<Still/>:this.props.children}
}
function Still(){return <img src={import.meta.env.BASE_URL+"still.svg"} alt="Сердце"/>}
export default function Heart(){
 return <div className="heart" aria-hidden="true"><div className="orbit"/><Safe>{matchMedia('(prefers-reduced-motion: reduce)').matches?<Still/>:<Canvas dpr={[1,1.7]} camera={{position:[0,0,3],fov:39}} fallback={<Still/>}><ambientLight intensity={.6}/><directionalLight position={[-3,4,3]} intensity={3}/><Suspense fallback={null}><Cloud/></Suspense></Canvas>}</Safe></div>
}


