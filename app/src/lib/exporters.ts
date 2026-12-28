import { CANVAS, projectHeight, projectWidth, type Layer, type Project, type Shape } from '../types'
import { angleDeg, dist, shapePath, shapeSegments } from './geometry'
import { fromMm } from './units'

const esc = (value: string) => value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const n = (value: number) => Number(value.toFixed(3))
function save(content: string, type: string, filename: string) { const url=URL.createObjectURL(new Blob([content],{type}));const link=document.createElement('a');link.href=url;link.download=filename;link.click();setTimeout(()=>URL.revokeObjectURL(url),1000) }
function exportShapes(project: Project, includeCreative: boolean) {
  const visible=new Set(project.layers.filter(l=>l.visible).map(l=>l.id)),creative=new Set(project.layers.filter(l=>/creative|art|paint/i.test(l.name)).map(l=>l.id))
  return project.shapes.filter(s=>s.visible!==false&&visible.has(s.layerId)&&s.kind!=='angle'&&(includeCreative||!creative.has(s.layerId)))
}
function textureDefs(shape: Shape) {
  const id=`texture-${shape.id}`,common=`patternUnits="userSpaceOnUse" width="20" height="20"`
  if(shape.texture==='dots')return `<pattern id="${id}" ${common}><circle cx="5" cy="5" r="2.2" fill="${shape.color}" opacity="${shape.opacity}"/></pattern>`
  if(shape.texture==='waves')return `<pattern id="${id}" ${common}><path d="M0 10 Q5 2 10 10 T20 10" fill="none" stroke="${shape.color}" stroke-width="${shape.width}" opacity="${shape.opacity}"/></pattern>`
  return `<pattern id="${id}" ${common}><path d="M-5 5 L5 -5 M0 20 L20 0 M15 25 L25 15${shape.texture==='crosshatch'?' M0 0 L20 20 M-5 15 L5 25 M15 -5 L25 5':''}" fill="none" stroke="${shape.color}" stroke-width="${shape.width}" opacity="${shape.opacity}"/></pattern>`
}
export function serializeSVG(project:Project,includeCreative:boolean) {
  const shapes=exportShapes(project,includeCreative),defs=shapes.filter(s=>s.kind==='texture').map(textureDefs).join(''),unit=project.unit??'mm',widthMm=projectWidth(project),heightMm=projectHeight(project),w=widthMm*CANVAS.pxPerMm,h=heightMm*CANVAS.pxPerMm
  const body=shapes.map(shape=>{
    const p=shape.points,common=`stroke="${shape.color}" stroke-width="${shape.width}" opacity="${shape.opacity}" stroke-linecap="round" stroke-linejoin="round"`,layer=project.layers.find(l=>l.id===shape.layerId)?.name||'Drawing'
    if(shape.kind==='circle')return `<circle data-layer="${esc(layer)}" cx="${p[0].x}" cy="${p[0].y}" r="${dist(p[0],p[1])}" fill="${shape.fill||'none'}" ${common}/>`
    if(shape.kind==='ellipse')return `<ellipse data-layer="${esc(layer)}" cx="${p[0].x}" cy="${p[0].y}" rx="${Math.abs(p[1].x-p[0].x)}" ry="${Math.abs(p[1].y-p[0].y)}" fill="${shape.fill||'none'}" ${common}/>`
    if(shape.kind==='rect')return `<rect data-layer="${esc(layer)}" x="${Math.min(p[0].x,p[1].x)}" y="${Math.min(p[0].y,p[1].y)}" width="${Math.abs(p[1].x-p[0].x)}" height="${Math.abs(p[1].y-p[0].y)}" fill="${shape.fill||'none'}" ${common}/>`
    if(shape.kind==='texture')return `<rect data-layer="${esc(layer)}" x="${Math.min(p[0].x,p[1].x)}" y="${Math.min(p[0].y,p[1].y)}" width="${Math.abs(p[1].x-p[0].x)}" height="${Math.abs(p[1].y-p[0].y)}" fill="url(#texture-${shape.id})" stroke="none"/>`
    return `<path data-layer="${esc(layer)}" d="${shapePath(shape)}" fill="${shape.fill||'none'}" ${common}/>`
  }).join('\n')
  return `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" width="${n(fromMm(widthMm,unit))}${unit}" height="${n(fromMm(heightMm,unit))}${unit}" viewBox="0 0 ${w} ${h}" data-unit="${unit}">\n<title>${esc(project.name)}</title>\n<desc>Structured vector geometry. ${CANVAS.pxPerMm} world units equal 1 millimetre.</desc>\n<defs>${defs}</defs>\n${body}\n</svg>`
}
export function exportSVG(project:Project,includeCreative:boolean){save(serializeSVG(project,includeCreative),'image/svg+xml',`${project.name||'linelab'}.svg`)}
export function exportDXF(project:Project,includeCreative:boolean){
  const shapes=exportShapes(project,includeCreative),h=projectHeight(project)*4,out:(string|number)[]=[0,'SECTION',2,'HEADER',9,'$INSUNITS',70,4,0,'ENDSEC',0,'SECTION',2,'ENTITIES'],pair=(code:number,value:string|number)=>out.push(code,value)
  const line=(a:{x:number,y:number},b:{x:number,y:number},layer:string)=>{pair(0,'LINE');pair(8,layer);pair(10,n(a.x/4));pair(20,n((h-a.y)/4));pair(30,0);pair(11,n(b.x/4));pair(21,n((h-b.y)/4));pair(31,0)}
  shapes.forEach(shape=>{const layer=project.layers.find(l=>l.id===shape.layerId)?.name||'Drawing';if(shape.kind==='circle'){pair(0,'CIRCLE');pair(8,layer);pair(10,n(shape.points[0].x/4));pair(20,n((h-shape.points[0].y)/4));pair(30,0);pair(40,n(dist(shape.points[0],shape.points[1])/4))}else if(shape.kind==='texture'&&shape.texture==='dots'){const[a,b]=shape.points;for(let x=Math.min(a.x,b.x)+5;x<Math.max(a.x,b.x);x+=20)for(let y=Math.min(a.y,b.y)+5;y<Math.max(a.y,b.y);y+=20){pair(0,'CIRCLE');pair(8,layer);pair(10,n(x/4));pair(20,n((h-y)/4));pair(30,0);pair(40,.55)}}else shapeSegments(shape).forEach(s=>line(s.a,s.b,layer))})
  out.push(0,'ENDSEC',0,'EOF');save(out.join('\n'),'application/dxf',`${project.name||'linelab'}.dxf`)
}
export function exportCSV(project:Project,includeCreative:boolean){
  const h=projectHeight(project)*4,rows=['object_id,layer,type,x1_mm,y1_mm,x2_mm,y2_mm,dx_mm,dy_mm,length_mm,direction_deg,radius_mm']
  exportShapes(project,includeCreative).forEach(shape=>{const layer=project.layers.find(l=>l.id===shape.layerId)?.name||'Drawing';if(shape.kind==='circle'){const r=dist(shape.points[0],shape.points[1])/4;rows.push([shape.id,layer,'circle',n(shape.points[0].x/4),n((h-shape.points[0].y)/4),'','','','',n(2*Math.PI*r),'',n(r)].join(','))}else shapeSegments(shape).forEach(({a,b})=>{const dx=(b.x-a.x)/4,dy=-(b.y-a.y)/4;rows.push([shape.id,layer,shape.kind,n(a.x/4),n((h-a.y)/4),n(b.x/4),n((h-b.y)/4),n(dx),n(dy),n(dist(a,b)/4),n(angleDeg(a,b)),''].join(','))})})
  save(rows.join('\n'),'text/csv',`${project.name||'linelab'}-coordinates.csv`)
}
export function exportSCAD(project:Project){
  const h=projectHeight(project)*4,cutLayers=new Set(project.layers.filter(l=>/cut/i.test(l.name)).map(l=>l.id)),eligible=exportShapes(project,false).filter(s=>cutLayers.has(s.layerId)),paths=eligible.filter(s=>(s.kind==='path'||s.kind==='polyline')&&s.closed&&s.points.length>2),circles=eligible.filter(s=>s.kind==='circle')
  const inside=(point:{x:number,y:number},polygon:{x:number,y:number}[])=>{let hit=false;for(let i=0,j=polygon.length-1;i<polygon.length;j=i++){const a=polygon[i],b=polygon[j];if(((a.y>point.y)!==(b.y>point.y))&&point.x<(b.x-a.x)*(point.y-a.y)/(b.y-a.y)+a.x)hit=!hit}return hit}
  const cylinder=(shape:Shape)=>`translate([${n(shape.points[0].x/4)}, ${n((h-shape.points[0].y)/4)}, -0.5]) cylinder(h = thickness + 1, r = ${n(dist(shape.points[0],shape.points[1])/4)}, $fn = 96);`,usedHoles=new Set<string>()
  const pathBodies=paths.map(path=>{const holes=circles.filter(c=>inside(c.points[0],path.points));holes.forEach(h=>usedHoles.add(h.id));const points=path.points.map(p=>`[${n(p.x/4)}, ${n((h-p.y)/4)}]`).join(', '),solid=`linear_extrude(height = thickness) polygon(points = [${points}]);`;return holes.length?`difference() {\n  ${solid}\n  ${holes.map(cylinder).join('\n  ')}\n}`:solid})
  const standalone=circles.filter(c=>!usedHoles.has(c.id)).map(c=>`translate([${n(c.points[0].x/4)}, ${n((h-c.points[0].y)/4)}, 0]) cylinder(h = thickness, r = ${n(dist(c.points[0],c.points[1])/4)}, $fn = 96);`),body=[...pathBodies,...standalone].join('\n')
  save(`// ${project.name}\n// Closed Cut-layer paths and circles. Render in OpenSCAD, then export STL.\nthickness = 3; // millimetres\n${body||'// No closed Cut-layer shapes found. Close a path or draw a circle first.'}\n`,'text/plain',`${project.name||'linelab'}.scad`)
}
export function exportProject(project:Project){save(JSON.stringify(project,null,2),'application/json',`${project.name||'linelab'}.linelab.json`)}
export function layerSummary(layers:Layer[]){return layers.map(l=>l.name).join(', ')}
