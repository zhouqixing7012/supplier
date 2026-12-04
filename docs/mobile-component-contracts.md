# 移动端组件变体与状态契约

> 本文是对当前源码行为的盘点与约定，不是给所有组件增加新能力。未明确列出的状态或参数，不应通过传入未知 prop 来假定组件已经支持。业务页面、组件示例和规则模块仍以实际源码为准。

## 1. 先区分三个概念

| 概念 | 含义 | 在本项目中的例子 | 应该放在哪里 |
| --- | --- | --- | --- |
| 变体 Variant | 使用组件前确定的配置，决定稳定的展示或交互模式 | `Tabs.variant="pill"`、`Field.layout="stacked"`、`OptionSheet.mode="confirm"` | 组件参数 |
| 状态 State | 组件运行过程中发生的变化 | 打开/关闭、选中、展开、校验失败、加载中、只读 | 组件内部状态，或由调用方控制 |
| 业务取值 Value | 由业务数据决定的内容或语义 | 供应商状态、评分状态、权限变更类型、审批结果 | 业务数据与领域适配层 |

**不要把业务取值做成组件变体。** 例如，供应商的「已审批」「注册驳回」应该由 `StatusTag` 映射成 `StatusBadge` 的语义色，而不是给 `StatusBadge` 增加供应商专属变体。

## 2. 通用组件契约

下表按当前组件实现整理。它描述现有能力和状态归属，不代表每个组件都需要实现所有理论状态。

| 组件 | 变体 / 配置 | 当前运行状态 | 状态与业务边界 |
| --- | --- | --- | --- |
| `Section` | `collapsible`、`defaultOpen`、`className` | 展开、收起 | 展开状态由组件内部维护；`collapsible=false` 时不提供折叠交互 |
| `Row` | `compact`、`label` | 普通、紧凑布局 | 只负责字段展示，不负责编辑 |
| `RecordCollection` | `title`、`count`、`emptyText`、`onAdd`、`showTitle` | 空集合、有记录、可新增 | `count` 决定展示空态还是 children；新增动作由调用方提供 |
| `RecordCard` | `title`、`status`、`motionKey` | 内容展示、可带状态节点 | 状态节点由调用方映射；不内置业务状态判断 |
| `BusinessCard` / `BusinessCardBody` | `className`、`motionKey`、`change`、额外 `data-*` 属性 | 普通卡片、带动效标识、带变更标记 | 只提供卡片外壳和内容容器；不负责字段、权限或业务操作 |
| `CardActions` | `split` | 普通排列、首项靠左 | `split` 只控制位置，不改变首项字重或主次层级；危险和禁用由子按钮表达 |
| `Actions` | `flat`、`className`、`items` | 普通、主次、弱化、禁用 | 操作项可提供 `primary`、`secondary`、`muted`、`disabled`；动作及可用性由调用方决定 |
| `Field` | `type`、`layout`、`multiline`、`options`、`onPick`、`selectionMode`、`searchable`、`readOnly`、`required`、`error`、`allowClearDate` | 默认输入、只读、校验错误、选项面板打开、日期面板打开、说明打开、密码显隐 | `value` 和 `onChange` 由调用方控制；组件内部管理面板、密码显隐和校验反馈 |
| `Checkbox` | 无外观变体参数 | 未选、已选、禁用 | `checked`、`disabled` 由调用方控制 |
| `DateRange` | `startLabel`、`endLabel` | 起止日期、结束日期校验错误 | 日期值由调用方控制；`endError` 传给结束日期字段 |
| `Tabs` | `variant="line" / "pill"`、`stretch`、`showDirectory` | 当前页签、标签目录打开 | 当前项由 `active` 和 `onChange` 控制；目录开关由组件内部管理 |
| `CountTabs` | 标签和数量列表 | 当前状态筛选项 | 当前项由调用方控制；数量来自业务查询结果 |
| `Steps` | `collapsible` | 已完成、当前步骤、待填写；可展开/收起 | 步骤状态由 `active` 推导；折叠模式的 `expanded` 由调用方控制 |
| `StatusBadge` | `tone="neutral" / "info" / "success" / "warning" / "danger"` | 不同语义色展示 | 只展示 tone，不认识供应商、审批等业务状态 |
| `StatusTag` | `value` | 业务状态映射 | 供应商状态到 tone 的映射集中在 `supplier-primitives.jsx` |
| `Empty` | `variant`、`search`、`illustration` | 普通空态、搜索无结果、插画空态 | 文案由调用方传入；搜索空态不等同于无数据空态 |
| `Overlay` | `sheet`、`label` | 已挂载打开、关闭退出 | 是否打开由挂载/卸载决定；组件负责焦点管理、Escape 关闭、背景滚动锁定和返回层登记 |
| `Confirm` | `danger`、`unsaved`、标题和按钮文案 | 普通确认、危险确认、未保存离开确认 | 确认/取消回调由调用方提供；`unsaved` 会切换离开确认的按钮语义与排列 |
| `OptionSheet` | `mode="immediate" / "confirm"`、`searchable`、`clearable` | 搜索中、无匹配、即时选中、暂存选中 | 即时模式选择后立即提交；确认模式先暂存，点击确认后再提交 |
| `DateSheet` | `allowLong`、`allowClear` | 滚轮选日期、确认、取消、长期、清空 | 选择过程由组件维护；确认或快捷操作时才调用 `onChange` |
| `ReferencePicker` | `mode="immediate" / "confirm"`、搜索文案、空态文案 | 搜索中、无结果、已选、待确认 | 即时模式直接回调；确认模式维护 pending 值，确认后回调 |
| `AddressForm` | `sheet`、`startRegion`、`title` | 省/市/区三级选择、搜索、无结果、详细地址未完成、离开保护 | 地区目录由调用方传入；选择层级和草稿由组件维护；最终值由 `onConfirm` 返回 |
| `UploadField` | `variant="compact" / "file-photo"`、`imageOnly`、`required` | 空附件、已上传、校验错误、说明打开、预览打开、移除确认 | 附件值由调用方保存；错误、预览和移除确认由组件维护 |
| `FileUploadField` / `MultiAttachmentField` | 单附件或多附件数据结构 | 空、已添加、预览、移除确认 | 多附件支持旧单值或数组输入，变更后回传数组 |
| `AttachmentViewer` | `title` | 不可用、读取中、读取失败、已打开预览 | 附件读取状态由组件维护；文件下载能力来自附件 API |
| `FilterView` | `rating`、`mine`、`listMine`、`initial`、`supplierStates`、`supplierTypes`、`supplierIndustries`、`onApply` | 供应商筛选、评分筛选、日期范围校验、重置与应用 | 表单本地维护筛选草稿；枚举数据由页面传入，应用结果通过 `onApply(data)` 返回 |
| `QueryList` | `enabled`、`queryKey`、`view` | 下拉刷新、刷新中、加载更多、已加载全部 | 组件只管理本地列表分页与刷新反馈；筛选后的数据和请求错误由调用方处理 |
| `SearchBox` / `FilterButton` | 搜索文案、`active` | 搜索输入、筛选已应用 | 搜索值由调用方控制；筛选是否激活由调用方传入 |
| `AppliedFilters` / `FilterSummary` | 已应用条件数、结果数和文案 | 有筛选、无筛选、有结果 | 仅展示调用方传入的计数，不保存筛选条件 |

