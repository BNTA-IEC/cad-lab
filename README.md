# <img src="app/public/bnta-tree.png" alt="BNTA" width="44"> CAD Lab · Design tools for schools / 校园设计工具

**BNTA IEC Vibe Coding Group · Project 01** <br>
北京市新英才学校交叉学科中心 · Vibe Coding 小组首个项目

CAD Lab is a free, open-source design tool built with BNTA students. The current edition focuses on 2D drawing. We plan to add 3D design in a future version. Draw a line with a ruler, make a circle with a compass, or measure an angle in your browser. Export your design as paths with real dimensions in millimetres.

CAD Lab 是北京市新英才学校师生共同开发的免费开源设计工具。现阶段以二维绘图为主，未来计划加入三维设计功能。在浏览器中，用直尺画线、用圆规画圆、用量角器测量角度，再将图形导出为以毫米为单位的矢量路径。

[Open CAD Lab / 开始绘图](https://bnta-iec.github.io/cad-lab/) · [Download the IEC edition / 下载中心版](https://github.com/BNTA-IEC/cad-lab/releases/latest) · [Drawing guide / 绘图说明](app/README.md) · [Release notes / 版本记录](CHANGELOG.md) · [Contribute / 参与开发](CONTRIBUTING.md)

**New in v3 / 第三版新增功能** · Draw rectangles, ellipses, Bézier curves and polylines. Set the page size, change units and check the drawing before export. 新增矩形、椭圆、贝塞尔曲线和折线工具，支持设置页面尺寸、切换单位和导出前检查。

> **Before editing coordinates** · Select just one object. Editing X or Y with several objects selected can give them all the same shape and position. Use Undo immediately if this happens. [Other known issues](CHANGELOG.md)
>
> **修改坐标前请只选中一个对象。** 同时选中多个对象再修改 X 或 Y，可能会使它们的形状和位置变得完全相同。如果发生这种情况，请立即撤销。[其他已知问题](CHANGELOG.md)

## How students shaped CAD Lab / 从学生的手绘经验出发

As BNTA planned its fabrication space, our group wanted students to be able to make a first design without buying a CAD licence or learning a professional interface. At our first design meeting, students walked through how they draw on paper. Which tools help you draw accurately? What happens when you want to change a single line?

在筹建数字制造空间时，我们希望学生无需购买专业 CAD 软件或先学会复杂的界面，就能完成第一件设计。第一次讨论时，同学们从纸上画图的经验谈起。怎样才能画得准？如果只想改动一条线，怎么办？

Those questions shaped the prototype. Students can undo a stroke, edit a point or put artwork on a separate layer. **Primary**, **Middle** and **High** modes let the group explore which controls are useful at each age. The longer-term goal is to help other schools prepare designs for laser cutters and digital knife cutters.

这些问题影响了原型的设计。学生可以撤销一笔、移动一个点，或把装饰图案放在单独的图层上。小组通过小学、初中和高中三种模式，探索不同学段的学生需要哪些工具。我们也希望其他学校能用它来准备激光切割机和数字裁切机所需的图纸。

## Try the first design / 试试第一个设计

<a href="docs/first-keyring.svg"><img align="right" width="320" src="docs/first-keyring.svg" alt="CAD Lab keyring with a red outline and hole, and a blue mountain and sun / 钥匙扣的红色轮廓和圆孔，以及蓝色的山和太阳"></a>

CAD Lab opens with **My first keyring** on the first visit. Its red outline and hole sit on the **Cut paths** layer. The blue mountain and sun sit on **Engrave**. Hide the engraving. Which shapes would you expect to see in the exported file?

首次打开时，画布会显示 **My first keyring**。红色轮廓和圆孔在切割图层，蓝色的山和太阳在雕刻图层。隐藏雕刻图层后，你猜导出的文件里还会有哪些图形？

Select the hole and check its radius. The sample uses **3.5 mm**. Export an SVG or DXF, then compare the measurements with the coordinate CSV. [View the original v1 SVG](docs/first-keyring.svg).

选中圆孔，看看半径是否为 **3.5 毫米**。导出 SVG 或 DXF，再与 CSV 坐标表中的尺寸对照。[查看首版导出的 SVG](docs/first-keyring.svg)。

<br clear="right">

**Prototype status / 原型状态** · Check dimensions after rotating rectangles or ellipses. Inspect the edges of circles even when validation passes. Compatibility with specific cutters still needs testing. 旋转矩形或椭圆后请核对尺寸。即使检查通过，也要确认圆周没有超出页面。具体机型的兼容性仍需验证。

## Help test the next version / 一起测试下一版

Students describe a drawing task and who it is for. We turn those ideas into prompts for Kimi, try the prototype and use the places where people get stuck to guide the next revision. GitHub keeps a record of each version so other classrooms can try the same task and compare results.

同学们先描述谁要用这个工具、想画什么，再把想法写成提示词，交给 Kimi 生成原型。试用时遇到的困难，会成为下一轮修改的依据。GitHub 保存各个版本，方便其他班级尝试相同的任务并比较结果。

[Share feedback / 提交反馈](https://github.com/BNTA-IEC/cad-lab/issues/new) · Tell us what you tried, what you expected and what happened. Leave out names and personal details. 请说明操作步骤、预期结果和实际情况，勿填写姓名或个人信息。

## Run locally / 本地运行

Install Node.js 24 and npm. From the repository root or the unzipped IEC source, run the following commands and open the local address printed by Vite.

安装 Node.js 24 和 npm 后，在仓库根目录或中心版源码解压后的目录中运行以下命令，打开终端显示的本地网址。

```sh
cd app
npm ci
npm run dev
```

The app saves drawings in the current browser. Export a `.cadlab.json` file before moving to a different computer. Older `.linelab.json` files still open. Keep student drawings out of this repository.

作品保存在当前浏览器中。换电脑前请导出 `.cadlab.json` 文件。以前保存的 `.linelab.json` 文件仍可打开。请勿将学生作品提交到此仓库。

## Hosting a copy / 部署副本

Keep `app/public/bnta-tree.png` with the app. A production build includes the logo in `app/dist/` and caches it for repeat visits. The Pages workflow builds from `main`. For a fork, enable GitHub Actions and select GitHub Actions as the Pages source, then run **Publish CAD Lab**. You can also serve the contents of `app/dist/` on another static host.

请保留 `app/public/bnta-tree.png`。构建时校徽会复制到 `app/dist/` 并加入缓存。若使用派生仓库，请启用 GitHub Actions，将 Pages 发布源设为 GitHub Actions，再运行 **Publish CAD Lab**。也可将 `app/dist/` 中的内容部署到其他静态网站。

## Credit / 署名

CAD Lab contributors · BNTA Interdisciplinary Education Center, 北京市新英才学校 · Vibe Coding Group. Developed with Kimi. [MIT license / MIT 许可证](LICENSE).
