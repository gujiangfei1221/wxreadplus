# Design Document: AI伴读工作台

## Overview

AI伴读工作台是一个基于 Tauri 2 + Preact 构建的轻量级桌面应用，目标是在低性能 Windows Surface 设备上提供沉浸式阅读体验。应用采用单窗口双 WebView 架构：一个常驻的微信读书 WebView 作为主阅读界面，一个懒加载的豆包 WebView 作为 AI 助手侧栏。

### 设计目标

- **极简启动**：仅加载微信读书 WebView，AI 模块延迟到首次使用时加载
- **低资源占用**：无 AI 模型捆绑，利用系统 WebView2 引擎，内存控制在 200-400MB
- **阅读不中断**：AI 面板通过快捷键快速呼出/关闭，不破坏阅读上下文
- **状态保持**：两个 WebView 的登录态和会话状态跨重启持久化

### 关键技术决策

| 决策 | 选择 | 理由 |
|------|------|------|
| 桌面框架 | Tauri 2 | 利用系统 WebView2，安装包 < 15MB |
| 前端框架 | Preact | 3KB gzip，API 兼容 React，适合轻量场景 |
| WebView 管理 | 单窗口内嵌 WebView | 避免多窗口复杂度，满足单窗口约束 |
| AI 加载策略 | 懒加载 + 实例缓存 | 首次使用时创建，关闭时隐藏不销毁 |
| 快捷键 | tauri-plugin-global-shortcut | Tauri 官方插件，跨平台支持 |
| 状态管理 | Preact Signals | 内置方案，无需引入 Redux/MobX |
| Cookie 持久化 | WebView2 User Data Directory | 系统级持久化，无需额外代码 |

## Architecture

### 高层架构图

```mermaid
graph TB
    subgraph "Tauri Application"
        subgraph "Rust Core (src-tauri)"
            TauriRuntime[Tauri Runtime]
            WindowManager[Window Manager]
            ShortcutHandler[Global Shortcut Handler]
            WebViewManager[WebView Manager]
        end
        
        subgraph "Frontend (Preact)"
            App[App Component]
            ReadingView[ReadingView]
            AIPanel[AIPanel]
            AIButton[AIButton]
            LoadingState[LoadingState]
            ErrorState[ErrorState]
        end
        
        subgraph "WebView Instances"
            WV1[Reading WebView<br/>weread.qq.com]
            WV2[AI WebView<br/>doubao.com<br/>懒加载]
        end
    end
    
    TauriRuntime --> WindowManager
    TauriRuntime --> ShortcutHandler
    WindowManager --> WebViewManager
    ShortcutHandler -->|Alt+Space/Esc| App
    App --> ReadingView
    App --> AIPanel
    App --> AIButton
    AIPanel --> LoadingState
    AIPanel --> ErrorState
    ReadingView --> WV1
    AIPanel --> WV2
```

### 进程架构

```mermaid
graph LR
    subgraph "应用进程"
        Main[Tauri Main Process<br/>Rust]
    end
    
    subgraph "WebView2 进程组（系统管理）"
        Browser[Browser Process]
        Renderer1[Renderer: weread.qq.com]
        Renderer2[Renderer: doubao.com<br/>懒加载]
    end
    
    Main -->|IPC| Browser
    Browser --> Renderer1
    Browser --> Renderer2
```

### 状态流转

```mermaid
stateDiagram-v2
    [*] --> AppStarting: 启动应用
    AppStarting --> ReadingMode: Reading_WebView 加载完成
    AppStarting --> LoadError: 加载失败
    LoadError --> AppStarting: 重试
    
    ReadingMode --> AIFirstLoad: 首次触发 AI_Panel
    AIFirstLoad --> AIActive: AI_WebView 加载完成
    AIFirstLoad --> AILoadError: 加载失败
    AILoadError --> AIFirstLoad: 重试
    
    AIActive --> ReadingMode: 关闭 AI_Panel（隐藏 WebView）
    ReadingMode --> AIActive: 再次打开 AI_Panel（复用实例）
```

## Components and Interfaces

### 前端组件树

```
App
├── ReadingView          // 微信读书 WebView 容器
├── AIPanel              // AI 侧栏面板
│   ├── LoadingState     // 首次加载指示器
│   ├── ErrorState       // 加载失败提示
│   └── AIWebView       // 豆包 WebView 容器
└── AIButton             // 悬浮触发按钮
```

### 核心组件接口

#### App (根组件)

```typescript
// src/app.tsx
import { signal } from '@preact/signals';

// 应用全局状态（使用 Preact Signals）
const panelVisible = signal<boolean>(false);
const aiWebViewCreated = signal<boolean>(false);
const aiLoadingState = signal<'idle' | 'loading' | 'ready' | 'error'>('idle');

function App() {
  // 管理面板可见性和 WebView 生命周期
  // 监听 Tauri IPC 事件（快捷键触发）
}
```

#### ReadingView

