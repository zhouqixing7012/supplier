# 移动端页面组件复用审计

> 原始审计基于 PR #14～#16 的连续工作分支。本次复核以 `main@d854b842e2f476b80a6dd9187becbe3380b4a8be` 为基线，重新检查真实 JSX 调用，并补看门户任务列表、组件入口和示例。检查重点是页面是否真正复用公共组件，而不是组件是否仅出现在组件库展示页。本文仍不是对仓库所有页面、所有历史截图状态和所有 CSS 选择器的穷举。

## 1. 审计范围与判断标准

本轮检查的主要文件：

- `src/pages/mobile-supplier.jsx`：供应商查询、邀请、详情跳转、注册及协同门户入口编排。
- `src/pages/mobile-supplier-detail.jsx`：供应商详情页签、评分记录和权限卡片。
- `src/pages/mobile-forms.jsx`：供应商基本信息、联系人、银行和权限表单。
- `src/pages/mobile-workflows.jsx`：评分工作台、评分编辑及评分运维记录。
- `src/pages/mobile-bank-change-view.jsx`：银行变更对比。
- `src/pages/mobile-approval-view.jsx`：审批进度和审批历史。
- `src/pages/mobile-portal.jsx`：门户工作台、资料维护、旅行单据上传和账户设置。
- `src/pages/mobile-portal-tasks.jsx`：门户询价与价税任务列表、筛选和卡片操作。
- `src/components/mobile/supplier-summary.jsx`、`supplier-primitives.jsx`、`supplier.js`：供应商业务组件的实际实现与统一出口。
- `src/components/mobile/catalog.jsx`、`supplier-examples.jsx`：组件库示例与业务组件示例。
- `src/pages/mobile-portal-pricing.jsx`：询价与采购订单详情。
- `src/pages/mobile-views.jsx`：`SupplierList`、`BankApplication` 页面组合；筛选视图已迁入 `src/components/mobile/supplier-filter-view.jsx`。

判断一段 UI 是否应该复用，主要看四点：

1. 是否已经存在同职责、同结构的公共组件。
2. 业务页面是否真的导入并调用该组件，而不只是组件库有一个示例。
3. 差异能否由明确参数或插槽表达，而不是依赖页面 CSS 覆盖。
4. 抽取后是否会把业务权限、数据流程或特殊交互错误地塞进基础组件。

## 2. 实际复用情况

