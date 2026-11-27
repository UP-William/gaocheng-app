# 稿程 · Gaocheng

面向设计师的项目进度工作台。把「草图 → 材料 → 建模 → 落地 → 反馈」五个阶段，连同过程图、交付文件、备忘记录在一个项目里；手机 App 与网页端共用同一套数据，通过一个同步码在局域网 / USB 下互通。

单代码库：React + Vite + TypeScript + Tailwind + Dexie（IndexedDB）+ Capacitor Android，配一个零依赖的 Express 同步服务。

## 线上网页版

- 地址：<https://up-william.github.io/gaocheng/>
- 仓库：<https://github.com/UP-William/gaocheng>
- 部署：`npm run build` 后把 `dist/` 内容推到 `main` 根目录，GitHub Pages（legacy，main / root）自动发布；`release-web/` 是整理好的发布副本（含 `.nojekyll` 与 `icon.png`）。
- 线上版是纯静态前端，可登录 / 游客使用本机数据；手机⇄电脑联动仍需在电脑上运行 `npm run server`，线上页面不会跨域访问你电脑的 8787。

## 现在能做什么

- **账户**：本地注册 / 登录（bcrypt 散列，数据不出设备），也可先以游客身份进入。
- **项目墙**：浅色作品集风（可切深色）、双列瀑布流（桌面四列），每张卡有封面、当前阶段、进度条、剩余天数，右上角菜单可编辑 / 归档 / 删除。
- **自定义封面**：项目详情右上角「换封面」，或在「项目设置」里上传本地图片；自动压缩并裁成封面比例，随同步到另一台设备，「恢复默认」回到渐变封面。
- **配色与纹理**：「我的 → 配色与纹理」内置 6 套莫奈四色板（稿红 / 睡莲 / 日出 / 罂粟 / 雾 / 草甸），也可用 4 个取色器自定义；底面纹理有纯色 / 滑丝 / 点缀三种，强度 0–100% 可调。只改本机外观，存 localStorage，不影响同步数据。
- **项目详情四个区块**
  1. 五段时间线：横向滑动，点亮阶段、记录完成日期与阶段备注；
  2. 过程图：按阶段归档，上传自动压缩（最长边 1600px），首图可作封面，支持全屏左右翻看；
  3. 文件：PNG / JPG / Word / PDF / PSD 等任意类型，按图片 / 文档 / 设计源文件分类，可打开或下载；
  4. 备忘录：700ms 防抖自动保存，显示字数与保存时间。
- **日历**：月视图标记截止日，按阶段颜色区分，点选日期看当天截止的项目。
- **文件库**：跨项目汇总所有文件，显示所属项目、大小、日期。
- **我的**：项目 / 图片 / 文件 / 占用统计，同步面板（同步码、服务器地址、检测、立即同步），JSON 导出 / 导入备份，浅色 / 深色切换，配色与纹理，游客升级为正式账号。

## 手机 ⇄ 电脑联动

同步服务按 **工作区码** 分区（默认 `GAOCHENG`），同一码即同一份数据。

- 合并策略：按 `updatedAt` 取新（LWW），删除用 tombstone，不会「删了又被旧设备传回来」。
- 图片以 dataURL 随 JSON 同步；文件二进制走单独的 `PUT/GET /api/file/:code/:id` 通道，避免把大文件塞进 JSON。
- 服务端数据落在 `server/data/<code>/state.json` 与 `server/data/<code>/files/`。

### 方式 A：USB（推荐，无需改防火墙）

```powershell
adb reverse tcp:8787 tcp:8787
```

App 内「我的 → 服务器地址」填 `http://127.0.0.1:8787`，两台设备同步码一致，点「立即同步」。

> `adb reverse` 在拔线、adb 重启后会失效，重新执行一次即可。

### 方式 B：同一 Wi-Fi

电脑运行 `npm run server`，手机与电脑连同一路由器，App 内服务器地址改成 `http://<电脑局域网IP>:8787`（启动日志会打印）。Windows 防火墙需放行 8787 入站。

