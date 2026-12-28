import { describe, expect, it } from 'vitest'
import { createHistory, execute, redo, undo } from './commands'
import type { Project, Shape } from '../types'

const shape:Shape={id:'a',kind:'line',points:[{x:0,y:0},{x:40,y:0}],color:'#000',width:1,hardness:100,opacity:1,brush:'pen',layerId:'cut'}
const project:Project={name:'Test',grade:'Middle',shapes:[],layers:[{id:'cut',name:'Cut',color:'#000',visible:true,locked:false}],activeLayer:'cut'}
describe('command history',()=>{
 it('creates, moves and deletes through consistent undo/redo',()=>{let h=createHistory(project);h=execute(h,{type:'CreateObject',object:shape});expect(h.present.shapes).toHaveLength(1);h=execute(h,{type:'ReplacePoints',ids:['a'],points:{a:[{x:10,y:10},{x:50,y:10}]}});h=undo(h);expect(h.present.shapes[0].points[0]).toEqual({x:0,y:0});h=redo(h);expect(h.present.shapes[0].points[0]).toEqual({x:10,y:10});h=execute(h,{type:'DeleteObjects',ids:['a']});expect(h.present.shapes).toHaveLength(0);h=undo(h);expect(h.present.shapes).toHaveLength(1)})
 it('keeps layer and object associations consistent',()=>{let h=createHistory({...project,shapes:[shape]});h=execute(h,{type:'CreateLayer',layer:{id:'engrave',name:'Engrave',color:'#000',visible:true,locked:false}});expect(h.present.activeLayer).toBe('engrave');h=execute(h,{type:'DeleteLayer',id:'cut'});expect(h.present.shapes).toHaveLength(0);h=undo(h);expect(h.present.shapes[0].layerId).toBe('cut')})
})
