# WORLD Viewer 前端开发文档

> 开发基线：2026-12-10。本文区分当前已有实现与规划能力；标注为“未完成”或“规划”的功能不代表已经上线。

## 1. 项目定位与边界

`web3duvm-viewer` 是 WORLD 平台独立的 Web 前端与 3D Viewer，负责公开世界发现、世界详情、3D 场景呈现，以及后续的漫游和场景交互。

| 仓库 | 职责 |
| --- | --- |
| `web3duvm-viewer` | 世界发现页、世界详情、3D Viewer、漫游控制、客户端资源呈现 |
| `web3duvw` | 平台 API、身份认证、用户与创作者系统、管理后台、审核、商城和服务端资源管理 |

Viewer 不直接连接数据库，不持有服务端密钥，也不决定世界发布权限。身份、资源授权和访问控制由服务端负责。

## 2. 技术栈

- React 18、TypeScript 5
- Vite 6
- Three.js 0.172、React Three Fiber 8、Drei 9
- pnpm 9.15.4
- GitHub Actions：类型检查与生产构建

依赖版本以 `package.json` 为准。升级 Three.js、R3F 或 Drei 时，需单独验证兼容性和构建结果。

## 3. 当前目录结构

```text
web3duvm-viewer/
├── .github/workflows/ci.yml
├── .env.example
├── index.html
├── package.json
├── README.md
├── tsconfig.json
├── vite.config.ts
└── src/
    ├── App.tsx
    ├── main.tsx
    ├── styles.css
    ├── types.ts
    ├── vite-env.d.ts
    └── engine/
        └── WorldCanvas.tsx
```

功能增长后建议逐步演进为：

```text
src/
├── app/                 # 应用入口、路由、全局 Provider
├── pages/               # Discover、WorldDetail
├── components/          # 通用 UI 组件
├── features/
│   ├── discovery/       # 搜索、筛选、世界列表
│   └── world-detail/    # 世界信息和进入 Viewer 入口
├── viewer/
│   ├── runtime/         # 场景运行时与生命周期
│   ├── camera/          # 相机模式
│   ├── controls/        # 键鼠输入与移动
│   ├── interaction/     # 射线检测、距离触发、提示
│   ├── physics/         # 后续物理/碰撞适配层
│   ├── assets/          # 模型、纹理和环境资源
│   └── ui/              # HUD、工具栏和状态提示
├── services/            # API 客户端
├── hooks/
├── types/
└── styles/
```

按实际功能逐步拆分，不要为了目录完整而提前创建大量空文件。

## 4. 当前实现状态

| 能力 | 状态 | 说明 |
| --- | --- | --- |
| WORLD 发现首页 | 基础实现 | 当前由 `App.tsx` 承载 |
| 搜索和分类筛选 | 基础实现 | 当前在前端内存中过滤 |
| 公开世界目录 API | 初步接入 | 使用 `VITE_API_BASE_URL` |
| 世界详情 | 初步接入 | 展示基础元数据 |
| 3D Canvas | 基础实现 | 程序化演示球体，不是世界资产 |
| 沉浸式预览入口 | 基础 UI | 尚未加载指定世界的真实场景 |
| 第一/第三人称漫游 | 未完成 | 需要输入、相机和移动控制 |
| 碰撞与物理 | 未完成 | 距离触发器不等于完整物理系统 |
| 世界模型加载 | 未完成 | 尚未接入资产清单和安全资源交付 |
| 登录和权限 | 待接入 | 依赖平台可信认证流程 |

UI 必须明确区分“演示场景”和“真实世界已加载”，不得将占位内容标记为真实世界。

## 5. 本地开发

### 环境

- Node.js 22（CI 当前使用版本）
- pnpm 9.15.4
- 支持 WebGL 的现代桌面浏览器

### 启动

```bash
pnpm install
pnpm dev
```

复制 `.env.example` 为本地 `.env.local`：

```dotenv
VITE_API_BASE_URL=http://localhost:3001
```

Vite 的 `VITE_*` 变量会进入浏览器构建产物。禁止在其中放置数据库密码、私钥、服务端 API Secret 或其他机密。

未配置 API 地址时，当前应用使用本地演示目录。配置后会尝试读取公开世界目录；连接失败应显示错误状态，不得伪装成成功。

### 验证

```bash
pnpm typecheck
pnpm build
pnpm preview
```

提交前至少执行类型检查和生产构建。新增业务逻辑时应补充相应自动化测试。

## 6. 页面开发规范

### Discover

