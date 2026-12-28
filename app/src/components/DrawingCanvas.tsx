import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import { type Brush, type Layer, type Point, type Shape, type TextureKind, type Tool } from '../types'
import { angleDeg, bounds, dist, hitShape, interiorAngle, shapePath, snapPoint, snapToObjects, uid } from '../lib/geometry'

type Interaction={type:'move'|'handle'|'draw'|'pan';ids:string[];handle?:number;start:Point;original:Record<string,Point[]>;panStart?:Point;historyStarted:boolean}
type Props={shapes:Shape[];layers:Layer[];activeLayer:string;tool:Tool;color:string;width:number;hardness:number;opacity:number;brush:Brush;texture:TextureKind;fill:string;useFill:boolean;closePath:boolean;snapGrid:boolean;snapAngles:boolean;snapObjects:boolean;zoom:number;pan:Point;documentWidth:number;documentHeight:number;selectedId:string|null;selectedIds:string[];onSelect:(id:string|null,additive?:boolean)=>void;onCommit:(shape:Shape)=>void;onBeginHistory:()=>void;onTransform:(ids:string[],points:Record<string,Point[]>)=>void;onDelete:(id:string)=>void;onCursor:(p:Point|null)=>void;onHint:(hint:string)=>void;onPan:(pan:Point)=>void;onZoom:(zoom:number)=>void}

