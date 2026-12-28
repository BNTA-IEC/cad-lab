# LineLab · 2D CAD

**BNTA IEC Vibe Coding Group · Project 01**

**北京市新英才学校交叉学科中心 · Vibe Coding 小组首个项目**

LineLab is a browser-based drawing tool for students. Draw a shape, check its dimensions, and export the design for digital fabrication. The group develops the app in Kimi and keeps each reviewed version here.

LineLab 是一款面向学生的网页绘图工具。学生可以绘制图形、检查尺寸，并导出设计文件用于数字制造。小组使用 Kimi 开发，在这里保存每次核对过的版本。

[Releases / 版本下载](https://github.com/BNTA-IEC/linelab/releases) · [Change log / 更新记录](CHANGELOG.md) · [Drawing guide / 绘图说明](app/README.md)

## Run locally / 本地运行

With Node.js 24 and npm installed, run these commands from the repository root. Open the local address printed by Vite.

安装 Node.js 24 和 npm 后，在仓库根目录运行以下命令，打开终端显示的本地网址。

```sh
cd app
npm ci
npm run dev
```

The app saves drawings in the current browser. Export a `.linelab.json` file before moving to a different computer. Keep student drawings out of this repository.

作品保存在当前浏览器中。换电脑前请导出 `.linelab.json` 文件。请勿将学生作品提交到此仓库。

## Submit a new version / 提交新版本

1. **Export from Kimi.** Save a new ZIP alongside earlier exports. Include a short note about what changed and one task to try.
   从 Kimi 导出新的 ZIP，保留旧文件。简要说明改了什么以及如何验证。
2. **Compare.** Run the command below from a Git clone. It checks every file in `app/` against the chosen tag. A new filename alone does not create a release.
   在克隆的仓库中运行以下命令，逐个对比 `app/` 中的文件。仅改文件名不生成新版本。
3. **Review and release.** On a branch, replace the previous `app/` with the reviewed export. Check for student data, secrets and unintended removals. Run `npm ci`, `npm run build` and `npm run lint` in `app/`. Record the changes and test results in the change log. Review the pull request, merge to `main`, then tag the exact commit and publish release notes.
   在新分支中用核对过的导出内容替换 `app/`，排查学生信息、密钥和误删文件。安装依赖，检查构建和代码，记录变更与测试结果。审核后合并到 `main`，为该提交打标签并发布版本说明。

```sh
python tools/compare_export.py "path/to/2d CAD v2.zip" v1.0.0
```

The comparison uses Python 3 and Git. Omit the tag to compare with the current commit. Exit codes are `0` for identical, `1` for changes and `2` for a comparison error. The command only reads the ZIP and Git history.

比较工具需要 Python 3 和 Git。省略标签时与当前提交比较。返回码 `0` 表示一致，`1` 表示有变更，`2` 表示比较失败。该命令仅读取 ZIP 和 Git 历史。

To recover a previous version without disturbing your work, use `git worktree add --detach ../linelab-v1 v1.0.0` in a clone. Each release also has a downloadable source archive.

如需恢复旧版本，可在克隆的仓库中运行上述命令，将旧版本放入单独的文件夹。也可以在版本页面下载源码。

## Credit / 署名

LineLab contributors · BNTA Interdisciplinary Education Center, 北京市新英才学校 · Vibe Coding Group. Developed with Kimi. [MIT license / MIT 许可证](app/LICENSE).