## 3. 业务组件契约

业务组件可以理解业务对象，但不应把业务规则反向塞入基础组件。

| 组件 | 变体 / 配置 | 当前状态 | 业务边界 |
| --- | --- | --- | --- |
| `SupplierSummary` | `mine`、`batch`、`historical` | 查询/我的邀请字段差异、批量选择、更多菜单打开、长按复制反馈、历史截图展示 | 操作权限由 `supplierListActions()` 派生；历史截图模式由页面显式传入，不依赖全局路由 |
| `ChangeTag` | `value` | 删除危险态、修改/变更警示态、其他变更提示态 | 在 `supplier-primitives.jsx` 将业务变更文案映射为 `StatusBadge` 语义色，只负责展示，不处理变更流程 |
| `BankCard` | `showProof`、`changeLabel`、`status`、`renderField` | 正常展示、变更标记、删除受限提示 | 账户字段由银行业务提供；编辑和删除回调由控制器提供；受限删除的确认提示由组件维护 |
| `BankChangeCard` | 变更记录及银行字段对比 | 新增、修改、删除对比；受限删除提示 | 复用 `BusinessCard` 外壳，但保留专用对比内容结构 |
| `PermissionCard` | `data`、`onEdit`、`onDelete` | 普通、变更中、可编辑入口、可删除入口 | 实现在 `components/mobile/supplier-permission-card.jsx`；卡片只展示权限数据和操作入口，变更标签由 `ChangeTag` 映射；权限草稿及提交由详情控制器负责 |
| `RatingList` | `entries`、`onOpen`、`onEdit`、`canEditRecord` | 已评分、未评分、空列表；本人可修改入口由调用方回调控制 | 只负责评分记录卡片展示，不读取当前用户或导入权限规则；业务页面通过 `canEditRecord(record)` 注入是否显示「修改评分」 |
| `RatingWorkspace` | `mine`、`historical`、`filters`、`savedView`、`listView` | 搜索、状态筛选、已评分/未评分、历史只读列表 | 查询数据由调用方或查询函数提供；关键词和状态视图由工作台维护 |
| `RatingEditor` | `readOnly` | 编辑、只读、校验错误、切换评分类型待确认 | 评分草稿和评分维度由编辑器维护；提交由调用方处理 |
| `AccountSecurityForm` | `kind`、`email`、`step`、`data`、`errors`、`countdown`、`onChange(key, value)`、`onSendCode`、`onSubmit`、`onCancel` | 原邮箱验证、新邮箱设置、密码修改、错误提示、验证码倒计时 | 受控展示表单；页面 Controller 管理验证码、原邮箱核对、密码校验、API 和未保存保护 |
| `Approval` | `populated`、`history`、`showSupplier`、`compare`、`actions` | 有/无当前审批节点、有/无审批历史、显示/隐藏供应商信息 | 审批节点与历史记录来自业务数据；操作入口由调用方传入 |
| `QuoteRateField` | `value`、`onChange` | 税率输入、内联布局 | 受控字段；值与业务校验由调用方管理 |
| `PricingLineEditor` | `draft`、`quote`、`summaryFields`、`editFields`、`calculationError`、`saving`、`onChange`、`onSave`、`onBack`、`onPreview`、`children` | 编辑报价、编辑价税、计算错误、保存中、附件预览 | 受控展示面板；草稿、税额计算、校验、保存、未保存保护和系统返回由页面 `usePricingLineEditorController` 管理 |
| `PortalPricingDetail` | `quote`、记录数据和映射参数 | 待读取、读取失败、只读、可编辑、报价过期、提交中 | 是否可编辑由记录状态决定；页面/控制器协调 API、草稿和提交 |

