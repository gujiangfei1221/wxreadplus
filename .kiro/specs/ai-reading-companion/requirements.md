# Requirements Document

## Introduction

本文档定义了"AI伴读工作台"的功能与非功能需求。该产品是一个基于 Tauri 构建的轻量级桌面应用，在低性能 Windows Surface 设备上提供以微信读书为主界面、豆包为AI阅读助手的沉浸式阅读体验。核心理念：阅读不中断 + AI随叫随到 + 低资源占用。

## Glossary

- **Application**: 基于 Tauri 构建的桌面阅读工作台应用程序
- **Reading_WebView**: 常驻加载微信读书网页版（https://weread.qq.com/）的 WebView 组件
- **AI_WebView**: 懒加载豆包网页版（https://www.doubao.com/）的 WebView 组件
- **AI_Panel**: 承载 AI_WebView 的右侧滑出面板
- **AI_Button**: 位于主界面右下角的悬浮按钮，用于触发 AI_Panel 的显示
- **Lazy_Loading**: 延迟加载策略，仅在用户首次请求时才创建和加载 AI_WebView

## Requirements

### Requirement 1: 微信读书主阅读界面

**User Story:** 作为读者，我希望打开应用后直接进入微信读书全屏阅读界面，以便获得沉浸式阅读体验。

#### Acceptance Criteria

1. WHEN Application 启动完成, THE Reading_WebView SHALL 全屏显示微信读书网页版（https://weread.qq.com/）
2. WHILE AI_Panel 处于隐藏状态, THE Reading_WebView SHALL 占据主界面 100% 的可用空间（窗口客户区域，不含系统标题栏）
3. THE Reading_WebView SHALL 通过持久化 cookie 保持微信读书的登录状态，使用户在 Application 重启后无需重新登录
4. WHEN 用户在微信读书中进行阅读操作, THE Reading_WebView SHALL 支持以下网页交互：页面滚动、章节翻页、文本选中、划线标注、书签操作
5. IF Reading_WebView 加载 https://weread.qq.com/ 失败（网络不可用或页面响应超时 30 秒）, THEN THE Application SHALL 在主界面显示加载失败提示信息，并提供重试操作入口

### Requirement 2: AI助手面板交互

**User Story:** 作为读者，我希望在阅读过程中能快速呼出AI助手进行提问和讨论，并在完成后快速关闭回到阅读状态。

#### Acceptance Criteria

1. THE Application SHALL 在主界面右下角显示一个悬浮的 AI_Button
2. WHEN 用户点击 AI_Button 且 AI_Panel 处于隐藏状态, THE AI_Panel SHALL 在 300 毫秒内从右侧滑出并完成显示
3. WHEN 用户按下 Alt+Space 快捷键 且 AI_Panel 处于隐藏状态, THE AI_Panel SHALL 在 300 毫秒内从右侧滑出并完成显示
4. WHEN 用户按下 Esc 键 且 AI_Panel 处于显示状态, THE AI_Panel SHALL 在 300 毫秒内关闭并隐藏
5. WHILE AI_Panel 处于显示状态, THE AI_Panel SHALL 固定占据界面右侧 35% 的宽度
6. WHILE AI_Panel 处于显示状态, THE Reading_WebView SHALL 占据剩余 65% 的界面宽度并保持可见
7. WHEN 用户点击 AI_Button 且 AI_Panel 处于显示状态, THE AI_Panel SHALL 关闭并隐藏
8. WHEN 用户按下 Alt+Space 快捷键 且 AI_Panel 处于显示状态, THE AI_Panel SHALL 关闭并隐藏
9. WHILE AI_Panel 处于显示状态, THE AI_Button SHALL 保持可见

### Requirement 3: AI WebView 豆包集成

**User Story:** 作为读者，我希望AI助手面板中加载豆包网页版，以便使用豆包的聊天和语音输入能力进行阅读辅助。

#### Acceptance Criteria

1. WHEN AI_Panel 首次显示, THE AI_WebView SHALL 在 10 秒内完成加载豆包网页版（https://www.doubao.com/）并显示可交互页面
2. THE AI_WebView SHALL 通过持久化 cookie 保持豆包的登录状态，使用户在应用重启后无需重新登录
3. WHILE AI_Panel 处于显示状态, THE AI_WebView SHALL 允许用户在豆包输入框中输入文本、发送消息并接收显示豆包的回复
4. WHILE AI_Panel 处于显示状态, THE AI_WebView SHALL 允许用户使用豆包自带的语音输入按钮通过麦克风进行语音输入
5. WHEN AI_Panel 关闭后再次打开, THE AI_WebView SHALL 保留之前的聊天历史记录、输入框内容和页面滚动位置
6. IF AI_WebView 在 10 秒内未能成功加载豆包页面, THEN THE AI_WebView SHALL 显示加载失败提示并提供重试操作入口
7. IF 豆包登录状态失效（cookie 过期或被清除）, THEN THE AI_WebView SHALL 显示豆包的登录页面供用户重新登录