| 业务页面 / 场景 | 已复用的资产 | 保留的业务专属结构 | 审计结论 |
| --- | --- | --- | --- |
| 供应商查询与我的邀请 | `SupplierSummary`、`CardActions`、`BatchActions`、`StatusTag`、`Section`、`Row`、`Actions`、`Confirm`、`Overlay` | 查询与邀请字段差异、批量选择、历史截图模式、更多操作和长按复制 | 列表卡片已经进入业务组件体系；不应再复制一份通用供应商卡片 |
| 供应商详情 | `RecordCollection`、`RecordCard`、`BusinessCard`、`BusinessCardBody`、`CardActions`、`Section`、`Row`、`StatusTag` | 九个详情页签、页签切换、详情数据组织 | 简单记录和业务卡片已按职责分层，未发现需要统一成单一卡片的理由 |
| 注册与资料维护 | `Field`、`Section`、`Row`、`UploadField`、`AddressForm`、`RecordCollection`、`BankCard`、`Actions`、`Confirm` | 注册步骤、个人/企业差异、字段组合、草稿及提交流程 | 表单 UI 与 Schema、Rules、Controller 已分开；页面主要负责组合，不应再复制字段校验 |
| 银行维护与变更 | `BankCard`、`BusinessCard`、`BusinessCardBody`、`ComparisonField`、`CardActions`、`Overlay` | 银行账户对比、基本账户删除保护、变更确认 | 银行卡片和变更卡片共用外壳，字段与限制继续留在银行业务层 |
| 权限维护 | `PermissionCard`、`BusinessCard`、`BusinessCardBody`、`PermissionForm`、`Field`、`Row` | 权限草稿、编辑和提交 | 卡片展示与权限流程已经分开；权限规则不应进入基础卡片 |
| 评分 | `RatingWorkspace`、`RatingEditor`、`RatingOperations`、`BusinessCard`、`BusinessCardBody`、`CardActions`、`Section`、`Row` | 评分维度、半星、只读评分、历史记录和筛选 | 评分记录卡片已复用公共外壳，评分流程由业务组件和控制器负责 |
| 审批 | `Approval`、`Section`、`Row`、`Empty`、`StatusTag`、`MotionDetails` | 审批时间线、按审批单号分组的可折叠历史 | 时间线和历史折叠具有独立语义，不应强行改成普通 `RecordCard` |
| 协同门户工作台 | `Section`、`Row`、`Tabs`、`SwipeArea`、`RecordCollection`、`BankCard`、`BasicFields`、`ContactFields`、`RegistrationPreview`、`Overlay`、`Confirm`、`Actions` | 门户身份区、功能入口网格、账户菜单、资料编辑流程 | 基础布局和表单已复用；门户首页导航与账户区是特定业务结构 |
| 门户旅行单据上传 | 本地业务组件 `TravelBillUploadEntry`，内部使用文件选择控件 | 多文件选择、上传中、成功/失败、错误文案和文件名列表 | 不等同于表单附件字段；其 API 上传状态机有独立职责，暂不替换为 `UploadField` |
| 门户询价 / 采购详情 | `Section`、`Row`、`Field`、`StatusTag`、`CardActions`、`Actions`、`PricingLineEditor`、`QuoteRateField` | 询价/订单摘要、截止时间、价税字段和逐条编辑 | 已复用基础字段和操作组件；摘要区域目前是单页结构，不足以证明需要新增通用业务卡片 |

## 3. 保留自定义结构的依据

审计发现有一些原生 JSX 或业务专属 CSS 类，但它们并不自动构成组件化缺口。

### 3.1 门户旅行单据上传

`mobile-portal.jsx` 中的 `TravelBillUploadEntry` 负责多文件选择、异步 API 上传、上传中禁用、成功/失败反馈和已选文件名展示。它不是单纯的本地附件字段，因此不应为了复用而替换成 `UploadField`。如果未来其他页面也需要同一套旅行单据上传流程，再考虑将其提升为门户业务组件。

### 3.2 审批时间线与历史

`mobile-approval-view.jsx` 中的 `ApprovalTimeline` 和 `ApprovalHistory` 分别负责节点时间线与按审批单号聚合的可折叠历史。历史记录依赖 `MotionDetails`，并可能嵌入资料前后值对比。普通 `RecordCard` 不具备这些交互语义，保持独立更合理。

### 3.3 门户首页和登录页

`mobile-portal.jsx` 的供应商身份区、功能入口网格和账户设置菜单，以及 `mobile-supplier.jsx` 中的门户登录卡片、验证码区域和注册结果区，都具有明确的页面语义与专属交互。它们目前没有足够的跨页面复用证据，不建议抽成通用卡片或通用表单容器。

### 3.4 询价 / 采购摘要

`mobile-portal-pricing.jsx` 中询价摘要和采购订单摘要存在相似的标题、状态和字段布局，但目前处于同一个详情场景中，并且截止时间、状态标签和可编辑条件存在差异。继续使用 `Section`、`Row` 和 `StatusTag` 已足够；只有当其他页面出现相同结构时，再评估抽取 `PortalPricingSummary`。

### 3.5 原型演示操作

`mobile-supplier.jsx` 中的模拟审批通过/驳回按钮是原型演示专用交互，不是正式审批组件的公共能力。它应继续与真实审批时间线、审批历史分开。

## 4. 发现的待治理事项

