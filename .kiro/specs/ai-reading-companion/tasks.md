# Implementation Plan: AI伴读工作台

## Overview

基于 Tauri 2 + Preact 构建轻量级桌面阅读工作台，采用 MVP 开发路径：先搭建项目骨架和核心 WebView 阅读功能，再实现 AI 侧栏懒加载与快捷键交互，最后完成动画、错误处理和性能优化。

## Tasks

- [ ] 1. 项目初始化与基础架构搭建
  - [ ] 1.1 初始化 Tauri 2 + Preact 项目结构
    - 使用 `pnpm create tauri-app` 创建项目，选择 Preact 模板
    - 配置 `src-tauri/tauri.conf.json`：设置 productName、identifier、窗口最大化、单窗口
    - 配置 `package.json`：确保依赖 preact 和 @preact/signals，不包含 react 或 electron
    - 配置 `src-tauri/Cargo.toml`：添加 tauri、tauri-plugin-global-shortcut 依赖
    - 创建目录结构：`src/components/`、`src/styles/`、`src/constants.ts`、`src/state.ts`
    - _Requirements: 6.1, 6.2, 6.3, 6.4, 7.1, 7.4_

  - [ ] 1.2 定义全局状态与常量
    - 创建 `src/state.ts`：使用 Preact Signals 定义 panelVisible、aiCreated、aiLoadState、readingFullWidth
    - 创建 `src/constants.ts`：定义超时常量（READING_LOAD_TIMEOUT: 30000, AI_FIRST_LOAD_TIMEOUT: 10000, PANEL_TRANSITION_DURATION: 200, AI_RESHOW_MAX_DELAY: 500）
    - 定义 CSS 变量常量（PANEL_WIDTH_PERCENT: 35, READING_WIDTH_WHEN_PANEL: 65）
    - _Requirements: 2.5, 2.6, 5.3, 7.4, 7.5_

  - [ ] 1.3 创建基础 CSS 布局样式
    - 创建 `src/styles/layout.css`：定义 CSS 变量、flex 容器布局
    - 实现 `.reading-view` 全宽和带面板两种状态的宽度样式
    - 实现 `.ai-panel` 的 translateX 隐藏/显示样式
    - 设置 `transition` 动画时长为 200ms ease
    - 确保无 GPU 加速动画，仅使用 CSS transition
    - _Requirements: 1.2, 2.5, 2.6, 5.3, 7.5_

- [ ] 2. 微信读书主阅读界面
  - [ ] 2.1 实现 ReadingView 组件与 WebView 加载
    - 创建 `src/components/ReadingView.tsx`：接收 fullWidth prop 控制宽度
    - 使用 Tauri WebView API 加载 https://weread.qq.com/
    - 配置 WebView2 User Data Directory 实现 cookie 持久化
    - 确保 WebView 支持页面滚动、章节翻页、文本选中等原生网页交互
    - _Requirements: 1.1, 1.2, 1.3, 1.4_

  - [ ] 2.2 实现 Reading WebView 加载失败处理
    - 监听 WebView 加载失败事件和 30 秒超时
    - 创建 `src/components/ErrorState.tsx`：显示错误信息和重试按钮
    - 加载失败时在主界面显示全屏错误提示
    - 点击重试按钮重新加载 weread.qq.com
    - _Requirements: 1.5_

  - [ ]* 2.3 编写 ReadingView 组件单元测试
    - 测试 fullWidth=true 时渲染 100% 宽度样式
    - 测试 fullWidth=false 时渲染 65% 宽度样式
    - 测试加载失败时显示 ErrorState 组件
    - _Requirements: 1.2, 1.5_

- [ ] 3. Checkpoint - 确保微信读书基础功能正常
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 4. AI 面板与懒加载机制
  - [ ] 4.1 实现 AIPanel 组件框架
    - 创建 `src/components/AIPanel.tsx`：接收 visible、loadingState、onRetry props
    - visible=false 时通过 CSS transform: translateX(100%) 移出视口（不卸载 DOM）
    - visible=true 时 transform: translateX(0) 滑入
    - 面板固定占据右侧 35% 宽度
    - _Requirements: 2.2, 2.4, 2.5, 7.5_

  - [ ] 4.2 实现 AI WebView 懒加载逻辑
    - 首次 panelVisible 变为 true 时创建 AI WebView 实例
    - 加载 https://www.doubao.com/，配置 cookie 持久化
    - 设置 aiCreated signal 为 true，后续打开直接复用实例
    - 关闭面板时隐藏 WebView（不销毁），保留聊天历史和滚动位置
    - 再次打开时 500ms 内显示已缓存实例
    - _Requirements: 3.1, 3.2, 3.5, 4.1, 4.2, 4.3, 4.4_

  - [ ] 4.3 实现 AI 加载状态与错误处理
    - 首次加载时显示 LoadingState 组件（加载指示器）
    - 监听加载失败事件和 10 秒超时
    - 加载失败时在 AI_Panel 内显示 ErrorState（不影响阅读）
    - 提供重试按钮，点击后重新加载豆包页面
    - _Requirements: 3.6, 4.5, 4.6_

  - [ ]* 4.4 编写属性测试：布局宽度不变量
    - **Property 1: 布局宽度不变量**
    - 使用 fast-check 生成随机窗口尺寸（宽度 800-3840px，高度 600-2160px）和随机面板状态
    - 验证：panelVisible=false 时 readingWidth === 100%；panelVisible=true 时 readingWidth === 65% 且 panelWidth === 35%，两者之和 === 100%
    - 最少运行 100 次迭代
    - **Validates: Requirements 1.2, 2.5, 2.6**

  - [ ]* 4.5 编写属性测试：AI_WebView 实例保持不变量
    - **Property 2: AI_WebView 实例保持不变量**
    - 使用 fast-check 生成随机 toggle 操作序列（长度 2-50）
    - 验证：首次创建后，无论执行多少次 toggle，AI_WebView 实例 ID 始终不变
    - 最少运行 100 次迭代
    - **Validates: Requirements 3.5, 4.3**

  - [ ]* 4.6 编写 AIPanel 组件单元测试
    - 测试 visible=false 时面板具有 translateX(100%) 样式
    - 测试 visible=true 时面板具有 translateX(0) 样式
    - 测试 loadingState='loading' 时显示加载指示器
    - 测试 loadingState='error' 时显示错误提示和重试按钮
    - _Requirements: 2.2, 2.4, 4.5, 4.6_