## 本地运行

```powershell
npm install
npm run server     # 同步服务 + 生产静态站，http://127.0.0.1:8787
npm run dev        # 开发模式，http://127.0.0.1:5173（/api 代理到 8787）
```

构建网页：`npm run build`，产物在 `dist/`，由 `npm run server` 直接托管。

## Android APK

已构建的调试包：`android/app/build/outputs/apk/debug/app-debug.apk`（约 4.2 MB，applicationId `com.gaocheng.app`）。

```powershell
npm run build
npx cap sync android
npm run apk          # 调 scripts/build-apk.ps1，自动找 JDK / Android SDK
adb install -r android/app/build/outputs/apk/debug/app-debug.apk
adb reverse tcp:8787 tcp:8787
```

`scripts/build-apk.ps1` 会优先使用 `JAVA_HOME` / `ANDROID_HOME`，找不到时回退到 Android Studio 自带 JBR 与本机临时 SDK 路径；Gradle 用项目内 wrapper，若 wrapper 未下载则用本机 gradle 8.2。

### vivo / iQOO 安装提示

系统「超级守护」会拦截非应用商店来源的 APK，需要点「授权本次安装」，部分系统版本还会要求指纹或锁屏密码确认。这是一次性动作；调试包没有签名分发渠道，属正常现象。

## 目录

```
src/
  lib/         types / db(Dexie) / auth / sync / image / demo / utils
  components/  Layout / ProjectCard / Timeline / Sheet / Toast / Dialog / NewProject ...
  pages/       Login / Home / Project / Calendar / Files / Me
server/index.mjs   Express 同步服务（JSON 合并 + 文件二进制 + 静态站）
android/           Capacitor 原生工程（已改明文 HTTP、应用名、图标）
scripts/           截图与联动验证脚本、图标生成脚本
shots/             验收截图
```

## 验证记录

- 网页端注册 / 游客登录、新建项目、上传过程图与文件、备忘录自动保存、导出备份均通过。
- 手机端（vivo V2364A / Android 16）安装并运行；首页、详情、日历、文件、我的五个页面正常。
- 联动：网页新建「网页端联动测试 · 11/23」→ 同步 → 手机同步后项目 4 → 5；网页上传「交付预览.png」→ 手机同步显示 1 个文件（262 KB）并成功下载 blob。
- GitHub Pages 线上实测（2026-11-24）：HTTP 200、标题「稿程 · 设计师项目进度」、游客进入后演示项目正常、favicon 200、控制台无报错；手机尺寸截图见 `shots/pages-live.png`、`shots/pages-live-home.png`。
- 浅色改版（2026-11-24）：桌面顶栏 + 首页 Firefly 风 Hero、手机悬浮胶囊导航；`scripts/ui-light.mjs` 验证换封面（SVG 渐变 → 上传 JPEG，`data:image/jpeg` 26.9KB）、设置页封面预览/恢复默认、控制台 0 报错。
- 截图见 `shots/`：新 UI 用 `01-login.png`、`02-home.png`、`ui-project.png`、`ui-cover.png`、`ui-settings.png`、`ui-desktop-home.png`、`ui-desktop-project.png`、`live-home-light.png`；配色纹理用 `look-default.png`、`look-lily-silk.png`、`look-meadow-dots.png`、`look-home-meadow.png`、`look-desktop-lily.png`；早期深色与联动证据见 `phone-*.png`、`desktop-project.png`。

## 已知限制

- iOS 没有原生包（Windows 开发环境无法出 iOS 构建）；iPhone 用网页版即可，界面自适应。
- 账号只存在本机，用于区分设备上的使用者；跨设备身份靠同步码，不是云端账号体系。
- 同步是手动触发，没有后台实时推送。
- 文件预览依赖系统能力：图片与 PDF 在浏览器 / WebView 内打开，PSD / AI 等源文件走下载。
