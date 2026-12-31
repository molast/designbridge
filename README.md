# 🌉 DesignBridge

> 从蓝湖设计稿到 Codex UI 实现的本地桥梁。

DesignBridge 是一个独立的设计辅助工具，用来读取蓝湖设计稿，并查看其中的 **图层、样式、切图和评论**。抓取完成后，还可以把设计稿链接交给 Codex 还原 UI。它不属于任何一个业务项目，配置一次后可以辅助多个项目开发。

**一次配置，多项目复用。**

[快速开始](#quick-start) · [抓取方式](#capture-methods) · [切图导出](#slice-export) · [Codex 插件](#codex-plugin) · [UI 还原](#ui-restore)

---

<a id="quick-start"></a>

## 🚀 快速开始

1. 在 DesignBridge 项目根目录运行一键启动脚本：

   ```bash
   ./start.sh
   ```

2. 粘贴蓝湖设计稿链接，点击 **开始抓取**。
3. 在内置窗口中按提示登录蓝湖，回到 DesignBridge 查看抓取进度和设计稿。

> 💡 `start.sh` 会自动检查并准备项目依赖，不需要再手动执行其他启动命令。

<a id="capture-methods"></a>

### 🧭 内置浏览器抓取

DesignBridge 使用内置窗口完成蓝湖授权，由 Rust 端请求蓝湖接口、下载图片并保存文件。Cookie 不会写入抓取记录。

---

## 📦 打包正式版

在 DesignBridge 项目根目录运行：

```bash
./build.sh
```

脚本会自动构建前端、生成独立 MCP，并打包 Tauri 正式版。产物位于：

```text
src-tauri/target/release/bundle
```

> 默认跳过代码签名，适合本机安装和分发测试。

### GitHub Actions 发布 macOS Apple Silicon

推送 `v*` 格式的 Git tag 后，GitHub Actions 会自动使用 macOS Apple Silicon runner 构建并发布 arm64 DMG：

```bash
git tag v0.1.0
git push origin v0.1.0
```

工作流文件为 `.github/workflows/release-macos-arm64.yml`。项目目前没有 Apple Developer 账号，发布流程使用 macOS ad-hoc 签名，不需要配置额外的 GitHub Secrets。下载后首次打开时，macOS 仍可能要求手动允许应用运行。

如果 macOS 提示“DesignBridge.app 已损坏，无法打开”，请确认应用来自可信的 GitHub 发布页面，然后在终端执行：

```bash
xattr -dr com.apple.quarantine "$HOME"/Downloads/DesignBridge_*.dmg
xattr -dr com.apple.quarantine "/Applications/DesignBridge.app"
codesign --force --deep --sign - "/Applications/DesignBridge.app"
open "/Applications/DesignBridge.app"
```

如果应用不在“应用程序”文件夹中，请将命令中的路径替换为实际路径。执行后重新打开应用即可。

推荐使用发布脚本创建版本、写入更新内容并推送 tag：

```bash
./release.sh -m "修复切图导出问题"
./release.sh -v v0.1.1 -m "新增版本升级提示"
```

首次发布且远程和本地都没有 tag 时，脚本会使用项目当前版本创建初始 tag，例如项目版本为 `0.1.0` 就创建 `v0.1.0`。后续省略 `-v` 时，脚本优先读取 GitHub 远程最新 `vX.Y.Z` tag 并递增 patch 版本，例如 `v0.1.0` 自动生成 `v0.1.1`；远程不可用时回退到本地 tag。手动传入 `-v` 时，脚本会同步修改项目版本号。脚本会创建提交和 annotated tag，并推送到远程触发 GitHub Actions；使用 `--no-push` 可只在本地准备发布内容。

---

<a id="codex-plugin"></a>

## 🔌 安装 Codex 插件

如果要让 Codex 在业务项目中读取 DesignBridge 数据，启动 DesignBridge 客户端后，在顶部点击 **安装 Codex 插件** 即可。客户端会根据本机环境选择安装方式。

- 已安装 Codex CLI 时，使用原有的插件安装和 MCP 注册流程，需要 Node.js。
- 未检测到 Codex CLI 时，打包版直接安装 MCP 运行文件并更新 `~/.codex/config.toml` 中的 `[mcp_servers.designbridge]`。设置了 `CODEX_HOME` 时使用该目录。不需要手动复制配置，也不会自动启用 Codex 插件。

**MCP 已配置** 表示已检测到配置和启动文件。Codex 按需启动 MCP，按钮不显示进程运行状态。

这个步骤只需要在 DesignBridge 项目中完成一次，不要在业务项目中执行。安装完成后请完全退出并重新打开 Codex，然后新建一个任务，让插件和 MCP 配置刷新；仅刷新窗口或只新建会话可能不会刷新 MCP 列表。

如果客户端按钮因为系统环境问题无法执行，也可以在 DesignBridge 项目根目录使用备用脚本：

```bash
./install-plugin.sh
```

macOS 用户也可以直接双击 `install-plugin.command`，效果相同。

备用脚本使用相同的安装逻辑。从源码运行时需要 Rust 和 Cargo 构建 MCP。

插件安装后，DesignBridge 客户端和 Codex 插件会自动联动：客户端负责抓取蓝湖设计稿并复制 `designbridge://` 链接，插件负责让 Codex 读取链接对应的图层、样式、切图和评论。

完全退出并重新打开 Codex 后，可以进行以下确认：

- 通过 CLI 安装插件后，在插件列表中看到 `DesignBridge`。
- 在 **设置 → MCP 服务器** 中看到 `designbridge`。

如果以后更新了 DesignBridge 代码或插件规则，再次点击客户端的安装按钮并重启 Codex 即可。

插件与 MCP 运行文件会一起复制到当前用户的个人插件目录，MCP 配置也只指向这个稳定目录，不依赖开发时的项目路径。安装完成后，即使源码目录被移动或删除，Codex 仍然可以读取 DesignBridge 客户端保存的数据。换电脑或更新客户端版本时，在新客户端中再次点击 **安装 Codex 插件** 即可；业务项目不需要重新配置。

---

## 🖼️ 查看和操作设计稿

| 操作 | 使用方法 |
| --- | --- |
| **移动画板** | 在设计稿上按住鼠标并拖动。 |
| **缩放画板** | 点击顶部的加减按钮，或修改缩放百分比。支持 `4%` 到 `400%`。 |
| **查看图层** | 鼠标移到设计稿上，出现手形光标后点击。图层信息会显示在右侧。 |
| **选择重叠图层** | 在同一位置继续点击，即可逐层向下选择。 |
| **查看切图** | 虚线框表示该位置有切图，点击后可在右侧查看和导出。 |
| **查看评论** | 蓝色数字气泡表示蓝湖评论，点击气泡即可查看内容。 |
| **取消选择** | 点击设计稿外部，右侧信息栏会自动收起。 |

> 🖱️ 鼠标滚轮用于上下滚动画板；触控板双指缩放用于放大或缩小。

---

<a id="slice-export"></a>

## ✂️ 导出切图

1. 点击画板上带虚线框的切图。
2. 在右侧确认切图预览和名称。
3. 选择 `PNG`、`JPG` 或 `WEBP`。
4. 选择 `Android` 或 `iOS`。
5. 选择需要的图片尺寸。
6. 点击 **下载切图**。
7. 下载完成后，点击 **打开导出目录**。

> 🔍 切图预览可以点击放大。空白、完全透明和 `1 × 1 px` 的无效图片会被自动过滤。

---

## 🗂️ 管理抓取记录

- 点击左侧记录可以重新打开已经抓取的设计稿。
- 蓝湖设计稿更新后，打开对应记录并点击画板顶部的 **刷新**，即可重新抓取并替换本地数据；刷新失败或取消时仍会保留旧记录。
- 左侧记录栏可以收起、展开，也可以拖动边缘调整宽度。
- 同一个设计稿链接只保留一条记录。再次提交相同链接时，会直接定位到原记录。
- 抓取失败时，点击记录旁的 **重试**。
- 不再需要某条记录时，点击删除按钮并确认。

---

<a id="ui-restore"></a>

## 🤖 让 Codex 还原 UI

> 这项功能是可选的。普通的设计稿查看和切图导出不需要配置 MCP。

安装完成后，MCP 使用标准的按需启动方式：Codex 需要读取设计稿时，会自动启动 DesignBridge MCP；读取完成后自动结束。平时不需要打开终端运行 MCP，也不需要让 MCP 窗口一直保持开启。

后续业务项目只需要把 DesignBridge 生成的 MCP 链接和局部截图发给 Codex，不需要在业务项目中安装依赖、复制脚本或再次配置 MCP。

### 🔗 与业务项目配合

DesignBridge 和业务项目是两个独立的目录：

| 项目 | 职责 |
| --- | --- |
| **DesignBridge** | 抓取蓝湖设计稿、保存设计数据并提供 MCP。 |
| **业务项目** | Codex 实际修改代码、创建组件和保存切图的位置。 |

实际使用时按以下顺序操作：

1. 启动 DesignBridge，抓取并打开需要参考的蓝湖设计稿。
2. 在画板中选中要实现模块的最外层容器图层，点击 **MCP 链接** 复制链接。
3. 在 Codex 中打开你正在开发的业务项目目录。
4. 把 MCP 链接、目标区域截图和实现要求一起发给 Codex。
5. Codex 通过 DesignBridge MCP 读取该位置的图层、样式、切图和评论，然后直接在当前业务项目中实现 UI。

切图会通过 MCP 提供给 Codex，Codex 可以把需要的图片保存到业务项目的资源目录。切换到其他业务项目时，只需重复第 3 至第 5 步，不需要重新配置 MCP。

### 🧩 完整案例

例如，你正在开发一个 `picbind` 前端项目，只需要实现蓝湖设计稿中的“登录弹窗”模块，而不是还原整个页面：

1. 在 DesignBridge 中粘贴蓝湖链接并点击 **开始抓取**。
2. 抓取完成后，在画板上点击登录弹窗，选择覆盖整个弹窗的最外层容器图层。
3. 查看右侧的图层名称、位置和大小，确认红色边框刚好包住整个登录弹窗。如果选中了按钮、文字或背景等内部图层，在同一位置继续点击，直到选中正确的容器图层。
4. 点击顶部的 **MCP 链接**。此时复制的是当前登录弹窗模块的定位链接，例如：

   ```text
   designbridge://design/e0c390c6-a652-4644-bba1-d8f1e56674cf/9aa66533-aa6c-4c55-a8ac-b23222fac054?node-id=已选图层ID
   ```

   不需要手动修改链接，直接使用按钮复制的内容即可。
5. 截取登录弹窗所在的局部设计图。截图用于视觉核对，MCP 链接用于读取准确的图层数据。
6. 在 Codex 中打开 `picbind` 项目目录，发送下面的需求，并附上刚才的局部截图：

   ```text
   请在当前 picbind 项目中实现截图里的登录弹窗模块。

   DesignBridge MCP 链接：
   designbridge://design/e0c390c6-a652-4644-bba1-d8f1e56674cf/9aa66533-aa6c-4c55-a8ac-b23222fac054?node-id=已选图层ID

   请通过 MCP 读取这个模块及其子图层的 frame、间距、颜色、圆角、字体、效果、切图和蓝湖评论，并结合截图实现。
   请沿用当前项目已有的框架、组件和样式规范。需要的切图保存到当前项目的资源目录，不要实现截图中模块以外的页面内容。
   ```

7. Codex 会通过 DesignBridge MCP 读取登录弹窗容器及其子图层，只在当前 `picbind` 项目中创建或修改对应的组件、样式和图片文件。

这里的 `picbind` 只是目标业务项目示例；换成其他项目时，只需要在 Codex 中打开对应目录并发送新的设计稿链接。DesignBridge 不需要复制到目标项目中。

### ✅ 日常使用

1. 在 DesignBridge 中打开设计稿。
2. 实现某个模块时，选中该模块的最外层容器图层，再点击画板顶部的 **MCP 链接**。链接会包含当前模块的定位信息；未选中图层时复制整张设计稿链接。
3. 将 MCP 链接、需要实现的局部截图和具体要求一起发给 Codex。
4. Codex 会读取对应位置的图层、样式、切图和评论，并据此实现 UI。

也可以直接对 Codex 说 `使用 DesignBridge 实现这个模块`，再粘贴链接和截图；插件会自动选择对应的 DesignBridge 工作流。

**示例需求：**

```text
请根据这个设计稿实现截图中的 UI：
designbridge://design/{projectId}/{imageId}

需要考虑该区域的蓝湖评论，并使用设计稿中的切图。
```

> 💬 Codex 会同时读取蓝湖评论。例如评论中指定了夜间颜色，Codex 会把它作为 UI 实现要求处理。

---

## 🔐 数据说明

| 数据 | 说明 |
| --- | --- |
| **设计数据** | 设计稿、图层、切图和评论只保存在本机。 |
| **本地目录** | macOS 默认目录为 `~/Library/Application Support/com.designbridge.app/captures`。 |
| **登录信息** | 蓝湖登录信息只保存在系统 WebView 的站点数据中，不会写入抓取结果。 |
| **MCP 权限** | MCP 只读取本地抓取结果，不会修改蓝湖设计稿或评论。 |
