# 移动端页面组件复用审计

> 本报告基于 PR #14～#16 所在的连续工作分支，对代表性移动端业务页面的实际 JSX 调用进行只读核对。检查重点是页面是否真正复用公共组件，而不是组件是否仅出现在组件库展示页。本文不代表对仓库所有页面、所有历史截图状态和所有 CSS 选择器完成了穷举。

## 1. 审计范围与判断标准

本轮检查的主要文件：

- `src/pages/mobile-supplier.jsx`：供应商查询、邀请、详情跳转、注册及协同门户入口编排。
- `src/pages/mobile-supplier-detail.jsx`：供应商详情页签、评分记录和权限卡片。
- `src/pages/mobile-forms.jsx`：供应商基本信息、联系人、银行和权限表单。
- `src/pages/mobile-workflows.jsx`：评分工作台、评分编辑及评分运维记录。
- `src/pages/mobile-bank-change-view.jsx`：银行变更对比。
- `src/pages/mobile-approval-view.jsx`：审批进度和审批历史。
- `src/pages/mobile-portal.jsx`：门户工作台、资料维护、旅行单据上传和账户设置。
- `src/pages/mobile-portal-pricing.jsx`：询价与采购订单详情。
- `src/pages/mobile-views.jsx`：筛选视图适配。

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
| `RatingList` 的修改入口存在人员字段判断 | `mobile-supplier-detail.jsx` | 核实这是演示条件还是业务权限；若为真实规则，迁入领域规则层，不要成为评分卡片变体 | 中 |
| `SupplierSummary` 历史模式从路由读取 | `supplier-summary.jsx` | 当前保留兼容；若未来需要跨页面独立预览，再考虑显式传入历史模式 | 低 |
| 门户旅行上传组件仅在门户流程内使用 | `mobile-portal.jsx` | 保持本地业务组件；跨页面复用出现后再提升 | 低 |
| 询价 / 订单摘要结构相似 | `mobile-portal-pricing.jsx` | 先维持当前组合，不为单一页面提前抽象 | 低 |
| `Field`、`UploadField` 没有通用 `disabled` 参数 | [组件状态契约](./mobile-component-contracts.md) | 有真实禁用场景时单独设计 API、视觉和测试，不要传入未知属性 | 中 |

## 5. 本轮结论

1. 组件库中的核心组件已经进入真实业务页面，并非只有展示页在使用。
2. 供应商列表、业务卡片、记录卡片、审批、评分、银行和权限等主要复用边界已经建立。
3. 目前看到的多数原生 JSX 都有清晰的页面或业务职责，不应仅凭 DOM 标签相似就继续抽象。
4. 当前最值得治理的是业务规则边界和少数历史模式，而不是再增加大量基础组件。
5. 下一轮应优先验证公共组件的实际页面行为和自动化测试，而不是为了减少 JSX 行数继续拆分。

**本轮审计没有修改业务代码。** 组件复用的判断以实际页面调用为准，组件展示页仅用于辅助验证；后续新增页面应先查找本审计中已确认的组件，再决定是否创建新实现。