## 4. 状态归属规则

1. **受控状态归调用方。** 例如 `Field.value`、`Checkbox.checked`、`Tabs.active`、`CountTabs.active`、`Steps.expanded` 和日期区间值。组件只通过回调报告变化。
2. **纯 UI 状态归组件。** 例如弹层开关、密码显隐、选项搜索词、待确认选择、上传预览、删除确认和列表刷新动画。
3. **业务草稿与流程状态归页面或 Controller。** 例如供应商权限草稿、银行变更、注册步骤、评分提交、审批入口和页面返回路径。
4. **业务语义映射归领域适配层。** 例如供应商状态颜色映射由 `StatusTag` 负责，操作权限由 `mobile-rules.js` 负责；不要让 `StatusBadge` 或 `BusinessCard` 判断业务含义。
5. **组件变体必须表达稳定差异。** 不要为每个业务状态增加一个组件变体，也不要把临时的打开/关闭状态做成多个组件。
6. **修改必须同步三处。** 调整组件参数或状态时，至少同步组件实现、对应组件示例和本契约文档；涉及交互的改动还要补充自动化回归检查。

## 5. 当前明确的能力缺口与注意事项

- `Field` 当前支持 `readOnly`，但没有 `disabled` prop；`UploadField` 也没有通用禁用参数。不要把 `disabled` 传给这两个组件并假定它会生效。若业务需要禁用态，应先明确语义、视觉和交互，再单独扩展并补测试。
- `Tabs` 当前没有单项禁用配置；如果未来需要不可访问的页签，应先定义键盘、点击和视觉规则，不要只加 CSS。
- `QueryList` 的刷新反馈是本地原型交互，不是完整网络请求状态机；远程加载失败、接口重试和服务端分页应由数据层/调用页面定义。
- `CardActions.split` 只影响布局，不表示第一个按钮更重要；当前卡片操作统一使用 14px、500 字重和至少 44px 触控高度，危险操作通过 `m-action-danger` 表达。
- `StatusBadge`、`BusinessCard`、`RecordCard` 等基础组件不应直接依赖供应商状态、审批状态或具体权限规则。

## 6. 示例与源码入口

- 通用控件：[`catalog.jsx`](../src/components/mobile/catalog.jsx)
- 供应商资料与审批：[`supplier-examples.jsx`](../src/components/mobile/supplier-examples.jsx)
- 评分与采购：[`transaction-examples.jsx`](../src/components/mobile/transaction-examples.jsx)
- 通用组件出口：[`index.js`](../src/components/mobile/index.js)
- 供应商业务组件出口：[`supplier.js`](../src/components/mobile/supplier.js)

本表以这些组件当前的公开函数参数、条件分支和页面调用为依据。新增变体时先检查现有参数是否足够；新增状态时先确认状态所有者，再决定放在组件内部、页面控制器还是领域适配层。