| 事项 | 当前依据 | 建议 | 优先级 |
| --- | --- | --- | --- |
| `RatingList` 的修改入口按评分人身份控制 | `mobile-supplier-detail.jsx`、`mobile-rules.js` | 已改为注入当前用户并通过 `canEditRating` 判断；工号优先，兼容旧记录姓名，管理 API 同时校验修改权限 | 已处理 |
| `SupplierSummary` 历史模式隐式依赖路由 | `supplier-summary.jsx` | 已在本次复核中改为显式 `historical` prop，由页面传入，并增加普通/历史模式回归 | 已处理 |
| 门户旅行上传组件仅在门户流程内使用 | `mobile-portal.jsx` | 保持本地业务组件；跨页面复用出现后再提升 | 低 |
| 询价 / 订单摘要结构相似 | `mobile-portal-pricing.jsx` | 先维持当前组合，不为单一页面提前抽象 | 低 |
| `Field`、`UploadField` 没有通用 `disabled` 参数 | [组件状态契约](./mobile-component-contracts.md) | 有真实禁用场景时单独设计 API、视觉和测试，不要传入未知属性 | 中 |

## 5. 本轮结论

1. 组件库中的核心组件已经进入真实业务页面，并非只有展示页在使用。
2. 供应商列表、业务卡片、记录卡片、审批、评分、银行和权限等主要复用边界已经建立。
3. 目前看到的多数原生 JSX 都有清晰的页面或业务职责，不应仅凭 DOM 标签相似就继续抽象。
4. 当前最值得治理的是业务规则边界和少数历史模式，而不是再增加大量基础组件。
5. 下一轮应优先验证公共组件的实际页面行为和自动化测试，而不是为了减少 JSX 行数继续拆分。

组件复用的判断以实际页面调用为准，组件展示页仅用于辅助验证；后续新增页面应先查找本审计中已确认的组件，再决定是否创建新实现。


## 6. main 复核补充（2026-11-30）

### 6.1 真实页面调用复核

本次沿实际调用链再次确认：

| 调用位置 | 实际复用 | 复核判断 |
| --- | --- | --- |
| `mobile-supplier.jsx` → `supplier-filter-view.jsx` / `mobile-views.jsx` → `SupplierSummary` | `QueryList`、`SearchBox`、`FilterButton`、`AppliedFilters`、`FilterSummary`、`BatchActions`、`FilterView`、`SupplierSummary` | 查询和我的邀请复用同一业务卡片；供应商与评分筛选复用 `FilterView`，枚举由页面传入；批量选择和权限仍由页面/规则层控制 |
| `mobile-supplier-detail.jsx` | `Tabs`、`SwipeArea`、`Section`、`Row`、`RecordCollection`、`RecordCard`、`BusinessCard`、`BankCard`、`Approval` | 九个页签按信息类型组合；没有把所有详情记录强行收敛为同一种卡片 |
| `mobile-forms.jsx` | `Field`、`Section`、`Row`、`UploadField`、`BusinessCard`、`CardActions`、`ReferencePicker` | 表单字段、只读行、上传、目录选择及卡片外壳均调用公共实现 |
| `mobile-workflows.jsx` | `QueryList`、`BusinessCard`、`BusinessCardBody`、`Row`、`Field`、`Actions`、`CountTabs` | 评分和银行申请复用基础组件，星级评分保留领域交互 |
| `mobile-bank-change-view.jsx`、`mobile-changes.jsx` | `ComparisonField`、`BusinessCard`、`AttachmentLink` | 前后值对比共享字段组件，分组和变更语义仍由各业务模块组织 |
| `mobile-approval-view.jsx` | `Section`、`Row`、`Empty`、`StatusTag`、`MotionDetails` | 审批时间线和按单号聚合的历史折叠保留专属结构，未发现用普通记录卡替换的必要 |
| `mobile-portal-tasks.jsx` | `QueryList`、`SearchBox`、`FilterButton`、`AppliedFilters`、`FilterSummary`、`Section`、`Row`、`CardActions` | 任务卡片虽使用页面修饰类，但字段、状态和操作容器已复用；目前只有该任务列表场景，不新增专用卡片组件 |
| `mobile-portal-pricing.jsx` | `Section`、`Row`、`PricingLineEditor`、`QuoteRateField`、`AttachmentLink`、`Actions` | 页面 Controller 负责明细草稿、价税计算、保存与未保存保护；表单展示复用业务组件 |
| `mobile-portal.jsx` | `Section`、`Row`、`Tabs`、`RecordCollection`、`BankCard`、`RegistrationPreview`、`AccountSecurityForm`、`Overlay`、`Confirm` | 门户身份与入口网格保持页面语义；账户安全表单复用受控业务组件，验证流程由页面 Controller 负责；旅行上传保留独立异步状态机 |

