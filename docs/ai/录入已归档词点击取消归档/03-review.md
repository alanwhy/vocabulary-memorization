<!-- 阶段记录：模型 Gemini 4 Neon (Medium) / 开始 2026-12-04 07:41 / 结束 2026-12-04 07:42 / 规范版本 @sw/dev-skills@2.0.1 -->
<!-- 遵循用户全局规则「编码结束后减少独立复核，交给用户手动验收」，未启动独立上下文 sw-review，本文件记录实现阶段实际检查结果与待用户手工验收项。 -->

# 自审与验收

## 验收核对

| 上游验收条目 | 达成/未达成 | 依据 |
|---|---|---|
| 首页录入已归档词后，「已归档」按钮可点击且 hover 有高亮反馈与提示 | 待手工验收（代码已实现） | `WordCard.vue` 移除固定 `disabled`，改为 `:disabled="correcting"` 并增加 hover 高亮样式与提示文案 |
| 点击「已归档」后调用 `POST /api/words/{id}/unarchive`，卡片留在背单词列表、按钮变为「归档」、遮罩解除、顶部统计更新 | 待手工验收（代码已实现） | `HomeView.vue` 的 `handleUnarchive` 原地更新 `w.archived = false` 并调用 `loadStats()` |
| 失败时提示错误且保持已归档态可重试 | 待手工验收（代码已实现） | `handleUnarchive` 异常分支弹出 `ElMessage.error` 并在 `finally` 释放防重锁 |
| 归档页 `/archive` 原有取消归档行为不变 | 达成（未改动 `ArchiveView` 与 `mode === 'archived'` 分支） | 仅修改 `WordCard.vue` 的 `mode === 'active'` 分支及 `HomeView.vue` |
| `npm run lint` 与 `npm run build` 通过 | 达成 | 实测 `oxlint` 0 warnings / 0 errors、`eslint` 通过、`vite build` 通过 |

- 计划完成/跳过情况：`02-plan.md` 2/2 项全部完成，无跳过项。
- 适用范围与实际落点：仅改动 `frontend/src/components/word/WordCard.vue` 与 `frontend/src/views/HomeView.vue`（与上一任务改动文件完全不重叠）。

## 影响面复核

`codegraph impact WordCard` 原始输出见 `01-spec.md`（影响 `WordCard.vue`、`WordList.vue`、`HomeView.vue`、`ArchiveView.vue`）。

- 与 01 预估是否一致、调用方有无遗漏：一致，无遗漏调用方；`ArchiveView.vue` 使用 `mode="archived"` 不受影响。
- 分层结论：未改动跨模块公共工具或后端接口；仅在 `WordCard.vue` 的 `active` 模式补充已归档按钮点击事件。
- 可读性：新增 `handleUnarchive` 已补充中文文档注释。

## 验证记录

| 验证项 | 实际结果/未执行原因 | 通过/失败/未验证 |
|---|---|---|
| `cd frontend && npm run lint` | `oxlint` 0 warnings / 0 errors；`eslint` 0 errors | 通过 |
| `cd frontend && npm run build` | `vite build` 成功构建（500ms） | 通过 |
| 浏览器内录入已归档词并点击「已归档」取消归档、刷新验证 | 未执行（按用户规则交给用户手动验收） | 未验证 |

测试状态：前端页面与按钮交互改动（按分层规则不要求自动测试，已提供可复现手工操作路径）。

## 未验证项与剩余风险

| 未验证/风险项 | 当前无法验证的原因 | 补验方式 | 负责人/时间 |
|---|---|---|---|
| 浏览器实操录入已归档词 → 点击「已归档」→ 刷新确认留在首页列表 | 遵循用户规则减少自动复核，交由用户手动验收 | 启动前后端，在首页录入一个已归档词并点击卡片上的「已归档」按钮，验证状态切换、遮罩解除与刷新持久化 | 用户手动验收 |

## 结论

- **有条件通过（未独立复核，待用户手动验收）**：全部计划项已完成，lint 与生产构建实测通过，无阻塞项；待用户在浏览器中完成最终手工验收。
