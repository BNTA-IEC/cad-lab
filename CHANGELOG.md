# LineLab release history / 版本记录

## [v1.0.0](https://github.com/BNTA-IEC/linelab/releases/tag/v1.0.0) · 2026-12-28

First Kimi export for the BNTA IEC Vibe Coding Group. The [source import](https://github.com/BNTA-IEC/linelab/commit/356eb9f5fab193e487dc1f4ee70cc6bddf60544b) preserves all 83 files under `app/`.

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
