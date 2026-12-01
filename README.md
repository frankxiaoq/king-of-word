# King of Word · 四年级词王争霸赛 iPad 学习工具

面向小学四年级孩子备战“King of Word（4–6年级词王争霸赛）”的 **iPad PWA 英语学习应用**，完整导入 20 页图解词库，并采用模块化 `LearningPack` 架构，方便后续扩展为校内同步词书、拼写听写或绘本阅读平台。

## 核心功能

- **7 天词王冲刺计划**：按比赛优先级拆解每日目标（Day 1–4 攻克参赛词汇 P1–9；Day 5–6 攻克数词/星期月份/中外地标/68 个不规则动词过去式/28 个代词与语法表；Day 7 生词总攻 + P15–18 拓展加餐）。
- **图文点读 & 闪卡认读**：复用原书 47 幅场景插图，附带音标、自然拼读分音节、四年级短例句（可点读）及原书拼写口诀；支持 10 词微循环分组与“认识 / 模糊 / 还不熟”一键标记。
- **随身听磨耳朵**：按今日任务、单元或生词本自动连播，支持语速、重复次数、读词+例句与间隔调节。
- **跟读开口练**：词卡内一键听原音、麦克风跟读录音并立即回放对比（适配 iPad Safari `audio/mp4`）。
- **认读小测验**：听音选词、看英选义、看中选英混合 10 题闯关，错题自动收进生词本。
- **离线双口音 MP3 + 家长统计面板**：预生成美音（US）/ 英音（UK）双套神经语音 MP3，支持一键离线缓存到 iPad、JSON 进度备份恢复与错词清单导出。

## 本地开发与构建

```bash
npm install
npm run verify-pack   # 校验 20 页词库、插图与双口音 MP3 完整性
npm run dev           # 启动本地开发服务器
npm run build         # 类型检查并生成 dist/ 静态 PWA 产物
```

## 部署到 GitHub Pages / Cloudflare Pages

- **GitHub Pages**：推送到 GitHub `main` 分支，仓库内 `.github/workflows/deploy-pages.yml` 会自动构建 `dist/` 并部署（需在仓库 Settings → Pages 中将 Source 设为 **GitHub Actions**）。
- **Cloudflare Pages**：连接仓库后，Build command 填 `npm run build`，Build output directory 填 `dist`。

## iPad 添加到主屏幕（全屏离线使用）

1. 在 iPad **Safari** 浏览器中打开部署后的网址。
2. 点击右上角 **分享** 按钮 → 选择 **添加到主屏幕**。
3. 打开桌面上的“词王争霸赛”图标，进入 **家长面板 → iPad 离线音频与插图一键缓存**，在 Wi-Fi 下点一次缓存后即可离线秒发音。

## 后续扩展新词书包

在 `src/data/packs/` 下新建数据包并实现 `LearningPack` 接口（定义在 `src/types/pack.ts`），随后在 `src/data/packs/registry.ts` 中注册即可扩展新年级、新单元或新专题内容。
