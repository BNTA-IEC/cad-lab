# LineLab

A free, open-source, browser-based 2D vector drawing studio for K12 digital fabrication. It supports desktop and touch devices without accounts, tracking, ads, or a backend.

## Run locally

```sh
npm install
npm run dev
```

Create a production build with `npm run build`. The static site is generated in `dist/` and can be hosted by any static web server.

## Student workflow

- Draw ruler-snapped lines, freehand vector curves, compass circles, and angle measurements.
- Select objects to move them, drag their handles, or edit coordinates numerically.
- Use undo/redo, object erasing, grid snapping, layers, fills, vector textures, and painting-media effects.
- Switch between Primary, Middle, and High complexity modes.
- Export SVG and DXF in millimetres, coordinate CSV with segment length/direction, and OpenSCAD for closed Cut-layer shapes.
- Save and reopen editable `.linelab.json` project files.

OpenSCAD treats Cut-layer circles inside closed Cut-layer paths as holes. Open 2D lines are not printable solids. A teacher or trained technician must check all fabrication materials and machine settings.

## Persistence and offline use

Projects autosave to this browser's `localStorage`; they do not sync across devices. Clearing browser data deletes local work, so students should export project backups. The included PWA manifest and service worker support installation and offline use after the first load.

## Stack

React, TypeScript, Vite, SVG, Lucide icons, and Cal Sans. No drawing data leaves the browser.

## Licence

MIT. See `LICENSE`.