复核结论：在上述范围内，没有发现第二套完整复制的通用组件实现。页面中重复出现 `Row`、`Section`、`CardActions` 等属于有意组合，不应仅为了减少 JSX 标签数量再包一层组件。

### 6.2 本次已处理的结构问题

- `SupplierSummary` 原先直接调用 `readMobileRoute()` 判断历史截图模式，导致可复用业务组件隐式依赖全局路由。现改为显式接收 `historical` prop，由 `SupplierList` 从页面的 `shot` 状态传入；普通页面和组件库示例默认关闭。这样组件展示行为由调用方明确决定，历史截图表现保持不变。
- 清理了本轮复核文件中确认未使用的导入：供应商入口、表单模块和门户模块。没有删除仍被页面调用的导出或业务逻辑。
- 新增回归断言：历史截图模式下供应商卡片标题行不显示状态标签，普通「我的邀请」页面仍显示状态标签。
- 评分修改权限改为统一的 `canEditRating` 规则：优先比较评分人和当前用户工号，兼容尚未保存工号的旧评分记录；详情卡片仅向本人显示「修改评分」，管理 API 拒绝修改他人已提交的评分并保护评分人身份。
- `RatingList` 已从 `mobile-supplier-detail.jsx` 拆至 `components/mobile/supplier-rating.jsx`，展示层不再导入 `mobile-data.js` 或 `mobile-rules.js`；当前用户权限由详情页通过 `canEditRecord` 回调注入。评分列表 CSS 一并迁入 `supplier-rating.css`，并在评分示例中覆盖本人可修改、他人只读两种情况。
- `PermissionCard` 已迁至 `components/mobile/supplier-permission-card.jsx`；纯展示的 `ChangeTag` 归入 `supplier-primitives.jsx`，银行卡片与旧页面继续通过兼容出口使用同一实现。

### 6.3 仍需业务确认的事项

| 事项 | 当前源码证据 | 需要确认的边界 | 本次处理 |
| --- | --- | --- | --- |
| 评分记录修改入口 | `RatingList` 通过注入的 `currentUser` 调用 `canEditRating`；管理 API 对已评分记录执行同一权限校验，并保护评分人身份字段 | 用户已确认供应商详情中本人已评分记录允许修改；其他评分人的记录只读。PRD 4.8.1 已补充详情页入口规则 | 已处理 |
| 供应商业务组件出口 | `supplier.js` 保留兼容出口；`FilterView`、`AccountSecurityForm`、`PricingLineEditor`、`QuoteRateField`、`RatingList`、`PermissionCard` 等已有组件目录实现 | 新增组件优先从 `components/mobile` 导出；`ChangeComparison`、表单流程、`QualificationInfo`、`RegistrationPreview`、`Approval`、`SupplierDetail` 等仍由页面模块兼容导出，按职责逐步治理 | 不批量搬迁页面流程；生产页面直接导入组件实现，旧消费者继续通过 `supplier.js` 兼容 |

### 6.4 暂不继续抽象的结构

- `TravelBillUploadEntry` 负责多文件选择、API 上传中状态、成功/失败反馈和文件名列表，与本地附件字段不是同一职责。
- `ApprovalTimeline` / `ApprovalHistory` 具有审批节点、审批单号分组和独立折叠语义。
- `mobile-portal-tasks.jsx` 的任务卡片和 `mobile-portal-pricing.jsx` 的摘要目前都由已有基础组件组合，尚无第二个同职责场景支撑新的业务组件。
- `SupplierSummary` 保留独立的 `.m-supplier-card`，其查询/邀请字段差异、批量选择、长按复制和更多操作并不等于普通 `BusinessCard`。

