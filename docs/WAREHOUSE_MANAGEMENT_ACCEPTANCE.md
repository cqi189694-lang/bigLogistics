# 库房管理验收记录

## 范围

本轮仅对 `库房管理` 一级模块逐项对齐 PRD，覆盖以下二级模块：

1. 库房总览
2. 月结管理
3. 一键核查
4. 库存预警

## 验收结论

| 模块 | 本轮处理结果 |
|---|---|
| 库房总览 | 保留查询区、库房列表与批量暂封 / 解封、批量库存上下限设置，并补上前端入口权限收口 |
| 月结管理 | 已补“取消操作”、管理员反月结限制，并继续接入月结 / 暂封对业务单据的后端锁控 |
| 一键核查 | 保留核查条件、异常结果列表、处理建议、核查报告导出与异常业务跳转处理，并补上按指定库房过滤异常业务 |
| 库存预警 | 补上处理说明、批量处理、批量删除记录、批量删除配置、物资列表式配置页，并将预警库存口径从纯期初数扩展到库房流转单据 |

## 缺失项

- `库房管理整体` 缺少前端路由权限闭环。原实现虽有独立菜单，但 `App` 未按 `sys:data:warehouse:wh01` 对库房管理路由做入口收口。
- `月结管理` 缺少 PRD 页面底部要求的 `取消操作` 入口，原页面只有执行操作按钮。
- `库存预警` 缺少 PRD 明确要求的批量处理和批量删除记录能力，原页面仅支持单条“标记已处理”。
- `库存预警处理` 缺少处理说明输入，原实现把处理备注写死为固定文本，无法形成可追溯的处置记录。

## 偏差项

- PRD 要求 `反月结仅管理员可执行`，原实现前后端都未限制普通账号执行该操作。
- PRD 要求预警配置页支持批量删除配置，原实现仅保留单条删除入口。
- PRD 要求点击异常业务可跳转对应单据页处理，原实现已有跳转能力，但未与本轮新增的库房管理验收结果统一归档。

## 本轮修正

- 为 `/warehouse/overview`、`/warehouse/monthly-closing`、`/warehouse/audit`、`/warehouse/inventory-alerts` 补齐前端权限映射，避免无权限账号继续看到库房管理入口。
- 月结页面新增 `取消操作` 按钮，并在前后端同时限制 `反月结` 为管理员能力：
  - 前端禁用普通账号的 `反月结` 选项并提示能力边界
  - 后端 `runMonthlyAction` 增加超级管理员校验，兜底拒绝越权执行
- 库存预警列表增加多选能力，支持：
  - 批量处理，并要求填写处理说明
  - 单条删除记录
  - 批量删除记录
- 预警配置表增加勾选与批量删除能力，和 PRD 的“批量配置 / 批量删除”操作区对齐。
- 预警与配置批量操作执行后，会同步清理前端选中状态，避免出现已删除数据仍残留在选区中的交互偏差。

## 2026-04-27 继续修正

- 后端业务单据新增 / 修改 / 删除 / 提交 / 审批前统一校验库房状态：
  - 已暂封库房禁止继续处理对应库房业务单据
  - 已预月结月份禁止继续修改对应月份业务
  - 已正式月结月份禁止继续处理对应月份业务
- 月结动作继续收紧：
  - 同月重复预月结、重复正式月结会被拒绝
  - 反月结必须针对最近一次正式月结月份
  - 反月结前会检查该月之后是否已有后续库房业务
  - 暂封 / 解除暂封增加状态校验，避免重复暂封或无效解封
- 一键核查按 `warehouseCode` 收口，不再把指定库房核查等同于全局核查。
- 库存预警扫描的当前库存不再只读取期初库存，已纳入出库、退货、报损、报溢、盘点差异等带库房字段的流转数据。
- 出库单前端和后端补齐 `warehouseCode`，用于支撑库房锁控与指定库房核查。

## 2026-04-27 下一轮修正

- 一级库入库补齐 `warehouseCode`，入库单可归属具体库房。
- 库房业务锁控继续覆盖一级库入库：
  - 暂封库房禁止新增 / 修改 / 删除 / 提交 / 审批入库单
  - 已预月结或已正式月结月份禁止继续处理对应库房入库单
- 一键核查指定库房时纳入该库房入库单。
- 库存预警当前库存计算纳入已审核入库数量，补齐上一轮“入库缺库房字段导致无法参与库房维度计算”的残留。

## 2026-04-27 闭环修正

- 月结状态机补齐 `cancelPreClose`：
  - 仅当指定库房 / 月份的最新成功月结动作为 `preClose` 时允许取消预月结。
  - 取消后将原预月结记录状态更新为 `cancelled`，新增 `cancelPreClose` 成功日志，并把库房状态恢复为 `normal`。
  - 业务单据锁控识别 `cancelPreClose`，取消后不再继续拦截对应月份业务。
