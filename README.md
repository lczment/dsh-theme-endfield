# 终末地主题 · DeepSeek Harness Desktop

按 **Alt + W** 打开 WATCH。地图上的每个信标都对应一条近期会话。点击信标继续对话，或向下滚动滚轮，拉远镜头，从地表升到塔卫二轨道。

![滚轮拉远，WATCH 从立体地形过渡到塔卫二轨道](docs/images/watch-orbit.gif)

[查看地表大图](docs/images/watch.jpg) · [查看轨道大图](docs/images/orbit.jpg)

[安装](#安装) · [操作指南](#操作指南) · [个性化](#个性化) · [常见问题](#常见问题) · [开发与验证](#开发与验证)

## 安装

适用于 **DeepSeek Harness Desktop**。插件包 `@lczment/dsh-theme-endfield` 声明的最低版本为 DSH `0.2.1-rc.5`、Node.js `20`。主题资源随插件提供，无需安装或启动游戏。

在能使用 `dsh` 命令的终端里运行以下命令，从 GitHub 安装。下文使用桌面端默认配置 `desktop`，如果你使用其他配置，请替换命令中的配置名。

```powershell
dsh plugin --profile desktop add https://github.com/lczment/dsh-theme-endfield/archive/refs/heads/main.tar.gz
```

完全退出并重新启动 Desktop，点击顶栏 **WATCH** 或按 **Alt + W**。默认情况下，从侧栏打开设置也会先进入 Watch。选择右侧的 **设置 → 终末地主题** 即可调整偏好。

## 操作指南

### 用地图找回会话

每次打开 WATCH，地图与右侧列表共用最多 **7 条未归档会话**。当前会话优先保留在中心，悬停信标可预览标题。轨道上的黄点代表当前或预览的会话，转到星球背面时会隐藏。

| 想做什么 | 操作 |
| --- | --- |
| 继续最近的会话 | 悬停信标预览标题，点击信标或右侧同编号会话 |
| 调整地表视角 | 在地图内拖动以旋转或调整俯仰，双击空白处复位 |
| 从地表进入轨道 | 指针放在地图内，向下滚动滚轮。进入轨道后拖动可转动星球 |
| 回到地表 | 向上滚动，回到原来的地表方向。缩放途中也能反向滚动 |
| 打开工具或设置 | 在右侧切换「功能」「设置」「扩展」，滚动查看其余条目 |
| 返回或关闭 | 在设置分区按 `Esc` 返回 Watch，再按一次关闭。也可点击设置侧栏底部的 WATCH 返回 |

### 从 WATCH 进入设置

<img align="right" src="docs/images/watch-panels.gif" width="210" alt="在 WATCH 右侧切换功能与设置，近期会话保留在上方">

- **功能**　打开定时任务、插件市场等常用工具。
- **设置**　直接进入账号、模型、通用设置或终末地主题。
- **扩展**　查找已安装插件提供的设置页。

在「终末地主题 → WATCH 快捷入口」里，可以分别指定左侧四个按键的用途。例如，把常用的模型和工作区放在左侧，右侧留在设置页。

### 切换对话

点击侧栏中的会话卡片，选中状态和加载图标立即移到目标卡片。旧消息同时上移淡出。载入较慢时，正文区域会显示「正在载入对话」。内容就绪后，光弧从卡片右侧展开，带出新对话。

<br clear="right">

*动图由插件在模拟桌面环境中运行录制，使用示例会话。实际入口随 DSH 版本和已安装的插件变化。地图地形由程序生成，信标位置不代表真实地理位置。*

## 个性化

**新会话欢迎页**　点击场景名切换帝江号、四号谷地与武陵。首次使用时，深色默认显示帝江号，浅色默认显示四号谷地。手动选择会保存在当前桌面端。

**终末地主题设置**　可跟随 DSH 配色，或固定使用深色、浅色。还可以调整字体、切角、PRTS 点阵、启动动画和界面音效。

| 深色 | 浅色 |
| --- | --- |
| ![深色主题设置](docs/images/settings-dark.jpg) | ![浅色主题设置](docs/images/settings-light.jpg) |

| 自定义项目 | 可调整的内容 |
| --- | --- |
| 管理员名片 | 更换 WATCH 左下角的头像、管理员名称和名片背景。名称留空时跟随账号昵称 |
| 助手身份 | 单独设置回复上方的头像与名称，名称留空时显示 **PRTS** |
| 设置背景 | 在工业、场景和纯净三种样式之间切换 |
| 自定义图片与背景 | 分别更换 WATCH 背景和欢迎页背景。欢迎页还可叠加透明 PNG 前景，填写场景名称与副标 |
| 场景音乐 | 为自定义欢迎页选择 MP3 文件，最大 12 MB。播放受界面音效开关和音量控制 |

## 常见问题

**想保留主题，打开设置时直接进入原生分区？**

在「终末地主题」中关闭「使用 Watch 设置首页」。如果只想暂时停用整个主题，关闭「启用终末地主题」即可保留偏好。

**地图变成平面，或者想减少动画？**

WebGL2 不可用时，插件会改用平面等高线和简化球体。想减少过场动画，可以将「动态效果」调为「精简」，或启用系统的减少动态效果选项。

**更新 DSH 后，Watch 与设置重叠或入口失效？**

先完全退出 Desktop 再启动。若仍有问题，请在 [Issues](https://github.com/lczment/dsh-theme-endfield/issues) 附上 DSH 版本、系统、触发入口和复现步骤。截图请遮挡账号、余额及会话内容。

**如何卸载？**

```powershell
dsh plugin --profile desktop remove @lczment/dsh-theme-endfield
```

卸载后重新启动 Desktop。

## 开发与验证

使用 Node.js 20 或更高版本，在插件目录执行以下命令。

```powershell
node scripts/build-client.mjs
node --check index.js
node --check client.js
node tools/smoke-test.mjs
```

`client.js` 为生成文件。构建脚本按顺序合并 `src` 中的 ES 模块。新增模块需一并登记。轨道贴图已包含在 assets 中，仅修改 src/planet-material.js 时需要使用 Python Playwright 运行 tools/bake-planet.py 重新生成，可用 CHROME_PATH 指定浏览器。修改动画编译器时，先执行 `node scripts/compile-anims.mjs`。该脚本读取 D 盘已有的 Watch、设置与 PRTS 动画 JSON，并沿用当前动画包中的通用片段。

- `src/landing.js` 使用宿主的 `conversation.hero.brand.mark` 插槽，保留原生工作区选择器与输入框。
- `src/shell-motion.js` 管理会话切换、载入提示和展开动画。`src/terminal.js` 提供消息和统计栏样式。
- `src/hud-overlay.js` 只检查发生变化的节点，顶栏时钟独立更新。PRTS 点阵由静态贴图呈现。
- `src/ugui-renderer.js` 与 `src/radial-settings.js` 将 WatchPanel_PC 的场景及交互映射到 DSH。尺寸变化只改设计画布的缩放，原生设置导航保留焦点和按键处理。
- `src/anim-player.js` 使用 Unity 轨迹和 Web Animations API。按剪辑缓存采样与关键帧，每次播放只建立一次目标索引。缺少原生动画 API 时使用帧回调。
- `tools/smoke-test.mjs` 检查插件注册、Host 路由、静态资源、Prefab 布局和动画。测试配置使用 D 盘独立临时目录。桌面端更新后仍需核对宿主 CSS 模块类名、设置入口和标题栏高度。