### 6.5 本轮结论

本轮优先治理了可确认的隐藏路由依赖、死导入、评分编辑权限和两个业务卡片组件的物理归位；`RatingList` 保持纯展示，权限由调用方注入，`PermissionCard` 只负责展示与回调，不持有流程草稿。后续继续按职责稳定、依赖清晰的组件逐个迁移，不以减少文件行数或目录整齐作为目标。


## 7. 本轮继续迁移：评分工作台与编辑器

- 将 `RatingWorkspace`、`RatingEditor`、评分维度与半星交互实现从 `pages/mobile-workflows.jsx` 迁入 `components/mobile/rating-workspace.jsx`，使供应商详情评分列表、评分工作台和评分编辑器集中在组件目录。
- 生产页面改为直接从组件实现模块导入评分工作台与编辑器；`mobile-workflows.jsx` 保留兼容性再导出，`supplier.js` 统一出口同步指向组件目录。
- 评分运维记录和银行信息申请继续留在 `mobile-workflows.jsx`，因为它们是页面流程，不与评分卡片/评分编辑器共享职责。
- 组件模块仍复用现有表单字段、供应商身份卡、页面交互钩子和管理 API；本次只移动实现，不改变评分业务规则、权限、数据结构和视觉样式。


## 8. 账户安全表单归位（2026-11-30）

- `AccountSecurityForm` 的展示实现迁入 `src/components/mobile/account-security-form.jsx`，组件只接收表单状态、错误、验证码倒计时及交互回调，不再依赖页面模块。
- `src/pages/mobile-account.jsx` 改为提供 `useAccountSecurityController`，集中维护原邮箱/新邮箱验证步骤、验证码发放与校验、60 秒重发倒计时、密码规则、原邮箱核对、API 提交和未保存离开保护。
- `mobile-portal.jsx` 作为页面路由宿主调用 Controller 并渲染组件；组件库入口通过 `mobile-components-entry.jsx` 将 Controller 包装器注入 `WorkflowExamples`，预览示例和生产页面使用同一份表单实现。
- 新邮箱字段继续保留首尾空白自动清理、邮箱键盘、自动填充、填写说明和原有字段布局；本轮不修改 CSS、业务规则或 API 契约。


## 9. 采购明细编辑组件归位（2026-11-30）

- `PricingLineEditor` 的面板与字段展示迁入 `src/components/mobile/pricing-line-editor.jsx`；`QuoteRateField` 迁入 `src/components/mobile/quote-rate-field.jsx`。
- `src/pages/mobile-portal-pricing.jsx` 保留 `usePricingLineEditorController`，负责草稿状态、税率变更后的价税计算、报价校验、保存中状态、未保存离开保护和系统返回注册。
- 生产门户通过页面路由宿主组合 Controller 与表单组件；组件库采购明细示例通过 `mobile-components-entry.jsx` 注入同一 Controller，避免示例组件直接依赖页面流程。
- 现有 Playwright 用例 `组件库采购明细可带入税率并保存价税计算结果` 同时覆盖报价税率回填、附件上传/预览、单条保存和价税拆分计算；本轮不修改 PRD、计算规则、API 或 CSS。


## 10. supplier.js 出口与组件依赖审计（2026-11-30）

### supplier.js 的定位

`supplier.js` 继续作为组件库示例与旧消费者的兼容出口；生产页面应直接导入真实组件实现。当前已归位的业务组件包括 `FilterView`、`AccountSecurityForm`、`PricingLineEditor`、`QuoteRateField`、`RatingList`、`RatingWorkspace`、`RatingEditor`、`BankCard`、`PermissionCard` 和 `SupplierSummary`。

仍从页面模块兼容导出的 `ChangeComparison`、`BankFields`、`BasicFields`、`ContactFields`、`PermissionForm`、`QualificationInfo`、`RegistrationPreview`、`Approval` 和 `SupplierDetail`，包含业务规则、表单状态、未保存保护或页面级组合关系。它们暂时保留页面实现，不为目录统一而整体搬迁。

