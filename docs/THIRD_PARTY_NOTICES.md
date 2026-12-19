# 第三方组件与素材声明（THIRD-PARTY NOTICES）

本工作台（`lab/`）除下列第三方组件外，全部界面、图标、标志、3D 模型、实验文案与题库均为「甘的实验室」原创。

## 1. three.js（r158，UMD 构建）

- 文件：`lab/vendor/three.min.js`
- 版权：Copyright © 2010-2023 three.js authors
- 许可：MIT License
- 用途：3D 场景渲染（实验台、斜槽、小球、网格、频闪标记、轨迹线）
- 许可原文见 `lab/vendor/LICENSE-three.txt`
- 说明：UMD 构建在 r158 会在控制台输出一条上游弃用提示（建议改用 ES Modules），不影响功能；后续升级时再切换为 ESM 构建。

## 2. 字体

- 本仓库**不分发**任何字体文件。
- 界面字体栈优先调用访问者本机已安装的开放许可字体：
  - 得意黑 Smiley Sans（SIL OFL 1.1）
  - Noto Sans SC / Noto Sans CJK SC（SIL OFL 1.1）
  - JetBrains Mono（SIL OFL 1.1）
- 若本机未安装，回退到系统中文字体（Microsoft YaHei / PingFang SC 等）或系统默认无衬线、等宽字体。
- 不引用任何在线字体 CDN，不随包分发字体二进制。

## 3. 图标与矢量图

- 界面图标（`lab/assets/icons.js` 的 GX Icons）、标志 `brandMark`、大厅主视觉 `heroSvg`、实验徽章 `badgeSvg` 均为代码内自绘 SVG，版权归甘的实验室，未使用第三方图标库或位图。
- 未使用任何来自其他实验站点的图片、封面、图标、字体、标志或资源路径。

## 4. 教材与课程标准引用

- 课程元数据中出现的教材版本、册次、章节名称（如「人教版 2019」「必修第二册」「第五章 抛体运动」）仅用于标识知识范围与对应教材，相关专名不主张版权。
- 实验步骤、问题、选项、解析与界面文案均为重新撰写，不复制教材原文段落。

## 5. 维护规则

- 新增第三方依赖必须同步登记到 `docs/asset-register.csv`，并在本文件补充许可段落、把许可原文放入 `lab/vendor/` 或 `docs/licenses/`。
- 运行 `node tools/originality-scan.mjs` 检查是否残留参考站点品牌、旧目录名、旧类名或旧资源路径。