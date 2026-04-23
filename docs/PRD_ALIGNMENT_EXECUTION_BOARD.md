# PRD 对齐执行看板

## 目标

- 按 `docs/PRD_PAGE_LAYOUT_INTERACTION_SPEC.md` 和各模块验收文档持续核对系统实现。
- 优先修复“前后端未打通、接口仍是假返回、页面仍是半成品”的高风险差异。
- 任何修复都要求同时检查：
  - 激活中的真实页面
  - 对应后端接口和权限链路
  - 仓库内仍可能被误用的 legacy fake frontend / 原型残留

## 巡检节奏

1. 运行 `npm run audit:prd`，先抓 mock / stub / legacy 残留。
2. 对照以下基线文档，确认本轮处理的是哪个一级模块：
   - `docs/SYSTEM_MANAGEMENT_ACCEPTANCE.md`
   - `docs/MASTER_DATA_ACCEPTANCE.md`
   - `docs/BUSINESS_OPERATIONS_ACCEPTANCE.md`
   - `docs/WAREHOUSE_MANAGEMENT_ACCEPTANCE.md`
   - `docs/REPORT_CENTER_ACCEPTANCE.md`
3. 只要发现前端行为和后端真实能力不一致，就优先补真实链路，不接受“前端本地拼一个假结果”的临时方案。
4. 每轮至少完成一条端到端闭环：
   - 差异定位
   - 前端修复
   - 后端修复
   - 构建或语法校验
   - 更新本看板

## 当前基线

| 一级模块 | 现有基线文档 | 当前状态 |
| --- | --- | --- |
| 系统管理 | `docs/SYSTEM_MANAGEMENT_ACCEPTANCE.md` | 已有一轮对齐，仍需继续排查 legacy 组件和错误提示收口 |
| 主数据管理 | `docs/MASTER_DATA_ACCEPTANCE.md` | 已有一轮对齐，仍需继续收口打印/导入等工具链路 |
| 业务作业 | `docs/BUSINESS_OPERATIONS_ACCEPTANCE.md` | 已有一轮对齐，但打印预览仍存在 mock 返回残留 |
| 库房管理 | `docs/WAREHOUSE_MANAGEMENT_ACCEPTANCE.md` | 已有一轮对齐，后续继续抽查权限和批量能力 |
| 报表中心 | `docs/REPORT_CENTER_ACCEPTANCE.md` | 预览链路较完整，可作为其他模块的预览参考实现 |

## 本轮处理

### 已确认问题

1. `backend/src/services/businessService.js`
   - 业务单据打印接口曾返回 `/mock-preview/...`。
   - 本轮已改成真实预览对象，不再依赖 mock 地址。
2. `frontend/src/components/UserFormModal.vue`
   - 旧组件未接主流程，但保留了英文原型文案和简化字段。
   - 本轮已删除，避免继续误接半成品前端。
3. `frontend/src/pages/OperationsPage.vue`
   - 打印预览主体原先主要由前端本地拼接。
   - 本轮已改成优先消费后端真实预览内容，保留旧结构作为兜底。

### 本轮目标

- 已完成：建立可复跑的巡检脚本。
- 已完成：修复业务作业打印 mock 返回。
- 已完成：清理一个已确认的 legacy fake frontend。

## 下一轮候选

1. 主数据管理打印预览从“只提示成功”升级为真实预览面板。
2. 继续清理未接主流程的原型组件或遗留英文文案。
3. 对照 `docs/PRD_FRONTEND_MENU_STRUCTURE.md` 继续抽查菜单、路由和页面承载是否完全对齐。