- 一键核查扩展为“未完成业务 + 数据质量异常”两类：
  - 指定库房时校验库房有效性。
  - 检查单据缺少明细、明细物资或数量异常、库存预警上下限配置异常。
  - 无业务数据时生成可追溯核查报告，并提示“选定范围暂无业务数据”。
- 月结报表改为真实文件链路：
  - 月结 / 预月结 / 取消预月结 / 反月结 / 暂封 / 解封都会生成 JSON 报表文件。
  - 文件保存到 `backend/data/generated-reports/warehouse-monthly`。
  - 前端月结报表预览弹窗新增“下载报表文件”，后端新增 `/business/monthly-records/:id/report`。
  - 历史记录若只有旧占位 `reportUrl`，下载时会按记录内容补生成真实文件。
- 库存预警补齐自动扫描与通知记录：
  - 新增 `stockWarningScanJob` 后台任务，默认每 30 分钟扫描一次。
  - 支持 `STOCK_WARNING_SCAN_ENABLED=false` 关闭，支持 `STOCK_WARNING_SCAN_INTERVAL_MINUTES` 调整间隔。
  - 触发新预警或预警类型变化时写入 `stockWarningNotify` 操作日志，作为系统通知记录链路。
- 库房管理权限从单一 `sys:data:warehouse:wh01` 拆分为：
  - `sys:warehouse:overview:view`
  - `sys:warehouse:monthly:view`
  - `sys:warehouse:monthly:manage`
  - `sys:warehouse:monthly:reverse`
  - `sys:warehouse:audit:view`
  - `sys:warehouse:audit:run`
  - `sys:warehouse:warning:view`
  - `sys:warehouse:warning:config`
  - `sys:warehouse:warning:scan`
  - `sys:warehouse:warning:handle`

## 2026-04-27 细节对齐修正

- 一键核查结果区恢复 PRD 要求的 `处理建议` 展示，核查类型从内部枚举 `one-click-check` 改为中文 `一键核查`。
- 反月结时不再只新增 `reverse` 记录：
  - 原正式月结记录状态更新为 `reversed`。
  - 原正式月结记录的 `report_url` 清空。
  - 原正式月结 JSON 报表文件从 `backend/data/generated-reports/warehouse-monthly` 删除。
  - 反月结本身仍生成独立操作记录，保留审计链路。
- 预警配置页调整为 PRD 的“物资查询区 + 物资列表”形态，列表展示物资编码、名称、当前库存、现有上下限、库房和操作按钮。
- 预警列表补齐 `预警 ID` 与 `物资名称`，导出预警报告同步带出对应字段。
- 库存预警通知新增 `t_system_notification` 系统通知落库：
  - 新预警或预警类型变化时写入系统通知。
  - 通知仍保留 `stockWarningNotify` 操作日志，便于审计追踪。
  - `notify_mode=sms` 时记录为 `pending_gateway`，等待外部短信网关配置后发送。

## 2026-05-06 数据权限收口

- 后端库房管理接口新增数据权限兜底：
  - 超级管理员可查看和处理全部库房数据。
  - 非超级管理员仅可查看、下载、维护、核查、处理自己作为 `manager_user_id` 负责人的库房数据。
  - 月结操作、月结报表下载、预警扫描、预警配置维护、预警记录处理 / 删除、一键核查和核查报告列表均在服务层校验库房范围。
- `/business/logs` 按负责库房裁剪业务与库房日志，避免库房读权限账号直接读取其他库房或无法判定归属的业务日志。
- 非超级管理员执行“一键核查”时不再允许全局核查：
  - 仅负责 1 个库房时，后端自动收口为该库房核查。
  - 负责多个库房或未配置负责库房时，需要明确选择库房，否则拒绝执行。
- 库房总览返回结果按负责库房裁剪，避免前端绕过菜单权限后继续读取无关库房摘要。

## 验证

- `node --check backend/src/routes/business.js`
- `node --check backend/src/controllers/businessController.js`
- `node --check backend/src/models/FirstWarehouseInbound.js`
- `node --check backend/src/models/SystemNotification.js`
- `node --check backend/src/database/init.js`
- `node --check backend/scripts/generate-schema-assets.mjs`
- `node --check backend/src/repositories/businessRepository.js`
- `node --check backend/src/services/businessService.js`
- `node --check backend/src/services/businessDirectService.js`
- `npm run build`（frontend）

## 仍需后续联动确认

1. 历史入库单若缺少 `warehouse_code`，仍需要通过一次性数据修复或默认库房规则补齐，否则历史数据无法完整参与指定库房统计。
2. 当前预警通知已写入 `t_system_notification` 系统通知表并保留 `stockWarningNotify` 审计日志；真实短信 / 邮件发送仍需补外部网关配置和发送回执。
3. 月结报表文件已生成 JSON 文件并支持下载；若后续要求 Excel/PDF 版式，需要继续接入报表模板或导出引擎。