### Requirement 4: AI WebView 懒加载策略

**User Story:** 作为低性能设备用户，我希望AI模块仅在需要时才加载，以便减少应用启动时间和内存占用。

#### Acceptance Criteria

1. WHEN Application 启动时, THE Application SHALL 不创建和加载 AI_WebView
2. WHEN 用户首次触发 AI_Panel 显示, THE Application SHALL 创建并加载 AI_WebView，且在 10 秒内完成加载并呈现可交互状态
3. WHEN AI_Panel 关闭, THE Application SHALL 隐藏 AI_WebView 而非销毁（保留实例以供复用）
4. WHEN 用户再次触发 AI_Panel 显示, THE Application SHALL 在 500 毫秒内显示已缓存的 AI_WebView 实例
5. WHILE AI_WebView 首次加载进行中, THE AI_Panel SHALL 显示加载状态指示，告知用户正在加载
6. IF AI_WebView 加载失败, THEN THE Application SHALL 在 AI_Panel 中显示错误提示信息并提供重试操作入口

### Requirement 5: 性能与资源约束

**User Story:** 作为低性能设备用户，我希望应用启动快速且内存占用低，以便在 Surface 等低配设备上流畅使用。

#### Acceptance Criteria

1. THE Application SHALL 在用户双击应用图标后 5 秒内完成启动，并渲染 Reading_WebView 至首次内容可见状态（页面主体内容开始呈现）
2. WHILE AI_Panel 处于隐藏状态, THE Application SHALL 将进程私有内存（Private Working Set）控制在 200MB 以内（不含系统 WebView2 运行时进程）
3. THE Application SHALL 不使用持续时间超过 300ms 或涉及 GPU 加速的 UI 动画效果，仅允许 CSS transition 实现的简单透明度或位移过渡
4. THE Application SHALL 不实现多窗口系统
5. THE Application SHALL 不实现多标签页系统
6. WHILE AI_Panel 处于显示状态, THE Application SHALL 将进程私有内存（Private Working Set）控制在 400MB 以内（不含系统 WebView2 运行时进程）

### Requirement 6: 技术栈约束

**User Story:** 作为开发者，我希望使用 Tauri + Preact 技术栈构建应用，以便获得极小的包体积和优秀的运行时性能。

#### Acceptance Criteria

1. THE Application SHALL 使用 Tauri 框架作为桌面应用壳，项目根目录包含有效的 Cargo.toml 且声明 tauri 依赖
2. THE Application SHALL 使用 Preact 作为前端 UI 框架，package.json 中声明 preact 为依赖且不包含 react 或 electron 依赖
3. THE Application SHALL 利用系统自带的 WebView2 渲染引擎，安装包中不捆绑 Chromium 或其他独立浏览器引擎，安装包体积不超过 15MB
4. THE Application SHALL 不在本地捆绑、加载或运行任何 LLM、ASR、TTS 或 RAG 模型文件及推理库
5. THE Application SHALL 仅作为微信读书和豆包的"入口层"，不对 WebView 中加载的网页内容进行 DOM 解析、内容提取或重写操作（用于登录状态维护的 cookie 持久化除外）

### Requirement 7: 低干扰设计原则

**User Story:** 作为读者，我希望应用界面极简且不干扰阅读，以便专注于阅读内容本身。

#### Acceptance Criteria

1. THE Application SHALL 仅提供单窗口界面
2. THE AI_Button SHALL 尺寸不超过 48×48 像素，且使用半透明样式（不透明度不高于 0.6），以避免遮挡阅读内容
3. WHILE AI_Panel 处于隐藏状态, THE Application SHALL 不显示除 AI_Button 以外的任何 UI 元素覆盖在 Reading_WebView 之上
4. THE Application SHALL 不引入独立的全局状态管理库（如 Redux、MobX），仅使用 Preact 内置的状态管理能力
5. WHEN AI_Panel 滑出或收起时, THE Application SHALL 在 200 毫秒内完成过渡动画
