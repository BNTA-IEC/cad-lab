# Submit a new version / 提交新版本

1. **Export from Kimi.** Save a new ZIP alongside earlier exports. Include a short note about what changed and one task to try.
   从 Kimi 导出新的 ZIP，保留旧文件。简要说明改了什么以及如何验证。
2. **Compare.** Run the command below from a Git clone. It checks every file in `app/` against the chosen tag. A new filename alone does not create a release.
   在克隆的仓库中运行以下命令，逐个对比 `app/` 中的文件。仅改文件名不生成新版本。
3. **Review and release.** On a branch, replace the previous `app/` with the reviewed export. Check for student data, secrets and unintended removals. Run `npm ci`, `npm run build` and `npm run lint` in `app/`. Record the changes and test results in the change log. Review the pull request, merge to `main`, then tag the exact commit and publish release notes.
   在新分支中用核对过的导出内容替换 `app/`，排查学生信息、密钥和误删文件。安装依赖，检查构建和代码，记录变更与测试结果。审核后合并到 `main`，为该提交打标签并发布版本说明。

```sh
python tools/compare_export.py "path/to/next-export.zip" v3.0.0
```

The comparison uses Python 3 and Git. Omit the tag to compare with the current commit. Exit codes are `0` for identical, `1` for changes and `2` for a comparison error. The command only reads the ZIP and Git history.

Compare a student export with its original export tag, such as `v3.0.0`. The IEC edition adds the school logo and browser checks. After importing a new export, retain those changes and verify that the logo loads in both the preview and the packaged site.

请用对应的原始导出标签（如 `v3.0.0`）比对学生导出文件。中心版另含校徽和浏览器测试。导入新版本后，请保留这些更改，并检查预览和发布版本中的校徽。

比较工具需要 Python 3 和 Git。省略标签时与当前提交比较。返回码 `0` 表示一致，`1` 表示有变更，`2` 表示比较失败。该命令仅读取 ZIP 和 Git 历史。

Starting with v3, run `npm test` and `npm run test:integration` inside `app/` as well. Set `CHROMIUM_PATH` to the installed Chrome or Chromium executable if it is outside `/usr/bin/chromium`. Leave port 3000 free for the local test server.

从 v3 开始，还应在 `app/` 中运行 `npm test` 和 `npm run test:integration`。如果 Chrome 或 Chromium 不在 `/usr/bin/chromium`，请将 `CHROMIUM_PATH` 设为浏览器可执行文件的路径。请为本地测试服务器预留 3000 端口。

To recover a previous version without disturbing your work, use `git worktree add --detach ../linelab-v1 v1.0.0` in a clone. Each release also has a downloadable source archive.

如需恢复旧版本，可在克隆的仓库中运行上述命令，将旧版本放入单独的文件夹。也可以在版本页面下载源码。
