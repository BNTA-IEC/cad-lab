import { projectHeight, projectWidth, type Project, type Shape } from '../types'
import { bounds, shapePath } from './geometry'

export type GeometryIssue = { severity: 'error'|'warning'; objectId?: string; message: string }
const signature=(shape:Shape)=>`${shape.kind}:${shape.points.map(p=>`${p.x.toFixed(3)},${p.y.toFixed(3)}`).join(';')}`

export function validateProject(project:Project):GeometryIssue[] {
  const issues:GeometryIssue[]=[],seen=new Map<string,string>(),w=projectWidth(project)*4,h=projectHeight(project)*4
  const visible=new Set(project.layers.filter(l=>l.visible).map(l=>l.id))
  for(const shape of project.shapes){
    if(shape.kind==='angle'||shape.visible===false||!visible.has(shape.layerId))continue
    if(shape.points.length<2)issues.push({severity:'error',objectId:shape.id,message:`${shape.kind} has fewer than two points.`})
    if(shape.points.some(p=>!Number.isFinite(p.x)||!Number.isFinite(p.y)))issues.push({severity:'error',objectId:shape.id,message:`${shape.kind} contains non-numeric coordinates.`})
    if(shape.kind==='bezier'&&shape.points.length!==4)issues.push({severity:'error',objectId:shape.id,message:'A cubic Bézier needs exactly four control points.'})
    if(shape.kind==='circle'&&Math.hypot(shape.points[1].x-shape.points[0].x,shape.points[1].y-shape.points[0].y)<0.01)issues.push({severity:'error',objectId:shape.id,message:'A circle has zero radius.'})
    if(shape.kind==='rect'&&(shape.points[0].x===shape.points[1].x||shape.points[0].y===shape.points[1].y))issues.push({severity:'error',objectId:shape.id,message:'A rectangle has zero area.'})
    const b=bounds(shape.points)
    if(b.x1<0||b.y1<0||b.x2>w||b.y2>h)issues.push({severity:'warning',objectId:shape.id,message:`${shape.kind} extends beyond the document boundary.`})
    const key=signature(shape)
    if(seen.has(key))issues.push({severity:'warning',objectId:shape.id,message:`Possible duplicate of ${seen.get(key)}.`})
    else seen.set(key,shape.id)
    if(!shapePath(shape))issues.push({severity:'error',objectId:shape.id,message:`${shape.kind} cannot be serialized.`})
  }
  return issues
}
