import type { Layer, Project, Shape } from '../types'

export type DocumentCommand =
  | { type: 'CreateObject'; object: Shape }
  | { type: 'DeleteObjects'; ids: string[] }
  | { type: 'UpdateObjects'; ids: string[]; patch: Partial<Shape> }
  | { type: 'ReplacePoints'; ids: string[]; points: Record<string, Shape['points']> }
  | { type: 'CreateLayer'; layer: Layer }
  | { type: 'UpdateLayer'; id: string; patch: Partial<Layer> }
  | { type: 'DeleteLayer'; id: string }
  | { type: 'ReorderLayer'; id: string; direction: number }
  | { type: 'SetDocument'; patch: Partial<Project> }

/** Framework-independent document transaction. Every mutation returns a new project. */
export function applyCommand(project: Project, command: DocumentCommand): Project {
  switch (command.type) {
    case 'CreateObject': return { ...project, shapes: [...project.shapes, command.object] }
    case 'DeleteObjects': { const ids=new Set(command.ids);return {...project,shapes:project.shapes.filter(s=>!ids.has(s.id))} }
    case 'UpdateObjects': { const ids=new Set(command.ids);return {...project,shapes:project.shapes.map(s=>ids.has(s.id)?{...s,...command.patch}:s)} }
    case 'ReplacePoints': { const ids=new Set(command.ids);return {...project,shapes:project.shapes.map(s=>ids.has(s.id)&&command.points[s.id]?{...s,points:command.points[s.id]}:s)} }
    case 'CreateLayer': return {...project,layers:[...project.layers,command.layer],activeLayer:command.layer.id}
    case 'UpdateLayer': return {...project,layers:project.layers.map(l=>l.id===command.id?{...l,...command.patch}:l)}
    case 'DeleteLayer': {
      if(project.layers.length===1)return project
      const layers=project.layers.filter(l=>l.id!==command.id)
      return {...project,layers,shapes:project.shapes.filter(s=>s.layerId!==command.id),activeLayer:project.activeLayer===command.id?layers[0].id:project.activeLayer}
    }
    case 'ReorderLayer': {
      const index=project.layers.findIndex(l=>l.id===command.id),target=index+command.direction
      if(index<0||target<0||target>=project.layers.length)return project
      const layers=[...project.layers];[layers[index],layers[target]]=[layers[target],layers[index]]
      return {...project,layers}
    }
    case 'SetDocument': return {...project,...command.patch}
  }
}

export type History = { past: Project[]; present: Project; future: Project[] }
export const createHistory = (present: Project): History => ({past:[],present,future:[]})
export function execute(history: History, command: DocumentCommand): History {
  const next=applyCommand(history.present,command)
  if(next===history.present)return history
  return {past:[...history.past.slice(-59),history.present],present:next,future:[]}
}
export function undo(history: History): History { return history.past.length?{past:history.past.slice(0,-1),present:history.past[history.past.length-1],future:[history.present,...history.future]}:history }
export function redo(history: History): History { return history.future.length?{past:[...history.past,history.present],present:history.future[0],future:history.future.slice(1)}:history }
