# <img src="public/bnta-tree.png" alt="BNTA" width="40"> CAD Lab

[Open CAD Lab](https://bnta-iec.github.io/cad-lab/) to draw and measure 2D vector designs for digital fabrication. The editor runs in a desktop, tablet or mobile browser and saves drawings on the device. No account is required.

## Installation and development

```sh
npm install
npm run dev
```

The Vite development server listens on port 3000. Create a production build with:

```sh
npm run build
```

The static site is generated in `dist/` and can be hosted by a static web server.

## Student workflow

- Draw ruler lines, freehand curves, rectangles, circles, ellipses, four-point cubic Bézier curves, polylines, and angle measurements. Choose **Finish polyline** or press Enter to complete a polyline.
- Select one object, or Shift-select several. Move objects, edit handles and coordinates, rotate, scale, group, copy/paste, and undo/redo.
- Use grid, angle, and object snapping; pan and zoom with the canvas tools or mouse wheel.
- Configure document dimensions and display millimetres, centimetres, inches, or pixels.
- Manage ordered, named, hidden, and locked layers. Primary, Middle, and High modes adjust interface complexity.
- Validate geometry before exporting. Warnings identify possible duplicates and out-of-bounds objects; malformed geometry blocks export.
- Export SVG, DXF, coordinate CSV, and OpenSCAD, or save an editable `.cadlab.json` project. You can still open older `.linelab.json` files.

## Architecture

The UI sends document changes through a centralized project transaction path. Geometry and document logic do not import React.

```text
src/
  components/DrawingCanvas.tsx  SVG renderer and pointer interactions
  lib/geometry.ts              Points, paths, snapping, hit tests, transforms
  lib/commands.ts              Document transactions and undo/redo history
  lib/units.ts                 Physical-unit conversion
  lib/exporters.ts             SVG/DXF/CSV/OpenSCAD serializers
  lib/validation.ts            Pre-export geometry validation
  types.ts                     Framework-independent document data model
  App.tsx                      Toolbars, properties, layers, dialogs
```

World coordinates use four units per millimetre and remain independent of screen resolution. SVG rendering is replaceable without rewriting the geometry model. SVG export is independent of the current zoom and pan.

### Export formats

- **SVG:** structured paths, rectangles, circles, ellipses, fills, and vector textures. Physical width/height use the selected display unit; the viewBox preserves world geometry.
- **DXF:** LINE and CIRCLE entities in millimetres. Rectangles, ellipses, and Bézier curves are decomposed into line segments.
- **CSV:** per-segment X/Y, delta, length, and direction in millimetres.
- **OpenSCAD:** closed Cut-layer paths and circles extruded to 3 mm. Circles inside closed paths become holes. Open lines are not printable solids.
- **JSON:** complete editable document, layers, geometry, units, and settings.

Exports have not been certified for every fabrication machine. A teacher or trained technician must check scale, duplicate paths, materials, and machine settings.

## Automated tests

```sh
npm test
npm run test:watch
npm run test:integration
```

Vitest covers coordinate and unit conversions, snapping, translation, rotation, scaling, bounds, command transactions, undo/redo, layer consistency, SVG serialization, physical dimensions, hidden objects, and geometry validation. Browser integration checks cover drawing, selection, export dialogs, persistence, and responsive layouts.

## Persistence and offline use

Projects autosave to this browser's `localStorage`; they do not sync across devices. Clearing browser data deletes local work, so students should export project backups. The included PWA manifest and service worker support installation and offline use after the first load.

## Stack and licence

React, TypeScript, Vite, SVG, Lucide icons, Cal Sans, and Vitest. No drawing data leaves the browser. MIT licensed; see `LICENSE`.
