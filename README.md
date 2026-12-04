# 猛犸 MMP

统一管理 `ground`（中台）与 `mammoth-agent`（智能体）。两个项目保留各自的 package.json、pnpm workspace 和锁文件；根目录仅提供快捷命令，不合并依赖。

需要 Node.js >=24.9 和 pnpm。子项目分别声明 pnpm 10.32.1 与 11.28.5，安装时需要可访问对应包管理器和依赖下载源。

在 mmp 根目录执行：

| 命令 | 用途 |
| --- | --- |
| `npm install` | 通过 postinstall 依次安装两个项目的依赖 |
| `npm run install:all` | 再次安装两个项目依赖 |
| `npm run install:ground` / `npm run install:agent` | 只安装一个项目 |
| `npm run dev` / `npm run dev:ground` | 启动中台开发服务 |
| `npm run dev:agent` | 启动智能体网页开发服务 |
| `npm run dev:desktop` | 启动智能体桌面开发服务 |
| `npm run build` | 依次构建中台和智能体，失败即停止 |
| `npm run build:ground` / `npm run build:agent` | 只构建一个项目 |
| `npm run start:agent` / `npm run start:desktop` | 启动已构建的智能体网页或桌面服务 |

也可使用 `pnpm run <命令>`。根目录 `pnpm install` 同样通过 postinstall 安装两个子项目；不要设置 ignore-scripts，否则不会自动安装子项目。

首次运行中台需要配置环境变量、启动数据库，详见 ground/README.md；安装依赖不会自动建库或写入初始数据。同时开发时，在两个终端分别运行 `dev:ground` 和 `dev:agent`（或 `dev:desktop`）。根目录 `dev:agent` 和 `dev:desktop` 可在两个终端按任意顺序启动：首次准备完整的网页与桌面构建，重叠启动时会等待共享构建完成；网页监听运行时，桌面直接复用产物。重复执行 `dev:agent` 会提示已运行。停止网页开发服务请在原终端按 Ctrl+C；正常退出会释放启动记录，进程异常结束后的旧 PID 记录会自动恢复。

本地智能体用户端打开 `http://127.0.0.1:3080/`，未登录时会进入 5201 的统一登录页，登录后返回 3080。`http://127.0.0.1:5201/` 默认进入控制台，平台管理员会进入总后台。登录页仅在本机开发环境额外信任固定的 `http://127.0.0.1:3080` 返回源；生产环境仍使用配置的终端源。

启动记录保存在忽略入库的 `.mmp-dev/`。3080 被其他服务占用时，网页命令会在构建前提示占用；先停止已确认的旧服务再重试。请通过根目录的两个命令启动以使用协调机制；直接运行子项目命令、`dev:desktop:watch` 或独立 `build` 不受该机制协调，不要在网页监听期间再运行完整构建。桌面 Host 或主进程源码更新后，先停止网页监听，再重新运行 `dev:desktop` 以更新完整产物。

发布应从固定 Git 提交的独立目录构建。release 与 release-private 是本机发布资料，不上传仓库。

## 开发与恢复版本

后续采用 GitHub Flow：从 `main` 创建功能或修复分支，小步提交并推送，创建 PR，通过测试和审查后合并。具体规则见 [AGENTS.md](AGENTS.md)。目标仓库为 [young354/mmp](https://github.com/young354/mmp)。

正式版本采用 `主版本.次版本.修复版本`：不兼容变更升主版本，兼容的新功能升次版本，兼容的问题修复升修复版本。例如 `3.6.0 → 3.6.1`（修复）、`3.6.1 → 3.7.0`（新增功能）、`3.7.0 → 4.0.0`（不兼容变更）。发版时才按累计变更升级，日常提交不必升级；完整编号、预发布及维护分支规则见 [版本编号规范](AGENTS.md#版本编号规范)。

当前已保存检查点：[`checkpoint-2026-12-04`](https://github.com/young354/mmp/tree/checkpoint-2026-12-04)，对应 `9b83bc0e`，包含 Windows 启动测试修复（27 项相关测试通过）。这是开发恢复点，未声明全项目发布验收通过。

需要恢复时，可以说：“先保存当前开发进度，再从 checkpoint-2026-12-04 创建恢复分支。”后续正常提交不会改变该标签；数据库、环境配置和上传数据需要单独备份。