### 组件目录中的跨层依赖

全量扫描发现以下既有依赖需要逐步治理：

| 依赖类型 | 当前文件/依赖 | 处理原则 |
|---|---|---|
| 预览宿主 | `catalog.jsx`、`supplier-examples.jsx`、`transaction-examples.jsx` 使用页面数据、规则或交互上下文 | 属于组件库预览层，可显式注入；不得把这些依赖扩散到生产组件实现 |
| 交互上下文 | `address.jsx`、`rating-workspace.jsx` 使用 `useDirtyForm`；`dialogs.jsx` 使用 `useBackLayer`；`mobile-interaction.jsx` 提供 Provider、未保存确认 UI、beforeunload 与手势/焦点编排 | `runMotion`、`useOverlayExit`、`MotionPresence`、滚动辅助及 `InteractionContext`、`useInteraction`、`useDirtyForm`、`useBackLayer` 已迁入中立 runtime；`rating-workspace.jsx` 直接使用 runtime hooks 和组件库字段；`catalog.jsx`、`transaction-examples.jsx` 保留预览宿主所需的页面交互适配 |
| 资源与存储桥接 | `attachments.jsx`、`feedback.jsx`、`fields.jsx`、`search.jsx` 和 `attachment-session.js` | `mobileAsset`、`mobileStorage` 已迁入 `src/runtime/mobile-prototype-runtime.js`；页面旧路径只保留兼容 re-export |
| 业务规则与页面适配 | `supplier-summary.jsx` 使用供应商状态、权限和列表操作规则；`rating-workspace.jsx` 使用管理 API 和中立表单 Context | 供应商纯领域规则已迁入 `src/domain/mobile-supplier-domain.js`；`mobile-rules.js` 仅保留页面兼容出口；组件直接导入 domain，不复制规则 |
| 跨端评分定义 | PC 评分页与移动评分组件共用合作类型和评分维度 | 定义位于 `src/domain/supplier-rating.js`；PC、移动端直接导入，移动组件只保留兼容 re-export，不由 UI 层持有领域枚举 |
| 银行卡兼容出口 | `BankCard`、`BankFields`、`PermissionForm` 仍由 `pages/mobile-forms.jsx` 实现 | `supplier.js` 只保留旧调用方兼容导出；这些页面实现不计入已迁入 `components/mobile/` 的独立业务组件 |
| 样式桥接 | 生产页面与 `catalog.jsx` 组件库预览都需要全局移动端样式 | 三份共享 CSS 已迁至 `src/styles/` 并由页面/预览入口直接导入；删除 `components/mobile/styles.js` 桥接，CSS 规则与资源 URL 保持不变 |

这些是历史结构债务，不是新组件可以照搬的模式。`FilterView` 已迁为无页面依赖的受控数据组件；资源与存储桥接也已迁至中立 runtime。交互上下文、动效和业务适配仍按独立切片渐进治理，避免同时改变交互与视觉行为。

### 后续治理顺序

1. 资源、存储、通用动效和交互 Context hooks 已迁到中立 runtime；剩余页面级 Provider、确认 UI、手势和焦点编排继续留在 pages，不为目录统一而强行抽象。
2. 供应商规则和全局移动样式入口均已归位；后续复核 `supplier.js` 的页面兼容出口，按真实复用场景逐个拆分，不批量搬迁完整页面流程。
3. 最后逐步迁移 `ChangeComparison`、`Approval`、`RegistrationPreview` 等页面组合；完整页面和表单流程继续留在 pages，直到其 Controller 与 UI 边界清晰。


## 11. 共享运行时资源与存储适配层归位（2026-12-01）

