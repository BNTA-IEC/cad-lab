import { describe, expect, it } from 'vitest'
import { bounds, pathData, rotatePoints, scalePoints, shapeSegments, snapPoint, translatePoints } from './geometry'
import { fromMm, toMm } from './units'

const points=[{x:0,y:0},{x:40,y:0},{x:40,y:40}]
describe('geometry engine',()=>{
 it('snaps coordinates and angles',()=>{expect(snapPoint({x:12,y:17},undefined,true,false)).toEqual({x:10,y:20});const p=snapPoint({x:39,y:2},{x:0,y:0},false,true);expect(p.y).toBeCloseTo(0)})
 it('translates, rotates and scales without mutating source',()=>{expect(translatePoints(points,5,-5)[0]).toEqual({x:5,y:-5});const rotated=rotatePoints([{x:10,y:0}],90,{x:0,y:0});expect(rotated[0].x).toBeCloseTo(0);expect(rotated[0].y).toBeCloseTo(10);expect(scalePoints(points,2)[2]).toEqual({x:60,y:60});expect(points[0]).toEqual({x:0,y:0})})
 it('computes bounds and open/closed paths',()=>{expect(bounds(points)).toEqual({x1:0,y1:0,x2:40,y2:40});expect(pathData(points,false,false)).toBe('M 0 0 L 40 0 L 40 40');expect(pathData(points,true,false).endsWith(' Z')).toBe(true)})
 it('serializes rectangle geometry into four segments',()=>{const segments=shapeSegments({id:'r',kind:'rect',points:[{x:0,y:0},{x:40,y:20}],color:'#000',width:1,hardness:100,opacity:1,brush:'pen',layerId:'cut'});expect(segments).toHaveLength(4)})
})
describe('physical units',()=>{it('round-trips mm, cm, inches and pixels',()=>{for(const unit of ['mm','cm','in','px'] as const)expect(toMm(fromMm(25.4,unit),unit)).toBeCloseTo(25.4);expect(fromMm(25.4,'in')).toBe(1)})})
