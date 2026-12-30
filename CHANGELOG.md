# CAD Lab release history / 版本记录

## [v3.0.2](https://github.com/BNTA-IEC/cad-lab/releases/tag/v3.0.2) · CAD Lab · 2026-12-30

[Open CAD Lab](https://bnta-iec.github.io/cad-lab/) and bookmark the new address. The name now appears in the editor, browser tab, help and install prompt. This edition supports 2D drawing. The group plans to add 3D design later.

请打开 [CAD Lab](https://bnta-iec.github.io/cad-lab/) 并收藏新网址。编辑器、浏览器标签页、帮助和安装提示均已更新名称。当前版本支持二维绘图，小组计划后续加入三维设计。

Open CAD Lab in the same browser profile to recover the previous autosave. The app keeps the earlier copy and saves new edits separately. New project files end in `.cadlab.json`. You can open older `.linelab.json` files directly.

使用原来的浏览器和用户配置打开 CAD Lab，可读取此前自动保存的作品。应用会保留原有副本，另存新的修改。新工程文件以 `.cadlab.json` 结尾，旧的 `.linelab.json` 文件仍可直接打开。

The production build, 11 unit tests and six browser tests passed, including reopening a saved drawing and exporting under the new name. The v3 drawing limitations below remain.

生产构建、11 项单元测试和 6 项浏览器测试均通过，其中包括恢复已保存的作品和使用新扩展名导出。下文列出的第三版绘图限制仍然存在。

## [v3.0.1](https://github.com/BNTA-IEC/cad-lab/releases/tag/v3.0.1) · BNTA IEC edition / 交叉学科中心版

The BNTA tree appears in the upper-left corner of the drawing workspace and in the browser tab. The image ships with the app and is cached with the interface. The same relative paths work on GitHub Pages and in copies hosted under a different name. The [original v3.0.0 Kimi export](https://github.com/BNTA-IEC/cad-lab/releases/tag/v3.0.0) remains available.

绘图工作区左上角和浏览器标签页均显示校徽。图片随应用一起发布并缓存，在 GitHub Pages 或更名后的副本中均使用相对路径。原始第三版 Kimi 导出文件仍可下载。

The production build, 11 unit tests and five Chrome checks passed locally. The browser checks include the logo at widths of 375, 768 and 1440 pixels, drawing and SVG export. The v3 drawing limitations below remain. ESLint reports the same nine errors and two warnings.

本地生产构建、11 项单元测试和 5 项 Chrome 浏览器测试通过。浏览器测试覆盖三种屏幕宽度下的校徽显示、绘图及 SVG 导出。下方列出的第三版绘图问题仍然存在，ESLint 仍报告 9 个错误和 2 个警告。

## [v3.0.0](https://github.com/BNTA-IEC/cad-lab/releases/tag/v3.0.0) · 2026-12-28

[Compare with v1](https://github.com/BNTA-IEC/cad-lab/compare/v1.0.0...v3.0.0) · [Original import / 原始提交](https://github.com/BNTA-IEC/cad-lab/commit/04b340e9e96b683138266b587daca4f2d2bac34a)

The group’s third Kimi export adds rectangles, ellipses, cubic Bézier curves and polylines. You can Shift-select objects, copy and paste, snap to points, pan the canvas and change page dimensions. Choose millimetres, centimetres, inches or pixels for display. New export checks flag some duplicate paths, invalid shapes and objects outside the page.

第三版新增矩形、椭圆、三次贝塞尔曲线和折线工具。按住 Shift 可多选对象，还可复制粘贴、吸附到已有点、平移画布和修改页面尺寸。显示单位可选毫米、厘米、英寸或像素。导出前可检查部分重复路径、无效图形和超出页面的对象。

### Known issues / 已知问题

- **Select one object before editing X or Y.** In the sample keyring, selecting the hole and sun together and editing X made both circles identical. Undo restored the original circles.
  **修改 X 或 Y 前请只选中一个对象。** 在钥匙扣示例中，同时选中圆孔和太阳再修改 X，两个圆会完全重合。撤销可恢复原状。
- **Check dimensions after rotation.** Rotating a rectangle or ellipse by 15° changed its dimensions while its axes stayed aligned with the page.
  **旋转后请核对尺寸。** 测试中，矩形或椭圆旋转 15° 后尺寸发生变化，方向仍与页面对齐。
- **Check circle edges manually.** Validation missed a circle crossing the page boundary. An incomplete circle with only one defining point caused a validation error that interrupted the check.
  **请手动检查圆周。** 测试中，检查工具漏报了一个越界的圆。只有一个定义点的圆会导致检查中断。

### Verification / 验证结果

| Check / 检查 | Result / 结果 |
| --- | --- |
| Original ZIP / 源文件 | `2d CAD v3.zip` · 92 of 92 files matched / 全部一致 |
| Production build / 生产构建 | Passed / 通过 · Node 24.19.0, npm 11.17.0 |
| Vitest | 11 of 11 passed / 11 项全部通过 |
| Playwright | 2 of 2 passed in Chrome against the production build, covering drawing, SVG download and a 375 × 812 viewport / Chrome 生产构建测试共 2 项，均通过 |
| ESLint / 代码检查 | 9 errors, 2 warnings / 9 个错误，2 个警告 |

The GitHub tag follows the export filename. The original package metadata still reads `1.0.0`. The v2 ZIP was identical to v1. The browser tests used a simulated mobile viewport. Physical devices and cutting equipment were not tested.

GitHub 标签沿用导出文件的版本号。原始软件包版本号仍为 `1.0.0`。v2 压缩包与 v1 相同。移动端测试使用模拟视口，尚未在移动设备或切割设备上验证。

**Original ZIP SHA-256**

`8c165b47dbdcc1ccc2bf4c805192f28b335611d2c5be29e2e9d1a79f8effb05e`

## [v1.0.0](https://github.com/BNTA-IEC/cad-lab/releases/tag/v1.0.0) · 2026-12-28

First Kimi export for the BNTA IEC Vibe Coding Group. The [source import](https://github.com/BNTA-IEC/cad-lab/commit/356eb9f5fab193e487dc1f4ee70cc6bddf60544b) preserves all 83 files under `app/`.

小组首个 Kimi 导出版本。原始提交完整保留了 `app/` 下的 83 个文件。

- Drawing tools include lines, curves, circles, angle measurements and layers. The app includes three grade modes, editable project files and SVG, DXF, CSV and OpenSCAD export.
- 支持直线、曲线、圆、角度测量和图层。提供三个学段模式，可保存可编辑的工程文件，并导出 SVG、DXF、CSV 和 OpenSCAD。

| Check / 检查 | Result / 结果 |
| --- | --- |
| Source / 源文件 | `2d CAD v1.zip` · 83 of 83 files matched / 全部一致 |
| Build / 构建 | Passed / 通过 · Node 24.19.0, npm 11.17.0, TypeScript + Vite |
| ESLint / 代码检查 | 10 errors, 1 warning / 10 个错误，1 个警告 |

The lint findings cover a keyboard shortcut expression, a React effect dependency, an unused drawing parameter, mixed component exports and a random value during sidebar rendering. These findings are retained for the next Kimi revision.

代码检查发现快捷键表达式、React 依赖项、未使用的绘图参数、组件混合导出和侧边栏渲染时使用随机数等问题，供下次 Kimi 修改时参考。

The copy named `2d CAD v2.zip` checked on 2026-12-28 was byte-for-byte identical to v1. No v2 tag was issued.

2026 年 12 月 28 日核对的 `2d CAD v2.zip` 与 v1 完全相同，未创建 v2 标签。

**Original ZIP SHA-256**

`c2d085ff21eb23ff1e49c4b7a1659e6125c2c5ef770e43a43bc42edc6c9e2019`