```typescript
// src/components/ReadingView.tsx
interface ReadingViewProps {
  fullWidth: boolean; // AI_Panel 隐藏时为 true
}

function ReadingView({ fullWidth }: ReadingViewProps) {
  // 渲染微信读书 WebView
  // 宽度根据 fullWidth 切换 100% / 65%
}
```

#### AIPanel

```typescript
// src/components/AIPanel.tsx
interface AIPanelProps {
  visible: boolean;
  loadingState: 'idle' | 'loading' | 'ready' | 'error';
  onRetry: () => void;
}

function AIPanel({ visible, loadingState, onRetry }: AIPanelProps) {
  // visible=false 时通过 CSS transform 移出视口（不卸载 DOM）
  // 首次 visible=true 时触发 AI_WebView 创建
}
```

#### AIButton

```typescript
// src/components/AIButton.tsx
interface AIButtonProps {
  onClick: () => void;
}

function AIButton({ onClick }: AIButtonProps) {
  // 48x48px 半透明悬浮按钮
  // 固定定位在右下角
}
```

### Rust 后端接口

#### WebView 管理

```rust
// src-tauri/src/lib.rs

use tauri::Manager;

#[tauri::command]
fn toggle_ai_panel(window: tauri::Window) -> Result<(), String> {
    // 切换 AI_Panel 可见性
    // 首次调用时创建 AI WebView
}

#[tauri::command]
fn retry_ai_load(window: tauri::Window) -> Result<(), String> {
    // 重新加载 AI WebView
}
```

#### 全局快捷键注册

```rust
// src-tauri/src/lib.rs

use tauri_plugin_global_shortcut::ShortcutState;

pub fn run() {
    tauri::Builder::default()
        .plugin(
            tauri_plugin_global_shortcut::Builder::new()
                .with_shortcut("Alt+Space")?
                .with_handler(|app, shortcut, event| {
                    if event.state == ShortcutState::Pressed {
                        // 发送 toggle 事件到前端
                        app.emit("toggle-ai-panel", ()).unwrap();
                    }
                })
                .build()
        )
        .setup(|app| {
            // 注册 Esc 键监听（通过前端 keydown 事件处理）
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
```

### 前后端通信接口

| 方向 | 机制 | 事件/命令 | 用途 |
|------|------|-----------|------|
| Rust → Frontend | Event | `toggle-ai-panel` | Alt+Space 快捷键触发 |
| Frontend → Rust | Command | `toggle_ai_panel` | 按钮点击触发 |
| Frontend → Rust | Command | `retry_ai_load` | 重试加载 |
| Frontend | DOM Event | `keydown (Esc)` | Esc 关闭面板 |

## Data Models

### 应用状态模型

```typescript
// src/state.ts
import { signal, computed } from '@preact/signals';

/** AI 面板是否可见 */
export const panelVisible = signal(false);

/** AI WebView 是否已创建（首次加载后为 true） */
export const aiCreated = signal(false);

/** AI 加载状态 */
export const aiLoadState = signal<'idle' | 'loading' | 'ready' | 'error'>('idle');

/** Reading WebView 是否全宽 */
export const readingFullWidth = computed(() => !panelVisible.value);

/** 面板宽度百分比 */
export const PANEL_WIDTH_PERCENT = 35;
export const READING_WIDTH_WHEN_PANEL = 65;
```

### Tauri 配置模型

```json
// src-tauri/tauri.conf.json
{
  "productName": "AI伴读工作台",
  "version": "0.1.0",
  "identifier": "com.wxread-plus.app",
  "build": {
    "frontendDist": "../dist"
  },
  "app": {
    "windows": [
      {
        "label": "main",
        "title": "AI伴读工作台",
        "fullscreen": false,
        "maximized": true,
        "decorations": true,
        "url": "index.html"
      }
    ]
  },
  "plugins": {
    "global-shortcut": {}
  }
}
```

### WebView 配置

```rust
// WebView2 数据目录配置（cookie 持久化）
// Tauri 默认将 WebView2 用户数据存储在：
// Windows: %APPDATA%/{bundle-identifier}/
// 此目录包含 cookies、localStorage、sessionStorage
// 无需额外配置即可实现登录状态持久化
```

### CSS 布局模型

```css
/* src/styles/layout.css */

:root {
  --panel-width: 35%;
  --reading-width-with-panel: 65%;
  --transition-duration: 200ms;
  --button-size: 48px;
  --button-opacity: 0.6;
}

.app-container {
  display: flex;
  width: 100vw;
  height: 100vh;
  overflow: hidden;
}

.reading-view {
  flex: 1;
  transition: width var(--transition-duration) ease;
}

.reading-view--full {
  width: 100%;
}

.reading-view--with-panel {
  width: var(--reading-width-with-panel);
}

.ai-panel {
  width: var(--panel-width);
  transform: translateX(100%);
  transition: transform var(--transition-duration) ease;
}

.ai-panel--visible {
  transform: translateX(0);
}
```

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system—essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: 布局宽度不变量

