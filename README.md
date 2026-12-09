# GAME://TODO

游戏主线 / 支线风格的桌面任务管理工具。Electron + React + TypeScript + Vite，默认赛博朋克 2077 主题。

## 现在能做什么

| 需求（见 [目标.md](目标.md)） | 状态 |
|---|---|
| 游戏主线 / 支线任务分级 | ✅ 主线、支线分区块展示，可互相转换 |
| 优先级 | ✅ 同区块内拖拽排序（拖卡片左侧 ⠿ 手柄） |
| 任务绑定 + 组内拖拽 | ✅ 多选（Ctrl+B）→「绑定为任务组」，组内可拖拽排序，可改名 / 解绑 |
| 超链接、索引集成 | ✅ 每个任务可挂「网页 / 文件目录 / 联系人」链接，点击交给系统打开 |
| 主题风格可选 | ✅ 赛博朋克 2077 / 巫师三 / 战神 / 荒野大镖客 / 质量效应 |
| 字体大小可选 + 按分辨率自动缩放 | ✅ 默认按屏幕物理宽度相对 1920 自动缩放，可手动 85%–150% |
| 窗口位置记忆 | ✅ 大小、位置、最大化状态都会记住，拔掉副屏不会丢窗口 |
| 音效开关 | ✅ WebAudio 合成音（接取 / 完成 / 绑定），可关 |
| 数据本地持久化 | ✅ 自动保存 JSON，退出不丢 |
| 跨平台同步 / 任务迁移 | ⬜ 待定，JSON 可直接拷贝 |
| 窗口位置设置（细化） | ⬜ 待定，目前只记忆 |

## 运行

首次安装依赖（Electron 二进制走国内镜像会快很多）：

```powershell
$env:ELECTRON_MIRROR="https://npmmirror.com/mirrors/electron/"
npm install
```

开发模式（Vite 热更新 + Electron 窗口）：

```powershell
npm run dev
```

打包后运行（先编译主进程和渲染层，再用 Electron 加载静态文件）：

```powershell
npm start
```

其它脚本：

```powershell
npm run typecheck   # 渲染层类型检查
npm run build       # 只构建，不启动
```

## 快捷键

| 快捷键 | 作用 |
|---|---|
| `Enter` | 快速添加输入框里创建任务 |
| `Ctrl` + `,` | 打开 / 关闭设置 |
| `Ctrl` + `B` | 切换多选绑定模式 |
| `Esc` | 关闭设置、清空选中 |
| 双击标题 | 重命名任务 |
| 拖动 ⠿ | 排序；拖到别的区块 / 绑定组即移动过去 |

## 数据位置

任务数据与窗口状态都存在 Electron 的用户数据目录：

```
%APPDATA%\game-todo\quest-data.json
%APPDATA%\game-todo\window-state.json
```

设置面板底部会显示实际绝对路径。想换机器或备份，直接拷 `quest-data.json`。

## 目录结构

```
electron/            主进程
  main.ts            窗口创建、窗口状态记忆、IPC（读写 JSON、打开链接）
  preload.ts         contextBridge 暴露给渲染层的白名单 API
src/                 渲染层
  App.tsx            状态中枢、快捷键、布局
  types.ts           数据模型
  lib/host.ts        宿主适配层（Electron IPC / 浏览器 localStorage 二选一）
  lib/state.ts       默认值、数据归一化、拖拽移动算法、分辨率缩放
  lib/sound.ts       WebAudio 音效合成
  lib/actions.ts     组件共享的操作接口
  components/        TitleBar / Rail / QuickAdd / QuestBoard / QuestCard / GroupBlock / SettingsDrawer
  styles/            themes.css（5 套主题变量）+ app.css（布局与组件）
scripts/dev.mjs      开发脚本：起 Vite → 编译主进程 → 拉起 Electron
```

## 设计说明

- **主题只换 CSS 变量**：`src/styles/themes.css` 里每套主题一组变量，组件样式完全共用，加新主题只需再加一段变量。
- **宿主适配层**：`src/lib/host.ts` 把"存文件、开链接、控制窗口"收敛成 5 个方法。渲染层不直接依赖 Electron，所以 `vite` 单独跑在浏览器里也能预览界面（数据退化为 localStorage）。
- **持久化**：渲染层改状态后 350ms 防抖落盘；主进程用"写临时文件再 rename"的方式原子写入，避免断电写坏 JSON。
- **数据归一化**：`normalizeData()` 会在读取时兜底缺失字段，旧版本数据不会把界面打崩。

## 下一步可以做的

1. 子任务 / 检查清单（任务内 checklist）
2. 到期时间与提醒（配合托盘 + 系统通知）
3. 键盘驱动：`/` 聚焦搜索、`j/k` 上下移动
4. 全局快捷键呼出（`globalShortcut`）+ 托盘常驻
5. 打包分发：接入 electron-builder 出 `.msi`
6. 同步：接一个远端（WebDAV / Supabase / 自建），保留本地优先