export default function DrawingCanvas(props:Props){
 const svgRef=useRef<SVGSVGElement>(null),interaction=useRef<Interaction|null>(null)
 const[draft,setDraft]=useState<Shape|null>(null),[anglePoints,setAnglePoints]=useState<Point[]>([]),[angleCursor,setAngleCursor]=useState<Point|null>(null),[polyPoints,setPolyPoints]=useState<Point[]>([]),[bezierPoints,setBezierPoints]=useState<Point[]>([])
 const{shapes,layers,tool,selectedIds}=props,orderedShapes=[...shapes].sort((a,b)=>layers.findIndex(l=>l.id===a.layerId)-layers.findIndex(l=>l.id===b.layerId))
 const pointFromEvent=(e:ReactPointerEvent<SVGSVGElement>):Point=>{const svg=svgRef.current!,point=svg.createSVGPoint();point.x=e.clientX;point.y=e.clientY;const p=point.matrixTransform(svg.getScreenCTM()!.inverse());return{x:Math.max(0,Math.min(props.documentWidth,p.x)),y:Math.max(0,Math.min(props.documentHeight,p.y))}}
 const baseShape=(kind:Shape['kind'],points:Point[]):Shape=>({id:uid(),kind,points,color:props.color,width:props.width,hardness:props.hardness,opacity:props.opacity,brush:props.brush,layerId:props.activeLayer,fill:props.useFill?props.fill:undefined,closed:kind==='path'?props.closePath:kind==='rect',texture:kind==='texture'?props.texture:undefined,visible:true})
 const finishPolyline=()=>{if(polyPoints.length>=2){props.onCommit(baseShape('polyline',polyPoints));setPolyPoints([]);props.onHint('Polyline added.')}}
 useEffect(()=>{const key=(e:KeyboardEvent)=>{if(tool==='polyline'&&e.key==='Enter')finishPolyline();if(tool==='polyline'&&e.key==='Escape')setPolyPoints([])};window.addEventListener('keydown',key);return()=>window.removeEventListener('keydown',key)},[tool,polyPoints])
 const startHistory=(i:Interaction)=>{if(!i.historyStarted){props.onBeginHistory();i.historyStarted=true}}
 const objectSnap=(p:Point)=>props.snapObjects?snapToObjects(p,shapes.filter(s=>!selectedIds.includes(s.id))):p
 const onPointerDown=(e:ReactPointerEvent<SVGSVGElement>)=>{
  if(e.button!==0&&e.pointerType==='mouse')return
  const raw=pointFromEvent(e),p=objectSnap(raw);e.currentTarget.setPointerCapture(e.pointerId)
  const layer=layers.find(l=>l.id===props.activeLayer)
  if(tool!=='select'&&tool!=='eraser'&&tool!=='pan'&&layer?.locked){props.onHint('This layer is locked. Unlock it to draw.');return}
  if(tool==='pan'){interaction.current={type:'pan',ids:[],start:raw,original:{},panStart:props.pan,historyStarted:true};return}
  if(tool==='select'){
   const target=e.target as Element,handle=target.getAttribute('data-handle'),handleId=target.getAttribute('data-shape-id')
   if(handle!==null&&handleId){const shape=shapes.find(s=>s.id===handleId);if(shape){interaction.current={type:'handle',ids:[shape.id],handle:Number(handle),start:p,original:{[shape.id]:shape.points},historyStarted:false};return}}
   const shape=[...orderedShapes].reverse().find(s=>{const l=layers.find(layer=>layer.id===s.layerId);return l?.visible&&!l.locked&&s.visible!==false&&hitShape(s,p)})
   const additive=e.shiftKey;props.onSelect(shape?.id||null,additive)
   const ids=additive&&shape?[...new Set([...selectedIds,shape.id])]:shape?[shape.id]:[]
   if(shape)interaction.current={type:'move',ids,start:p,original:Object.fromEntries(ids.map(id=>[id,shapes.find(s=>s.id===id)!.points])),historyStarted:false}
   return
  }
  if(tool==='eraser'){const shape=[...orderedShapes].reverse().find(s=>{const layer=layers.find(l=>l.id===s.layerId);return layer?.visible&&!layer.locked&&hitShape(s,raw,16)});if(shape)props.onDelete(shape.id);interaction.current={type:'move',ids:[],start:raw,original:{},historyStarted:true};return}
  if(tool==='angle'){
   if(anglePoints.length<2){setAnglePoints([...anglePoints,p]);props.onHint(anglePoints.length?'Tap the end of the second arm.':'Tap the end of the first arm.')}
   else{props.onCommit(baseShape('angle',[anglePoints[0],anglePoints[1],p]));setAnglePoints([]);setAngleCursor(null);props.onHint('Angle added. Tap a new vertex to measure again.')}return
  }
  if(tool==='polyline'){setPolyPoints([...polyPoints,p]);props.onHint('Click more points. Choose Finish polyline or press Enter.');return}
  if(tool==='bezier'){const next=[...bezierPoints,p];if(next.length===4){props.onCommit(baseShape('bezier',next));setBezierPoints([]);props.onHint('Cubic Bézier added.')}else{setBezierPoints(next);props.onHint(`Bézier control point ${next.length} of 4.`)}return}
  const kind=tool==='line'?'line':tool==='circle'?'circle':tool==='rect'?'rect':tool==='ellipse'?'ellipse':tool==='texture'?'texture':'path',start=snapPoint(p,undefined,props.snapGrid,false)
  interaction.current={type:'draw',ids:[],start,original:{},historyStarted:true};setDraft(baseShape(kind,[start,start]))
 }
 const onPointerMove=(e:ReactPointerEvent<SVGSVGElement>)=>{
  const raw=pointFromEvent(e);props.onCursor(raw);const i=interaction.current
  if(tool==='angle'&&anglePoints.length)setAngleCursor(raw);if(!i)return
  if(tool==='eraser'){const shape=[...orderedShapes].reverse().find(s=>{const layer=layers.find(l=>l.id===s.layerId);return layer?.visible&&!layer.locked&&hitShape(s,raw,16)});if(shape)props.onDelete(shape.id);return}
  if(i.type==='pan'&&i.panStart){props.onPan({x:i.panStart.x-(raw.x-i.start.x),y:i.panStart.y-(raw.y-i.start.y)});return}
  if(i.type==='draw'){
   if(tool==='draw')setDraft(current=>current&&dist(current.points[current.points.length-1],raw)>1.8?{...current,points:[...current.points,raw]}:current)
   else{const end=snapPoint(objectSnap(raw),tool==='line'?i.start:undefined,props.snapGrid,props.snapAngles,e.shiftKey);setDraft(current=>current?{...current,points:[i.start,end]}:current)}return
  }
  if(i.type==='move'){const dx=raw.x-i.start.x,dy=raw.y-i.start.y;if(Math.abs(dx)+Math.abs(dy)<.5)return;startHistory(i);props.onTransform(i.ids,Object.fromEntries(Object.entries(i.original).map(([id,pts])=>[id,pts.map(p=>({x:p.x+dx,y:p.y+dy}))])))}
  if(i.type==='handle'&&i.handle!==undefined){startHistory(i);const id=i.ids[0],next=i.original[id].map(p=>({...p}));next[i.handle]=snapPoint(objectSnap(raw),i.handle>0&&shapes.find(s=>s.id===id)?.kind==='line'?next[0]:undefined,props.snapGrid,props.snapAngles,e.shiftKey);props.onTransform([id],{[id]:next})}
 }
 const onPointerUp=(e:ReactPointerEvent<SVGSVGElement>)=>{if(interaction.current?.type==='draw'&&draft){const meaningful=draft.kind==='path'?draft.points.length>2:dist(draft.points[0],draft.points[1])>3;if(meaningful)props.onCommit(draft)}interaction.current=null;setDraft(null);if(e.currentTarget.hasPointerCapture(e.pointerId))e.currentTarget.releasePointerCapture(e.pointerId)}
 const renderShape=(shape:Shape)=>{
  const p=shape.points;if(p.length<2)return null;const filter=shape.brush==='watercolor'?'url(#watercolor)':shape.brush==='crayon'?'url(#crayon)':undefined
  const common={stroke:shape.color,strokeWidth:shape.width,opacity:shape.opacity*(.55+shape.hardness/220),strokeLinecap:'round' as const,strokeLinejoin:'round' as const,filter,strokeDasharray:shape.brush==='crayon'?`${shape.width*1.8} ${shape.width*.35}`:undefined}
  if(shape.kind==='circle')return <circle key={shape.id} cx={p[0].x} cy={p[0].y} r={dist(p[0],p[1])} fill={shape.fill||'none'}{...common}/>
  if(shape.kind==='ellipse')return <ellipse key={shape.id} cx={p[0].x} cy={p[0].y} rx={Math.abs(p[1].x-p[0].x)} ry={Math.abs(p[1].y-p[0].y)} fill={shape.fill||'none'}{...common}/>
  if(shape.kind==='rect')return <rect key={shape.id} x={Math.min(p[0].x,p[1].x)} y={Math.min(p[0].y,p[1].y)} width={Math.abs(p[1].x-p[0].x)} height={Math.abs(p[1].y-p[0].y)} fill={shape.fill||'none'}{...common}/>
  if(shape.kind==='texture'){const x=Math.min(p[0].x,p[1].x),y=Math.min(p[0].y,p[1].y),id=`live-texture-${shape.id}`;return <g key={shape.id}><defs><pattern id={id} width="20" height="20" patternUnits="userSpaceOnUse">{(shape.texture==='diagonal'||shape.texture==='crosshatch')&&<path d={`M-5 5L5-5M0 20L20 0M15 25L25 15${shape.texture==='crosshatch'?'M0 0L20 20M-5 15L5 25M15-5L25 5':''}`} fill="none" stroke={shape.color} strokeWidth={shape.width}/>} {shape.texture==='dots'&&<circle cx="5" cy="5" r="2.2" fill={shape.color}/>} {shape.texture==='waves'&&<path d="M0 10Q5 2 10 10T20 10" fill="none" stroke={shape.color} strokeWidth={shape.width}/>}</pattern></defs><rect x={x} y={y} width={Math.abs(p[1].x-p[0].x)} height={Math.abs(p[1].y-p[0].y)} fill={`url(#${id})`} opacity={shape.opacity}/></g>}
  if(shape.kind==='angle')return <AngleShape key={shape.id} shape={shape}/>
  return <path key={shape.id} d={shapePath(shape)} fill={shape.fill||'none'}{...common}/>
 }
 const selected=shapes.filter(s=>selectedIds.includes(s.id)),anglePreview=anglePoints.length===2&&angleCursor?baseShape('angle',[anglePoints[0],anglePoints[1],angleCursor]):null
 const viewWidth=props.documentWidth/props.zoom,viewHeight=props.documentHeight/props.zoom,maxX=Math.max(0,props.documentWidth-viewWidth),maxY=Math.max(0,props.documentHeight-viewHeight),vx=Math.max(0,Math.min(maxX,props.pan.x)),vy=Math.max(0,Math.min(maxY,props.pan.y)),viewBox=`${vx} ${vy} ${viewWidth} ${viewHeight}`
 const multiDraft=tool==='polyline'&&polyPoints.length?baseShape('polyline',[...polyPoints,...(angleCursor?[angleCursor]:[])]):tool==='bezier'&&bezierPoints.length>1?baseShape('bezier',bezierPoints):null
 return <svg ref={svgRef} id="drawing-canvas" className={`drawing-canvas tool-${tool}`} style={{aspectRatio:`${props.documentWidth}/${props.documentHeight}`}} viewBox={viewBox} role="img" aria-label={`Drawing workspace, ${props.documentWidth/4} by ${props.documentHeight/4} millimetres`} onPointerDown={onPointerDown} onPointerMove={e=>{setAngleCursor(pointFromEvent(e));onPointerMove(e)}} onPointerUp={onPointerUp} onPointerCancel={onPointerUp} onPointerLeave={()=>props.onCursor(null)} onWheel={e=>{e.preventDefault();props.onZoom(Math.max(.75,Math.min(4,props.zoom+(e.deltaY<0?.25:-.25))))}}>
  <defs><pattern id="small-grid" width="10" height="10" patternUnits="userSpaceOnUse"><path d="M10 0H0V10" fill="none" stroke="#e9e3db" strokeWidth=".55"/></pattern><pattern id="large-grid" width="50" height="50" patternUnits="userSpaceOnUse"><rect width="50" height="50" fill="url(#small-grid)"/><path d="M50 0H0V50" fill="none" stroke="#d8d0c5" strokeWidth=".9"/></pattern><filter id="watercolor"><feTurbulence type="fractalNoise" baseFrequency=".035" numOctaves="2" seed="8" result="noise"/><feDisplacementMap in="SourceGraphic" in2="noise" scale="3"/><feGaussianBlur stdDeviation=".35"/></filter><filter id="crayon"><feTurbulence type="fractalNoise" baseFrequency=".7" numOctaves="2" seed="4" result="noise"/><feDisplacementMap in="SourceGraphic" in2="noise" scale="1.8"/></filter></defs>
  <rect x="0" y="0" width={props.documentWidth} height={props.documentHeight} fill="#fffdf9"/><rect x="0" y="0" width={props.documentWidth} height={props.documentHeight} fill="url(#large-grid)" pointerEvents="none"/><rect x="1" y="1" width={props.documentWidth-2} height={props.documentHeight-2} fill="none" stroke="#cfc5b8" strokeWidth="2" pointerEvents="none"/>
  {orderedShapes.filter(s=>s.visible!==false&&layers.find(l=>l.id===s.layerId)?.visible).map(renderShape)}{draft&&renderShape(draft)}{multiDraft&&renderShape(multiDraft)}{draft&&<DraftMeasurement shape={draft}/>}
  {anglePoints.length>0&&<g><circle cx={anglePoints[0].x} cy={anglePoints[0].y} r="5" fill="#d9533f"/>{anglePoints.length>1&&<line x1={anglePoints[0].x} y1={anglePoints[0].y} x2={anglePoints[1].x} y2={anglePoints[1].y} stroke="#d9533f" strokeWidth="2" strokeDasharray="6 4"/>}</g>}{anglePreview&&renderShape(anglePreview)}{tool==='polyline'&&polyPoints.length>=2&&<g role="button" aria-label="Finish polyline" tabIndex={0} onPointerDown={e=>{e.stopPropagation();finishPolyline()}} onKeyDown={e=>{if(e.key==='Enter')finishPolyline()}} style={{cursor:'pointer'}}><rect x="20" y="20" width="142" height="34" rx="5" fill="#172226"/><text x="91" y="42" textAnchor="middle" fill="#fffdf9" fontSize="13" fontWeight="600">Finish polyline</text></g>}
  {selected.map(s=><Selection key={s.id} shape={s}/>) }
  {shapes.length===0&&!draft&&<g pointerEvents="none"><path d={`M${props.documentWidth/2-65} ${props.documentHeight/2-25}h130M${props.documentWidth/2} ${props.documentHeight/2-60}v70`} stroke="#d8cfc3" strokeWidth="3" strokeLinecap="round"/><text x={props.documentWidth/2} y={props.documentHeight/2+40} textAnchor="middle" fill="#766e65" fontSize="18" fontWeight="600">Start with a line, shape, or curve</text></g>}
 </svg>
}
function Selection({shape}:{shape:Shape}){const b=bounds(shape.points),pad=8;return <g className="selection" pointerEvents="all"><rect x={b.x1-pad} y={b.y1-pad} width={Math.max(10,b.x2-b.x1+pad*2)} height={Math.max(10,b.y2-b.y1+pad*2)} fill="none" stroke="#d9533f" strokeWidth="1.5" strokeDasharray="5 4" pointerEvents="none"/>{shape.points.map((p,index)=>(shape.kind!=='path'||shape.points.length<=40)&&<circle key={index} cx={p.x} cy={p.y} r="6" fill="#fffdf9" stroke="#d9533f" strokeWidth="2.5" data-handle={index} data-shape-id={shape.id} className="edit-handle"/>)}</g>}
function AngleShape({shape}:{shape:Shape}){const[v,a,b]=shape.points,angle=interiorAngle(v,a,b),start=angleDeg(v,a)*Math.PI/180,end=angleDeg(v,b)*Math.PI/180,r=Math.min(45,dist(v,a)/2,dist(v,b)/2),p1={x:v.x+r*Math.cos(start),y:v.y-r*Math.sin(start)},p2={x:v.x+r*Math.cos(end),y:v.y-r*Math.sin(end)},sweep=((angleDeg(v,b)-angleDeg(v,a)+360)%360)<=180?0:1;return <g fill="none" stroke={shape.color} strokeWidth="1.8"><path d={`M${v.x},${v.y}L${a.x},${a.y}M${v.x},${v.y}L${b.x},${b.y}`} strokeDasharray="7 4"/><path d={`M${p1.x},${p1.y}A${r},${r} 0 0 ${sweep} ${p2.x},${p2.y}`}/><circle cx={v.x} cy={v.y} r="3" fill={shape.color}/><text x={v.x+14} y={v.y-14} fill={shape.color} stroke="none" fontSize="15" fontWeight="700">{angle.toFixed(1)}°</text></g>}
function DraftMeasurement({shape}:{shape:Shape}){if(shape.points.length<2||shape.kind==='path'||shape.kind==='angle')return null;const[a,b]=shape.points,label=shape.kind==='circle'?`r ${(dist(a,b)/4).toFixed(1)} mm`:shape.kind==='line'?`${(dist(a,b)/4).toFixed(1)} mm · ${angleDeg(a,b).toFixed(0)}°`:`${(Math.abs(b.x-a.x)/4).toFixed(1)} × ${(Math.abs(b.y-a.y)/4).toFixed(1)} mm`;return <g pointerEvents="none"><rect x={b.x+10} y={b.y-29} width={label.length*8+16} height="25" rx="5" fill="#172226" opacity=".92"/><text x={b.x+18} y={b.y-12} fill="#fffdf9" fontSize="13" fontWeight="600">{label}</text></g>}
