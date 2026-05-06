# 报表中心验收记录

## 范围

本轮对 `报表中心` 一级模块继续按 PRD 颗粒度收口，覆盖以下二级模块：

1. 财务类报表
2. 库存类报表
3. 模板设计
4. 模板管理
5. 报表操作日志

## 验收结论

| 模块 | 本轮处理结果 |
|---|---|
| 财务类报表 | 保留独立二级菜单入口，报表导出改为真实 Excel / PDF 附件下载，支持全部数据与当前页范围 |
| 库存类报表 | 保留分类切换、分页、排序、当前页导出与业务单据钻取，表格补齐数值列汇总行 |
| 模板设计 | 字段组件支持搜索，字段来源扩展为基础字段、动态报表字段与 Logo / 页码 / 自定义文本等版式元素，并保存颜色、隐藏、尺寸等属性 |
| 模板管理 | 前后端补齐模板设计、模板管理、默认模板设置权限分层，默认模板设置继续限制为超级管理员 |
| 报表操作日志 | 日志展示补齐 IP 地址、操作结果，并保留查询 / 导出 / 打印 / 模板操作详情查看 |

## 已处理差距

- 报表导出不再返回 JSON 元数据，后端生成 `.xlsx` / `.pdf` 文件流，控制器通过 `Content-Disposition` 触发下载，前端复用 Blob 下载链路。
- 当前页导出不再忽略分页范围，前端提交当前页行键、表格关键字、分页信息，后端按行键裁剪导出数据。
- 报表中心权限从单一 `sys:report:manage` 拆分为：
  - `sys:report:query`
  - `sys:report:export`
  - `sys:report:print`
  - `sys:report:template-design`
  - `sys:report:template-manage`
  - `sys:report:log-view`
  - 旧 `sys:report:manage` 保留为兼容兜底。
- 报表列表补齐列排序与数值汇总行，当前页导出会跟随关键字筛选后的可见数据。
- 操作日志补齐 `IP 地址`、`结果` 列，日志详情同步展示 IP 和结果。
- 模板设计器从固定 5 个字段扩展为可搜索字段库，支持动态报表字段、Logo / 图片、页码、自定义文本，并保存隐藏、颜色、斜体、宽高等属性。
- 后端报表预览会识别模板字段属性，跳过隐藏字段，并按动态字段从报表样例数据中取值。
- 后端增加同一用户每分钟最多 3 次导出的频控，以及 10 万行导出上限保护。

## 验证

- `node --check backend/src/services/prdService.js`
- `node --check backend/src/controllers/prdController.js`
- `node --check backend/src/routes/prd.js`
- `node --check backend/src/services/corePrintService.js`
- `node -e "JSON.parse(require('fs').readFileSync('backend/data/admin.json','utf8'))"`
- `npm.cmd run build --workspace frontend`

## 后续关注

1. 新增细粒度权限已进入种子权限目录；已有业务角色仍可通过 `sys:report:manage` 兼容访问，生产库如需精确授权，需要在权限管理中分配新权限码。
2. 模板设计器已覆盖 PRD 的字段、版式属性和预览链路，若后续要求像素级自由排版，可在当前布局分区模型上继续扩展坐标式画布。

