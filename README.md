> **GitHub Pages**：本仓库根目录的 `index.html` 即整站入口，已启用 GitHub Pages。
> - 仓库地址：https://github.com/gantech2/ganlab-courseware
> - 在线访问：https://gantech2.github.io/ganlab-courseware/

## 3D 探究工作台（`lab/`，原创改造 · 首批试点）

原「课本3D实验」板块已整体替换为原创的 **3D 探究工作台**，旧 `3d/` 目录与旧目录数据已移出仓库。

- 入口路由：`#/lab`（大厅）；直达课程：`#/lab/e/GL-PHY-05`
- 侧栏入口已更新为「3D 探究工作台 · 四幕探究 · 立体实验」
- 首批开放课程：`GL-PHY-05` 平抛运动实验室（物理 · 测量探究，四幕：先猜一步 / 调平出口 / 描迹取证 / 拼出规律）
- 目录与元数据：`lab/catalog.json`、`lab/lessons/GL-PHY-05/manifest.js`
- 物理模型 / 3D 场景 / 播放器：`lab/lessons/GL-PHY-05/model.js`、`scene.js`、`lab/app.js`
- 原创性扫描：`node tools/originality-scan.mjs`（当前 0 高风险项）
- 素材与内容台账：`docs/asset-register.csv`、`docs/content-ledger.csv`、`docs/THIRD_PARTY_NOTICES.md`

本地预览（需通过 HTTP 服务，不要直接双击 HTML）：

```powershell
cd D:\ganlab-courseware
python -m http.server 8000
# 浏览器打开 http://127.0.0.1:8000/#/lab
```

其余 53 门课程尚未用旧内容顶替，正在按 `lab/lessons/GL-PHY-05` 的 `manifest + model + scene + lesson` 接口逐门重写。
# 甘的实验室 · 初中物理互动课件站 — 网站代码包

导出时间：2026-12-13
线上地址：https://4mhqr2wp865ft.doubao.link/app/app_17ks2dbgaha
整站 app_id：app_17ks2dbgaha

## 一、包里有什么

```
site/index.html            整站源码（单文件，HTML+CSS+JS 全内联）
lessons/<课件id>/index.html 107 节课件源码（每节一个独立单页，结构相同）
meta/*.json                课件清单与配置（app_id、meta_token、章节、页数）
scripts/*                  导出 / 生成 / 发布用的是 PowerShell 与 Python 脚本
```

107 节 = 八年级上册 28 节 + 八年级下册 30 节 + 九年级全一册 49 节（含各章单元复习）。

**没有包含图片**：每节课件的页面图在各自原始目录的 `assets/` 下（`001.jpg … NNN.jpg` + `cover.jpg`），体积很大（八下一批约 370MB），本包只放代码。需要整包离线版再单独导出。

## 二、整站结构（site/index.html）

单文件、原生 JS、hash 路由，没有框架和构建工具。

- `GAN_LESSON_META`：每节课的 `{ch, sec, s, t}`，`s` 是页数（卡片上显示"N 页"）
- `GAN_LESSON_URL`：每节课对应的线上地址，课件页用 iframe 加载它
- `SECTION_IMGS`：章节卡片配图（现在是 media.doubao.com 托管地址）
- 章主题色：八上 ch1–6、八下 ch7–12、九全 ch13–22，每章一组 `accent / deep`
- 路由：`#/`（首页）、`#/grade/<年级>`、`#/chapter/<年级>/<章>`、`#/lesson/<课件id>`
- 已有交互约定：侧栏切换不跳顶、右侧 `#app` 吸附跟随、进入课件页加 `body.course-mode`（隐藏大标题、iframe 一屏直显 `calc(100vh - 164px)`）、卡片不显示"有课件"标签

## 三、单节课件结构（lessons/xxx/index.html）

- 1600×900 固定舞台 `#stage`，按窗口等比缩放
- 第 1 页是自制封面（`assets/cover.jpg` 做背景 + 左下衬线标题），第 2 页起是 PPT 页面图
- 每页一个 `<div class="sl" data-title="n"><img src="assets/00n.jpg"></div>`
- 交互：键盘 ←→/空格、点击左右 1/5 区域翻页、底部进度条与 `n / N` 页码
- 已统一删掉 PPT 前导页：八下 28 节的"致老师同学（说明/视频资源/免责声明）"、九全 49 节的"学习目录"，页数已顺减 1

## 四、本地预览

```
cd site
python -m http.server 8000
```

打开 `http://localhost:8000`。注意：首页能看，但点进课件时 iframe 会去请求线上地址，需要联网；要完全离线，把 `GAN_LESSON_URL` 里的 107 条链接改成 `../lessons/<id>/index.html` 这样的相对路径，并把各课 `assets/` 目录一起放进来。

## 五、改完怎么发布（豆包 doubao-html）

```
Set-Location -LiteralPath "<产物目录>"
lark-cli apps +deploy --file-path ./index.html --app-id <该课或整站的 app_id>
lark-cli apps +release-get --app-id <app_id> --release-id <返回的 release_id>
```

- 整站：`app_17ks2dbgaha`
- 单课 app_id 见 `meta/lessons.json`、`meta/lessons-g8b.json`、`meta/lessons-g9.json`（字段 `app_id` / `meta_token`）
- 判断成败看返回 JSON 的 `ok`，轮询到 `status=finished` 才算上线
- 新建应用默认仅创建者可见，需要公开时要单独设权限

## 六、脚本说明

| 脚本 | 用途 |
| --- | --- |
| `export-all.ps1` / `export-g8b.ps1` / `export-g9.ps1` | 用 PowerPoint COM 把 PPT 逐页导成 jpg |
| `build-g8b-html.ps1` / `build-g9-html.ps1` | 生成单节课件的翻页 HTML |
| `deploy-g8b.ps1` / `deploy-g9.ps1` / `deploy-chunk.ps1` | 批量首发 / 覆盖发布并轮询结果 |
| `set-public-g8b.ps1` / `set-public-g9.ps1` | 把课件应用设为公开可读 |
| `scan_intro.py` / `scan_intro_g8b.py` | 扫描 PPT，定位"致老师同学""学习目录"这类前言页 |
| `trim_pages.py` / `fix_pgno.py` | 从 HTML 中删页、顺次重编号、修正静态页码 |
| `update_site_pages.py` | 同步整站 `GAN_LESSON_META` 里的页数 |
| `verify-all.ps1` | 校验所有课件的最新发布版本是否已生效 |