- 展示服务端允许公开访问的世界。
- 支持标题/描述搜索和分类筛选。
- 提供加载、空列表、API 错误和正常状态。
- 使用稳定世界 ID 作为列表 key。
- 列表应逐步支持分页/游标加载，不要假设世界数量始终很少。
- 缩略图失败时提供占位和文本信息。

搜索和筛选只影响展示，不能改变服务端权限。

### World Detail

- 展示公开的标题、简介、封面、创作者公开资料和发布状态。
- 提供明确的进入世界入口。
- 进入前显示必要的加载和兼容性提示。
- 不暴露审核备注、私有存储路径或内部 creator 信息。

### Viewer Runtime

Viewer Runtime 应与普通页面 UI 分离。运行时容器负责：

1. 接收并校验 world ID。
2. 获取公开元数据和资源清单。
3. 创建 Renderer、Scene、Camera 和控制系统。
4. 加载环境、模型、材质和纹理。
5. 展示进度、失败原因和重试入口。
6. 在退出、路由切换或组件卸载时释放 GPU 和事件资源。

React 负责生命周期编排；高频帧更新尽量留在 R3F/Three.js 渲染循环，不要每帧触发 React 状态更新。

## 7. 3D 场景规范

### 场景分层

建议按逻辑拆分 Environment、WorldRoot、StaticContent、DynamicContent、InteractionLayer、ViewerCamera 和 Lighting。模型坐标、单位比例和朝向应统一，避免不同创作者的资产出现尺度不一致。

### 相机与输入

桌面端第一阶段建议支持：

- W/A/S/D 移动；Shift 可配置为加速键。
- Esc 退出沉浸模式。
- 鼠标指针锁定仅在用户明确点击进入漫游后申请，退出时释放。
- 输入框、按钮和可编辑元素获得焦点时，不拦截其键盘输入。
- 窗口失焦时暂停移动输入，重新获得焦点后恢复。
- 不在页面加载时自动锁定鼠标。

控制键应集中定义，避免多个组件分别监听造成冲突。

### 交互系统

交互分层实现：

1. Raycast：识别鼠标指向对象。
2. Proximity：判断玩家与交互区域的距离。
3. Prompt：展示交互提示。
4. Action：执行经过权限校验的本地或服务端动作。

距离触发不是碰撞检测。玩家移动边界、刚体碰撞、重力和物理模拟需要独立方案；接入前评估 Rapier 等物理引擎与 R3F 的集成方式。

### 资源加载与释放

必须具备加载进度、失败状态、请求取消、缓存策略和卸载清理。退出场景时释放几何体、材质、纹理、RenderTarget 和事件监听器。限制纹理尺寸、模型复杂度和解压资源消耗。

推荐以 glTF/GLB 为模型交付格式。模型压缩、纹理压缩和 LOD 由统一资产规范定义，不由各页面随意实现。

## 8. 平台 API 集成

### 配置和调用

所有请求使用 `VITE_API_BASE_URL`。业务组件不应散落拼接 URL；后续应集中到 `src/services/`，统一处理超时、错误和请求取消。

当前使用端点：

| 方法 | 路径 | 用途 |
| --- | --- | --- |
| GET | `/api/v1/worlds?visibility=public` | 公开世界目录 |
| GET | `/api/v1/worlds/:id` | 公开世界详情 |

当前前端假设目录响应为 `{ data: WorldSummary[] }`，详情响应为世界对象。若平台 API 使用分页包装或统一 envelope，应先统一契约再修改客户端，不能用宽泛的 `any` 隐藏不匹配。

当前类型位于 `src/types.ts`。长期建议使用共享契约或 OpenAPI 生成类型，避免 Viewer 和 API 类型漂移。

公开世界摘要建议字段：`id`、`title`、`description`、`thumbnailUrl`、`visibility`、`status`、`updatedAt`。

世界资产 URL 不应被当作永久公开链接。私有或受限资源必须由服务端鉴权后按需返回短时有效的访问授权。

### 安全边界

- Viewer 只请求公开目录和当前用户有权访问的资源。
- 服务端验证身份、资源所有权和发布状态。
- 不信任客户端提交的 `creatorId`、角色、权限或世界状态。
- 不在前端硬编码 JWT Secret、云存储密钥或签名密钥。
- 不通过自定义请求头伪造身份。
- 区分处理 CORS、超时、限流、401/403/404/5xx。
- 未授权资源不能因知道 URL 或 world ID 而直接读取。

## 9. 状态管理与错误处理

小规模状态优先使用 React 本地状态。只有出现跨页面会话、共享 Viewer Runtime 状态或复杂缓存需求时，再引入状态管理依赖。

建议明确区分：

