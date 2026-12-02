# 供应商项目协作与交付

## 开工前

- 先确认当前分支、目标 PR 和依赖关系，再阅读 ARCHITECTURE.md、CONTEXT.md、PRODUCT.md、DESIGN.md 及任务相关 PRD。
- AI 辅助开发、组件化和测试排查必须遵循 [开发手册](docs/ai-assisted-development-playbook.md)。
- 以用户最新明确要求、现行业务 PRD、DESIGN.md 和实际源码为依据。测试、截图或旧对话与现行规则冲突时，先核实，不得静默猜测。
- 修改前确认真实页面入口、按钮文案、状态和 CSS 作用范围；不要为了测试通过而改变已定义的业务流程。

## 改动与验证

- 保持通用组件、业务组件、Schema、Rules、Controller 和页面编排的职责边界。
- 不得新增组件实现对 `src/pages/` 的页面组件、Controller、交互上下文或页面 UI adapter 的反向依赖；需要共享能力时优先通过 props/slot 注入，或迁移到不依赖 pages 的中立 runtime/domain 模块。历史组件曾使用的 `useDirtyForm`、`useBackLayer` 已迁入中立 runtime；不得重新引入页面层反向依赖。
- 组件共享运行时适配（资源路径、嵌入实例存储及运行环境识别）放在 `src/runtime/` 等中立模块；`src/pages/` 只保留必要的兼容 re-export，组件实现必须直接依赖中立模块。
- 通用动效 hooks、组件和滚动辅助放在 `src/runtime/mobile-motion.*`；页面专属的路由方向规则留在 `src/pages/`，组件不得反向导入页面动效模块。
- `InteractionContext`、`useInteraction`、`useDirtyForm`、`useBackLayer` 放在 `src/runtime/mobile-interaction-context.js`；页面级 Provider、未保存确认 UI、系统返回协调和手势编排留在 `src/pages/mobile-interaction.jsx`，组件直接依赖 runtime。
- 可跨页面复用的供应商状态、权限、列表操作等纯领域规则放在 `src/domain/`；`src/pages/` 可保留兼容 re-export，组件必须直接依赖 domain，不能从页面模块反向导入规则。
- 页面级全局移动端样式集中放在 `src/styles/`，由页面入口和组件库预览宿主显式导入；组件目录不得保留反向导入 `src/pages/*.css` 的样式桥接文件。真正组件专属的样式继续与组件实现共置。
- 公共组件改动时，按影响同步组件示例、组件库文档、状态契约、真实业务页面和自动化测试。
- 涉及原型的改动，至少执行生产构建和相关移动端交互回归；检查失败截图、浏览器错误及结构化结果。
- 组件/样式改动必须核对 DESIGN.md，并检查历史 CSS 选择器是否会因新增类名而被意外激活。
- 完成改动和相关验证后，将提交推送到 GitHub，并在 PR 中记录范围、验证结果和证据链接。
- 涉及原型的改动，推送后跟踪对应提交的 Vercel 构建与部署，确认成功后再报告交付完成。发现失败时，排查并处理可恢复的问题；仍有阻塞时说明具体原因和当前状态。

## PR 与合并

- GitHub 显示 mergeable 不等于代码审查通过；Draft PR 不得视为已验收。
- 依赖 PR 按 base/head 关系和拓扑顺序审查、验证与合并；每次合并后核对后续 PR 的目标分支。
- 未经用户明确授权，不自动合并整条 PR 链，也不擅自改变 main。
- 合并后在 main 重新执行生产构建和完整移动端回归。