- 新增 `src/runtime/mobile-prototype-runtime.js`，集中提供 `mobileAsset`、`mobileStorage`、原型路由读取、嵌入实例路由更新及运行环境标识。
- `src/pages/mobile-prototype-runtime.js` 改为兼容门面，只 re-export runtime API；保留现有页面调用路径，避免一次性改动页面和原型导图宿主。
- `attachments.jsx`、`feedback.jsx`、`fields.jsx`、`search.jsx` 直接从中立 runtime 获取资源路径；`attachment-session.js` 直接获取存储适配。
- 这轮不改变资源路径回退规则、嵌入实例内存存储隔离、localStorage 使用方式或任何 UI/CSS。
- `tests/mobile.interaction.mjs` 增加架构边界断言：pages 兼容门面导出与 runtime 一致，组件目录不得重新导入 `pages/mobile-prototype-runtime.js`。
- 前序 PR #23 的 CI run [46461956727](https://github.com/zhouqixing7012/supplier/actions/runs/46461956727) 已通过 199/199；本轮 PR #24 的 CI run [46584366684](https://github.com/zhouqixing7012/supplier/actions/runs/46584366684) 也通过 199/199，生产构建、Chromium、规则/API 单测和证据上传全部成功，artifact ID `15457300716`。



## 12. 通用动效运行时归位（2026-12-01）

- 将 `mobile-motion.jsx` 的通用动效 hooks、组件与状态过渡实现迁入 `src/runtime/mobile-motion.jsx`；`mobile-motion.js` 中的滑动阈值、动效优先级和滚动位置辅助迁入 `src/runtime/mobile-motion.js`。
- 页面专属的 `managementRoutes`、`routeMotion` 继续留在 `src/pages/mobile-motion.js`；该文件 re-export 通用辅助函数，`src/pages/mobile-motion.jsx` 作为兼容门面 re-export hooks 和组件。
- `dialogs.jsx`、`pickers.jsx`、`navigation.jsx`、`supplier-summary.jsx` 改为直接导入 runtime 动效实现，不再依赖 pages 动效模块。
- 本轮不修改动效类型、持续时间、缓动曲线、滚动恢复、固定栏避让、页面路由规则或 CSS。
- `tests/mobile.interaction.mjs` 增加页面门面与 runtime 导出一致性检查，并禁止组件目录重新导入 `pages/mobile-motion.jsx`。
- PR #24 最新文档提交 `7b4bff4` 已通过第 66 轮 CI：[run 46585188538](https://github.com/zhouqixing7012/supplier/actions/runs/46585188538)，Playwright 199/199，artifact ID `15455764394`。PR #25 最新提交 `4e918b9` 已通过第 68 轮 CI：[run 46586813055](https://github.com/zhouqixing7012/supplier/actions/runs/46586813055)，生产构建、16 项单测、Playwright 199/199、证据上传及 Vercel Preview 均成功，artifact ID `15457771803`。



## 13. 交互上下文 hooks 归位（2026-12-01）

- 新增 `src/runtime/mobile-interaction-context.js`，承载唯一的 `InteractionContext` 对象及 `useInteraction`、`useDirtyForm`、`useBackLayer` hooks。
- `src/pages/mobile-context.js` 保留兼容 re-export；`src/pages/mobile-interaction.jsx` 的 `InteractionProvider` 改为直接提供 runtime 中同一个 Context，并继续 re-export `useDirtyForm`、`useInteraction`、`useBackLayer`，保持旧页面调用路径。
- `address.jsx`、`dialogs.jsx` 改为直接从中立 runtime 导入 `useDirtyForm`、`useBackLayer`。`rating-workspace.jsx` 也将 `useDirtyForm` 改为 runtime 导入、`createSessionId` 改为从 `attachment-session.js` 导入，并直接从组件库出口使用 `Field`、`SearchBox`，不再依赖 `mobile-interaction.jsx` 或 `mobile-ui.jsx`。
- 保持 `forms`、`layers`、`clean`、`request` 的数据结构和注册/清理语义不变；未保存确认 UI、beforeunload、附件清理、手势识别、系统返回和焦点隔离继续留在页面 Provider/编排层。
- `tests/mobile.interaction.mjs` 增加 Context 对象身份、页面兼容导出和组件依赖边界断言。
- 组件依赖检查对 `catalog.jsx`、`transaction-examples.jsx` 两个组件库预览宿主保留明确例外：它们需要页面级隔离/交互上下文来运行示例；生产组件（包括 `rating-workspace.jsx`）不享有该例外。
- PR #25 最新代码提交通过第 68 轮 CI：[run 46586813055](https://github.com/zhouqixing7012/supplier/actions/runs/46586813055)，Playwright 199/199、0 失败，artifact ID `15457771803`；文档同步提交又通过第 69 轮：[run 46606435916](https://github.com/zhouqixing7012/supplier/actions/runs/46606435916)，Playwright 199/199，artifact ID `15465842870`。PR #26 最新提交通过第 74 轮 CI：[run 46608153209](https://github.com/zhouqixing7012/supplier/actions/runs/46608153209)，生产构建、16 项规则/API 单测、Playwright 199/199、证据上传全部成功，artifact ID `15465884349`；Vercel Preview 部署成功。



