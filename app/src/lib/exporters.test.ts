import { describe, expect, it } from 'vitest'
import { serializeSVG } from './exporters'
import { validateProject } from './validation'
import type { Project, Shape } from '../types'

const base:Project={name:'Export test',grade:'High',shapes:[],layers:[{id:'cut',name:'Cut',color:'#000',visible:true,locked:false}],activeLayer:'cut',widthMm:200,heightMm:125,unit:'mm'}
const shape:Shape={id:'r',kind:'rect',points:[{x:40,y:40},{x:440,y:240}],color:'#f00',width:4,hardness:100,opacity:1,brush:'pen',layerId:'cut'}
describe('SVG serialization and validation',()=>{
 it('preserves physical dimensions and geometric properties',()=>{const svg=serializeSVG({...base,shapes:[shape]},false);expect(svg).toContain('width="200mm"');expect(svg).toContain('height="125mm"');expect(svg).toContain('viewBox="0 0 800 500"');expect(svg).toContain('<rect');expect(svg).toContain('x="40"');expect(svg).toContain('width="400"');expect(svg).not.toContain('data:image')})
 it('uses selected physical unit and excludes hidden objects',()=>{const svg=serializeSVG({...base,unit:'cm',shapes:[shape,{...shape,id:'hidden',visible:false}]},false);expect(svg).toContain('width="20cm"');expect((svg.match(/<rect/g)||[])).toHaveLength(1)})
 it('reports zero-area and out-of-bounds geometry',()=>{const issues=validateProject({...base,shapes:[{...shape,points:[{x:0,y:0},{x:0,y:0}]},{...shape,id:'outside',points:[{x:0,y:0},{x:900,y:20}]}]});expect(issues.some(i=>i.severity==='error')).toBe(true);expect(issues.some(i=>i.severity==='warning')).toBe(true)})
 it('accepts valid open and closed paths',()=>{const issues=validateProject({...base,shapes:[{...shape,kind:'polyline',closed:true,points:[{x:0,y:0},{x:40,y:0},{x:40,y:40}]}]});expect(issues).toHaveLength(0)})
})