*For any* 窗口尺寸和面板状态组合，当 AI_Panel 隐藏时 Reading_WebView 宽度应等于窗口客户区宽度的 100%；当 AI_Panel 显示时 Reading_WebView 宽度应为 65% 且 AI_Panel 宽度应为 35%，两者之和等于 100%。

**Validates: Requirements 1.2, 2.5, 2.6**

### Property 2: AI_WebView 实例保持不变量

*For any* 首次创建后的打开/关闭操作序列，AI_WebView 实例引用应始终保持不变（隐藏而非销毁），即对于 N 次 toggle 操作（N >= 2），AI_WebView 的实例 ID 始终等于首次创建时的实例 ID。

**Validates: Requirements 3.5, 4.3**

## Error Handling

### 错误场景与处理策略

| 场景 | 检测方式 | 处理策略 | 用户体验 |
|------|----------|----------|----------|
| 微信读书加载失败 | WebView `did-fail-load` 事件 / 30s 超时 | 显示错误提示 + 重试按钮 | 全屏错误页面，一键重试 |
| 豆包首次加载失败 | WebView `did-fail-load` 事件 / 10s 超时 | 在 AI_Panel 内显示错误 + 重试 | 面板内错误提示，不影响阅读 |
| 网络断开 | navigator.onLine 监听 | 显示离线提示 | 非阻塞提示 |
| WebView2 运行时缺失 | Tauri 启动检测 | 引导用户安装 WebView2 | 系统级提示 |

### 错误处理流程

```mermaid
flowchart TD
    A[WebView 开始加载] --> B{加载成功?}
    B -->|是| C[显示内容]
    B -->|超时/失败| D[显示错误状态]
    D --> E[用户点击重试]
    E --> A
    
    D --> F{是否为 AI_WebView?}
    F -->|是| G[仅在 AI_Panel 内显示错误<br/>不影响阅读]
    F -->|否| H[全屏显示错误<br/>阻塞其他操作]
```

### 错误状态组件

```typescript
// src/components/ErrorState.tsx
interface ErrorStateProps {
  message: string;
  onRetry: () => void;
}

function ErrorState({ message, onRetry }: ErrorStateProps) {
  return (
    <div class="error-state">
      <p class="error-message">{message}</p>
      <button class="retry-button" onClick={onRetry}>
        重试
      </button>
    </div>
  );
}
```

### 超时配置

```typescript
// src/constants.ts
export const TIMEOUTS = {
  /** 微信读书加载超时（ms） */
  READING_LOAD_TIMEOUT: 30_000,
  /** 豆包首次加载超时（ms） */
  AI_FIRST_LOAD_TIMEOUT: 10_000,
  /** AI_Panel 滑出动画时长（ms） */
  PANEL_TRANSITION_DURATION: 200,
  /** AI_Panel 最大显示延迟（首次加载后复用）（ms） */
  AI_RESHOW_MAX_DELAY: 500,
} as const;
```

## Testing Strategy

### 测试分层

```mermaid
graph TB
    subgraph "测试金字塔"
        E2E[E2E 测试<br/>Tauri + WebDriver]
        Integration[集成测试<br/>WebView 交互验证]
        Property[属性测试<br/>布局不变量 / 实例保持]
        Unit[单元测试<br/>组件逻辑 / 状态管理]
    end
    
    E2E --> Integration
    Integration --> Property
    Property --> Unit
```

### 单元测试

- **框架**: Vitest + @testing-library/preact
- **覆盖范围**:
  - 状态管理逻辑（panelVisible toggle、aiCreated 状态转换）
  - 组件渲染（AIButton 样式约束、ErrorState 显示）
  - 布局计算（宽度百分比）
  - 快捷键事件处理逻辑

### 属性测试

- **框架**: fast-check（与 Vitest 集成）
- **配置**: 每个属性测试最少运行 100 次迭代
- **标签格式**: `Feature: ai-reading-companion, Property {number}: {property_text}`

#### 属性测试实现计划

**Property 1: 布局宽度不变量**
- 生成随机窗口尺寸（宽度 800-3840px，高度 600-2160px）
- 生成随机面板状态（visible/hidden）
- 验证计算出的宽度值满足不变量

**Property 2: AI_WebView 实例保持不变量**
- 生成随机的 toggle 操作序列（长度 2-50）
- 在首次创建后执行序列
- 验证每次操作后实例引用不变

### 集成测试

- **框架**: Tauri 内置测试工具 + WebDriver
- **覆盖范围**:
  - WebView URL 加载验证
  - Cookie 持久化验证
  - 快捷键注册和触发
  - 面板动画时序

### 冒烟测试

- 应用启动时间 < 5 秒
- 内存占用验证（隐藏态 < 200MB，显示态 < 400MB）
- 安装包体积 < 15MB
- 依赖项验证（无 React/Electron/Redux）

### 测试命令

```bash
# 单元测试 + 属性测试
pnpm vitest --run

# Rust 后端测试
cargo test --manifest-path src-tauri/Cargo.toml

# E2E 测试
pnpm tauri:test
```
