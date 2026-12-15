# @lczment/dsh-theme-endfield

面向 DeepSeek Harness Desktop 的终末地主题插件。Host 从本地提供资源并保存配置，客户端通过 DSH 插槽挂载。运行时不访问游戏目录。

## 使用

- 在新会话页点击场景名，在帝江号、四号谷地与武陵之间切换。初次使用时，深色配色默认显示帝江号，浅色配色默认显示四号谷地。手动选择保存在当前桌面端的本地存储。
- 点击顶栏 WATCH、首页的终端菜单或按 `Alt + W` 打开 Watch。按 `Esc` 关闭。右侧可切换功能面板和设置分区，条目较多时可滚动或翻页。
- 在设置的「终末地主题」页调整配色、字体、切角、点阵、音量、开场和动态效果。精简模式与系统的减少动态效果偏好会跳过动态开场及 Watch 过场。
- 侧栏底部保留主题开关。修改客户端后需重载插件或完全退出再启动 Desktop。

## 开发与验证

使用 Node.js 20 或更高版本，在插件目录执行以下命令。

```powershell
node scripts/build-client.mjs
node --check index.js
node --check client.js
node tools/smoke-test.mjs
```

`client.js` 为生成文件。构建脚本按顺序合并 `src` 中的 ES 模块。新增模块需一并登记。修改动画编译器时，先执行 `node scripts/compile-anims.mjs`。该脚本读取 D 盘已有的 Watch、设置与 PRTS 动画 JSON，并沿用当前动画包中的通用片段。

- `src/landing.js` 使用宿主的 `conversation.hero.brand.mark` 插槽，保留原生工作区选择器与输入框。
- `src/hud-overlay.js` 只检查发生变化的节点，顶栏时钟独立更新。PRTS 点阵由静态贴图呈现。
- `src/ugui-renderer.js` 与 `src/radial-settings.js` 将 WatchPanel_PC 的场景及交互映射到 DSH。尺寸变化只改设计画布的缩放，原生设置导航保留焦点和按键处理。
- `src/anim-player.js` 使用 Unity 轨迹和 Web Animations API。按剪辑缓存采样与关键帧，每次播放只建立一次目标索引。缺少原生动画 API 时使用帧回调。
- `tools/smoke-test.mjs` 检查插件注册、Host 路由、静态资源、Prefab 布局和动画。测试配置使用 D 盘独立临时目录。桌面端更新后仍需核对宿主 CSS 模块类名、设置入口和标题栏高度。

