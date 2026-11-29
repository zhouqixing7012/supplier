# 供应商移动端组件库

运行 `npm run dev`，打开本地站点的 `/#/mobile/components`。也可以从「移动端原型导图 → 组件库」或 PC 工作区账户菜单的「其他功能 → 移动端组件库」进入。分类栏可横向滚动，按类别操作通用控件和供应商业务组件。示例使用独立会话数据，附件文件只在当前页面会话中保留。

业务页面与预览从 [组件入口](../src/components/mobile/index.js) 引用同一份 React 实现。移动端入口统一加载 [样式入口](../src/components/mobile/styles.js)。组件使用普通移动页面的 `.mobile-page` 容器，复用已有字号、颜色、触控区域和动效。现行视觉约定见 [DESIGN.md](../DESIGN.md#当前移动端视觉基线)。

## 组件与常用参数

| 用途 | 组件 | 常用参数与状态 |
| --- | --- | --- |
| 标题、页签、步骤 | `Header`、`Tabs`、`CountTabs`、`Steps` | 标题及返回、关闭操作由页面传入。页签通过 `items`、`active`、`onChange` 管理选中项，支持下划线与胶囊样式、等宽排列和标签目录。数量页签由页面传入标签和对应数量。步骤条由页面传入步骤名、当前索引及展开状态。 |
| 分组和表单 | `Section`、`Row`、`Field`、`Checkbox`、`DateRange` | 分组可折叠。只读信息使用 `Row`。日期区间通过 `DateRange` 传入起止日期。表单传入 `label`、`value` 和 `onChange`，按需配置 `required`、`readOnly`、`multiline`、`error`、`options`、`type="date"`、`onPick` 或键盘类型 `inputMode`。勾选框由页面管理 `checked`、`disabled` 和变更回调。 |
| 搜索、筛选 | `SearchBox`、`FilterButton`、`AppliedFilters`、`FilterSummary` | 搜索词由页面保存。筛选按钮通过 `active` 切换图标。提示栏接收已应用条件数及清除回调，结果区单独接收查询总数和批量操作。 |
| 列表刷新与加载 | `QueryList` | 接收按当前条件排序后的原型数据及条件标识 `queryKey`，向正文提供本次已加载的记录，触底时追加下一页。搜索或筛选栏通过 `header` 传入，下拉只移动栏下方的内容。传入 `view` 时，返回相同查询可恢复已加载范围。 |
| 卡片、状态和空态 | `RecordCollection`、`RecordCard`、`CardActions`、`StatusBadge`、`Empty` | 分组传入标题、数量、空态文字及新增动作。卡片接收标题、状态节点和正文。状态标签支持 `neutral`、`info`、`success`、`warning`、`danger`。搜索无结果使用 `Empty search`。 |
| 批量操作栏 | `BatchActions` | 接收已选数量、可选数量、操作项和可选的全选回调。零选中时置灰操作，选中及执行规则由调用方决定。 |
| 操作栏、弹层、确认 | `Actions`、`Overlay`、`ActionSheet`、`FullscreenPanel`、`Confirm`、`PickerHeading`、`SelectionMark` | 操作项包含 `label`、`onClick`，可指定 `primary`、`secondary`、`muted`、`disabled`。弹层传入 `label`、`onClose`，通过 `sheet` 切换底部面板。动作抽屉通过内容传入可用动作。全屏面板共用标题与返回，保存条件由调用页面处理。删除确认用 `danger`，离开未保存编辑用 `unsaved`。 |
| 选项、日期 | `OptionSheet`、`DateSheet` | 两者都由页面保存选中值并传入 `onChange`、`onClose`。选项可即时生效或通过 `mode="confirm"` 确认，支持搜索和清空。日期使用 `YYYY-MM-DD`，按场景开放长期或清空。 |
| 上传、附件 | `UploadField`、`FileUploadField`、`MultiAttachmentField`、`AttachmentLink`、`AttachmentViewer` | 页面通过 `value`、`onChange` 保存附件标识。同时支持文件和拍照的字段使用 `UploadField` 的 `file-photo` 样式，照片专用字段使用 `imageOnly`。单份附件支持预览、替换和确认移除。多附件接收旧版单值或附件数组，新增和删除后返回数组。上传校验和提交由业务页面处理。 |
| 地址、目录 | `AddressForm`、`ReferencePicker` | 地址读取调用方的省、市、区县目录 `regions`，通过 `sheet` 以半屏形式打开，保留分级搜索、详细地址、旧草稿回显及离开确认。目录支持卡片字段、搜索前空态、即时选择和选中后确认。 |
| 前后值对比 | `ComparisonField` | 调用方传入字段名、当前值、上一值和变更标记。当前值在上，原值在下。银行维护与供应商资料变更共用。 |

页面适配集中在 [mobile-ui.jsx](../src/pages/mobile-ui.jsx)，负责注册步骤、筛选字段名称及原型字段的键盘配置。供应商状态映射与供应商身份卡片由 [supplier-primitives.jsx](../src/components/mobile/supplier-primitives.jsx) 管理，并通过 [supplier.js](../src/components/mobile/supplier.js) 作为业务组件出口；`mobile-ui.jsx` 保留兼容导出，避免改动现有页面调用。

## 表单模块边界

表单展示与业务校验分开维护。[mobile-forms.jsx](../src/pages/mobile-forms.jsx) 负责 `BankFields`、`BankCard`、`BasicFields`、`ContactFields`、`InviteForm`、`PermissionForm` 和 `ReferenceList` 等展示与交互；不同供应商类型的字段定义由 [mobile-form-schema.js](../src/pages/mobile-form-schema.js) 提供，统一通过 `fieldsFor(type)` 读取；银行账户、基本资料、联系人、邀请和注册校验由 [mobile-form-rules.js](../src/pages/mobile-form-rules.js) 提供。页面和控制器应直接从 schema/rules 模块导入字段定义与纯校验函数，不再把这些规则当作表单 UI 的内部实现。为兼容已有调用，`mobile-forms.jsx` 暂时保留对应的兼容导出。

## 页面控制器边界

移动端页面入口 [mobile-supplier.jsx](../src/pages/mobile-supplier.jsx) 负责路由场景编排和跨页面流程协调。供应商查询与我的邀请共用的搜索、筛选、批量选择、权限派生、导出和列表跳转状态由 [mobile-supplier-list-controller.jsx](../src/pages/mobile-supplier-list-controller.jsx) 管理；控制器通过管理 API 读取数据，将结果和回调交给列表及通用交互组件渲染。供应商操作权限仍集中在 `mobile-rules.js`，不要在控制器中复制业务规则。

供应商注册与资料变更流程由 [mobile-supplier-registration-controller.jsx](../src/pages/mobile-supplier-registration-controller.jsx) 管理，包含基本资料、联系人和银行草稿、注册步骤、字段校验、草稿保存、提交及变更预览前的校验。页面继续负责表单组件、地址和银行选择面板，以及门户账号注册界面的组合；字段结构由 `mobile-form-schema.js` 提供，纯校验逻辑由 `mobile-form-rules.js` 提供，供应商可变更权限仍复用 `mobile-edit-rules.js` 与 `mobile-rules.js` 中的既有规则。

供应商邀请与重新邀请、重复供应商确认、历史供应商邀请链接、历史账号注册，以及单条和批量邀请人变更由 [mobile-supplier-invitation-controller.jsx](../src/pages/mobile-supplier-invitation-controller.jsx) 管理。页面保留邀请表单和人员选择层的展示；控制器复用管理 API 与既有供应商状态权限规则，并协调成功后的列表返回、提示和批量选择清理。

供应商详情相关的权限草稿与提交、资料变更审批演示，以及评分新增、编辑、只读查看和返回路径由 [mobile-supplier-detail-controller.jsx](../src/pages/mobile-supplier-detail-controller.jsx) 管理。`SupplierDetail`、`Approval`、`PermissionForm` 和 `RatingEditor` 继续负责展示与表单交互；权限校验和评分维度规则仍复用既有管理 API 与业务模块，不在控制器中复制。

现有供应商银行账户维护与变更流程由 [mobile-supplier-bank-controller.jsx](../src/pages/mobile-supplier-bank-controller.jsx) 管理，包含银行草稿、账户新增编辑删除、基本账户删除限制、字段校验、变更提交、返回确认和编辑表单保护。`BankFields`、`BankChangeCard` 继续负责表单与卡片展示；注册流程中的银行资料仍由注册控制器管理，并复用银行字段及目录规则。

协同门户登录、账号密码校验、图形验证码切换、注册邮箱验证、验证码倒计时和演示密码重置由 [mobile-supplier-portal-auth-controller.jsx](../src/pages/mobile-supplier-portal-auth-controller.jsx) 管理。页面继续负责登录表单展示与场景返回；登录后的供应商资料编辑、账户安全表单及采购工作区仍由 `mobile-portal.jsx` 和对应业务组件负责，避免将不同流程混入同一个控制器。

## 供应商业务组件

业务组件通过 [supplier.js](../src/components/mobile/supplier.js) 引用，预览复用原型页面中的实现。字段、审批和账户处理规则继续由各业务模块维护。

| 预览分组 | 已接入的组件 | 原型复用场景 |
| --- | --- | --- |
| 供应商列表 | `SupplierSummary` | 接收供应商 `s`、`mine`、`batch`、`checked`、`setChecked` 及操作回调；查询与我的邀请共用，保留状态驱动的操作权限、批量选择和长按复制。操作可见性由 `mobile-rules.js` 决定。 |
| 供应商详情 | `SupplierDetail`、`SupplierIdentityCard`、`StatusTag`、`BasicFields`、`ContactFields`、`QualificationInfo` | `SupplierDetail` 独立维护于 `mobile-supplier-detail.jsx`；`SupplierIdentityCard` 与 `StatusTag` 由 `supplier-primitives.jsx` 提供，按注册、基本资料、联系人、银行、权限、财务 OU、黑名单、审批和评分拆分页签内容；保留个人供应商页签规则及左右滑动切换 |
| 供应商资料 | `BankCard`、`BankFields`、`PermissionCard`、`PermissionForm` | 注册、银行账户维护、权限回看与编辑 |
| 审批与预览 | `Approval`、`ChangeComparison`、`RegistrationPreview`、`AccountSecurityForm` | `Approval` 独立维护于 `src/pages/mobile-approval-view.jsx`；资料变更、审批、注册预览及门户修改密码或邮箱复用对应业务组件 |
| 评分 | `RatingWorkspace`、`RatingEditor`、`FilterView` | 可切换状态、搜索和筛选，填写整星或半星、取消未保存修改，并查看只读评分。 |
| 采购明细 | `QuoteRateField`、`PricingLineEditor` | 可操作询价资料的税率回填、报价附件与单条保存，以及价税拆分计算。 |
| 批量操作 | `BatchActions`、`Checkbox`、`Confirm` | 可比较未选、单选、混选和全选，验证批量删除与变更邀请人的条件。 |

附件分组可操作营业执照、开户证明、普通文件及报价附件。采购和评分的整页业务流程可在原型导图查看。

## 在移动页面中复用

```jsx
import { Field, Section } from '../components/mobile/index.js';

<Section title="联系信息">
  <Field label="联系邮箱" type="email" inputMode="email" autoComplete="email"
    required value={email} onChange={setEmail} error={emailError} />
</Section>
```

复用弹层或附件时，接入现有移动入口的 `InteractionProvider` 和 `usePageIsolation`，获得返回层登记、弹层背景隔离及附件会话清理。需要改颜色或交互时，在组件目录修改通用实现，并使用当前移动端样式变量。现有公共样式按基础、普通移动端样式、动效的顺序加载，历史截图场景仍使用自身样式覆盖。

新增或调整组件时，同步更新 [通用控件示例](../src/components/mobile/catalog.jsx) 或对应的[资料与审批示例](../src/components/mobile/supplier-examples.jsx)、[评分与办理示例](../src/components/mobile/transaction-examples.jsx)，并同步本页。扩展前确认已有组件的参数能否表达需求。修改公共组件后，验证示例和实际使用页面，涉及弹层时覆盖打开、取消、确认以及退出后的状态。


## 业务卡片样式边界

业务卡片共用 `.m-business-card` 外壳，集中维护基础边框、圆角、背景、裁切和卡片间距。每张卡片再使用一个准确的业务修饰类：银行账户使用 `.m-bank-card`，供应商权限使用 `.m-permission-card`，评分记录使用 `.m-rating-card`。不要把 `.m-bank-card` 当作通用卡片选择器。

通用交互、动效和复核定位使用 `.m-business-card`；需要区分业务对象时使用对应修饰类。评分记录的直接标题样式限定在 `.m-rating-card > h3`，银行账户和权限卡片继续使用 `.m-record-heading`。卡片的字段、操作和权限仍由各自业务组件及规则模块负责。