## 14. 供应商纯领域规则归位（2026-12-01）

- 新增 `src/domain/mobile-supplier-domain.js`，集中维护供应商类型枚举，以及供应商状态、评分权限、变更/删除/重邀权限、历史供应商邀请资格、列表操作可见性和证件号码展示规则。
- `src/pages/mobile-rules.js` 改为兼容 re-export；`src/pages/mobile-data.js` 从 domain 导入并 re-export `supplierTypes`，保持现有页面与演示样本导入路径不变。
- `supplier-summary.jsx` 直接从 domain 导入 `canSelectSupplierForBatch`、`displayCertificateNumber`、`supplierListActions`，不再依赖 pages。
- `tests/mobile-rules.test.mjs` 直接测试 domain 实现，并验证旧页面出口和页面数据枚举与 domain 的导出/对象一致；移动端架构回归禁止组件目录重新导入 `pages/mobile-rules.js`。
- 不改变状态集合、权限判断、菜单可见性、证件号脱敏规则、页面操作或截图演示数据。
- PR #26 第 74 轮代码验收通过 199/199：[run 46608153209](https://github.com/zhouqixing7012/supplier/actions/runs/46608153209)，artifact ID `15465884349`；文档同步提交第 75 轮也通过 199/199：[run 46609215550](https://github.com/zhouqixing7012/supplier/actions/runs/46609215550)，artifact ID `15467134438`。PR #27 最新代码提交第 77 轮通过：17 项规则/API 单测、Playwright 199/199、0 失败，artifact ID `15468785699`，记录：[run 46610458286](https://github.com/zhouqixing7012/supplier/actions/runs/46610458286)。PR #27 的 Vercel Preview 因 build-rate-limit 被平台限流，尚未部署，需额度恢复后复验。



## 15. 全局移动样式入口归位（2026-12-01）

- 将 `mobile-supplier.css`、`mobile-refinement.css`、`mobile-motion.css` 从 `src/pages/` 迁入 `src/styles/`，保留文件内容、CSS 规则顺序、选择器、动效参数、绝对资源 URL 和 `@import "../components/mobile/tokens.css"` 相对路径。
- `mobile-supplier.jsx` 与组件库预览 `catalog.jsx` 改为分别显式导入三份共享样式。
- 删除 `src/components/mobile/styles.js` 页面 CSS 桥接文件和旧页面目录下的三份 CSS 文件，避免组件目录反向依赖 pages。
- `tests/mobile.interaction.mjs` 增加新旧路径、入口导入和桥接文件移除的静态断言，并禁止组件目录重新导入旧 pages CSS。
- 不调整 CSS 规则、样式作用域、颜色、间距、字体、动效、页面布局或资源文件。
- 本轮 PR #28 的生产构建和完整移动端回归等待 CI；前序 PR #27 代码提交第 77 轮已通过 17 项单测和 199/199 Playwright，artifact ID `15468785699`：[run 46610458286](https://github.com/zhouqixing7012/supplier/actions/runs/46610458286)。PR #27 的 Vercel Preview 仍受 build-rate-limit 限流。