- [ ] 5. Checkpoint - 确保 AI 面板懒加载和状态管理正常
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 6. 快捷键与交互控制
  - [ ] 6.1 实现 Rust 端全局快捷键注册
    - 在 `src-tauri/src/lib.rs` 中注册 Alt+Space 全局快捷键
    - 使用 tauri-plugin-global-shortcut 插件
    - 快捷键按下时通过 IPC 发送 `toggle-ai-panel` 事件到前端
    - _Requirements: 2.3, 2.8_

  - [ ] 6.2 实现前端快捷键事件处理
    - 在 App 组件中监听 Tauri `toggle-ai-panel` 事件
    - 实现 toggle 逻辑：隐藏时打开，显示时关闭
    - 监听 DOM keydown 事件处理 Esc 键关闭面板
    - _Requirements: 2.3, 2.4, 2.7, 2.8_

  - [ ] 6.3 实现 AIButton 悬浮按钮
    - 创建 `src/components/AIButton.tsx`：48x48px 半透明按钮（opacity <= 0.6）
    - 固定定位在右下角
    - 点击时触发 toggle_ai_panel 命令
    - AI_Panel 显示时按钮保持可见
    - _Requirements: 2.1, 2.2, 2.7, 2.9, 7.2, 7.3_

  - [ ]* 6.4 编写快捷键交互单元测试
    - 测试 Alt+Space 事件触发 panelVisible toggle
    - 测试 Esc 事件在面板显示时关闭面板
    - 测试 AIButton 点击触发 toggle
    - _Requirements: 2.3, 2.4, 2.7, 2.8_

- [ ] 7. 整合与连接
  - [ ] 7.1 实现 App 根组件整合所有子组件
    - 创建 `src/app.tsx`：组合 ReadingView、AIPanel、AIButton
    - 连接 Preact Signals 状态到各组件 props
    - 注册 Tauri IPC 事件监听
    - 确保 Esc 键仅在 AI_Panel 显示时生效
    - _Requirements: 1.1, 2.1, 7.1, 7.3_

  - [ ] 7.2 实现 Rust 端 Tauri 命令与 WebView 管理
    - 实现 `toggle_ai_panel` 命令：切换面板可见性，首次调用时创建 AI WebView
    - 实现 `retry_ai_load` 命令：重新加载 AI WebView
    - 配置 WebView2 数据目录确保 cookie 持久化
    - _Requirements: 3.1, 3.2, 4.2, 4.3, 4.6_

  - [ ]* 7.3 编写集成测试
    - 测试完整的 toggle 流程：按钮点击 → 面板显示 → Esc 关闭
    - 测试懒加载流程：首次打开创建 WebView → 关闭 → 再次打开复用实例
    - 测试错误处理流程：模拟加载超时 → 显示错误 → 重试
    - _Requirements: 2.2, 2.3, 2.4, 4.2, 4.3, 4.4_

- [ ] 8. Final Checkpoint - 确保所有功能集成正常
  - Ensure all tests pass, ask the user if questions arise.

## Notes

- Tasks marked with `*` are optional and can be skipped for faster MVP
- 每个任务引用了具体的需求条目以确保可追溯性
- Checkpoints 确保增量验证
- 属性测试验证布局和实例管理的通用正确性
- 单元测试验证具体的边界情况和错误条件
- 前端使用 TypeScript + Preact，后端使用 Rust + Tauri 2
- 测试框架：Vitest + fast-check（前端），cargo test（Rust）

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1"] },
    { "id": 1, "tasks": ["1.2", "1.3"] },
    { "id": 2, "tasks": ["2.1", "4.1", "6.1"] },
    { "id": 3, "tasks": ["2.2", "4.2", "6.2", "6.3"] },
    { "id": 4, "tasks": ["2.3", "4.3", "4.4", "6.4"] },
    { "id": 5, "tasks": ["4.5", "4.6"] },
    { "id": 6, "tasks": ["7.1", "7.2"] },
    { "id": 7, "tasks": ["7.3"] }
  ]
}
```