- 页面：idle / loading / success / empty / error。
- 世界详情：loading / loaded / error。
- Viewer：initializing / loading-assets / ready / failed / disposing。
- 资源：queued / loading / loaded / failed / cancelled。

错误信息面向用户可理解，技术细节写入受控日志。不得把 token、签名 URL、个人信息或内部堆栈直接展示在公共页面。

## 10. 性能目标

以下是开发目标，不代表当前版本已经达到：

- 首屏先展示页面和目录，不等待大型 3D 资源。
- 仅在需要的页面挂载 Canvas；退出 Viewer 后及时释放资源。
- 大型模型评估 Draco/Meshopt 等压缩方案，并验证解码开销。
- 纹理使用适合 GPU 的压缩格式和合理尺寸。
- 复杂场景规划 LOD、视锥裁剪和实例化渲染。
- 根据设备能力调整 DPR、阴影、后处理和画质。
- 监控 draw calls、三角面数、纹理显存和首屏资源体积。
- 避免 React 高频重渲染。
- 对 WebGL 不可用、Context Lost 和显存不足提供降级提示。

优化应基于性能分析数据，而非主观感受。

## 11. 响应式与无障碍

当前优先完成桌面端，但布局应使用弹性布局和合理断点，不应写死固定宽度。

- 主要操作可通过键盘访问。
- 按钮、链接和表单具有可理解名称。
- 焦点状态清晰；沉浸式对话框支持 Esc 退出并管理焦点。
- 加载和错误信息使用适当的状态播报。
- 3D 内容提供必要文本说明或非 3D 入口。
- 尊重减少动态效果偏好，低性能设备允许关闭非必要动画。

## 12. 测试策略

逐步建立：

1. 单元测试：数据映射、筛选逻辑、输入映射、资源状态转换。
2. 组件测试：加载/错误/空状态、键盘操作、焦点管理。
3. API 契约测试：目录和详情字段、分页、错误码。
4. Viewer 集成测试：场景挂载/卸载、资源取消、相机控制、交互触发。
5. E2E：发现页到详情、进入预览、退出预览、API 失败降级。
6. 浏览器验证：至少覆盖 Chromium 桌面端，并检查 WebGL 不可用场景。

当前 CI 执行 `pnpm typecheck` 和 `pnpm build`。这不等于单元测试、E2E 或真实浏览器渲染验证；新增测试后应将测试命令纳入 CI。

## 13. Git 与提交规范

- `main` 保持可构建；功能使用独立分支和 PR。
- PR 说明用户可见变化、实现方式、测试结果和已知限制。
- 一个提交聚焦一个主题。
- 不提交 `.env.local`、密钥、用户数据、构建产物和大型临时文件。
- 不把平台后端或创作者管理功能复制进 Viewer 仓库。
- 未获授权不合并其他仓库的 PR。

建议分支命名：

```text
feature/discovery-pagination
feature/viewer-runtime
feature/first-person-controls
feature/world-asset-loader
feature/scene-interaction
fix/viewer-resource-disposal
```

## 14. 推荐开发路线

### Phase 1：独立 Viewer 稳定化
整理页面、API service 和类型；校准 API 响应契约；增加目录分页、错误状态和组件测试；稳定 CI。

### Phase 2：真实世界加载
定义世界资产清单契约；实现资源状态机、进度 UI 和取消机制；接入 GLB/GLTF；完成资源释放和异常恢复。

### Phase 3：可漫游世界
实现第一人称相机、键鼠输入、玩家移动、地面检测、场景边界、物理/碰撞适配层，以及射线和距离交互。

### Phase 4：体验与性能
实现 LOD、纹理压缩、缓存、HUD、设置和画质档位；完善无障碍、响应式、E2E 和性能基线。

### Phase 5：平台联动
接入可信登录态、受限世界授权访问、创作者发布后的可见性同步。收藏、社交等能力以平台 API 和权限设计为前提。

## 15. Definition of Done

功能完成至少满足：

- 需求和交互行为明确。
- TypeScript 类型正确，不用 `any` 回避核心契约。
- 具备必要的加载、空、错误和取消状态。
- 关键操作可键盘访问。
- 资源和事件监听器有明确清理路径。
- 不把演示数据或占位场景误标为线上真实数据。
- `pnpm typecheck` 和 `pnpm build` 通过。
- 核心逻辑有自动化测试，或 PR 中记录可重复的验证步骤。
- PR 说明已知限制、API 依赖和后续工作。

---

**原则：Viewer 是 WORLD 的独立体验入口，不是平台后端的替代品。先把发现、加载、漫游、交互这条体验链路做扎实，再逐步扩展社交和商业能力。**
