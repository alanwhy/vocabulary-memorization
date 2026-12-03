---
task_id: 20261204-unarchive-on-entry
status: awaiting_user
current_stage: impl
stage_status: ready
execution_mode: auto_to_impl
updated_at: 2026-12-04T07:42:30+08:00
review_base: 2cc376b81e1df41ac28ec29bc5113d5270955e20
---
<!-- 阶段记录：模型 Gemini 4 Neon (Medium) / 开始 2026-12-04 07:39 / 结束 2026-12-04 07:41 / 规范版本 @sw/dev-skills@2.0.1 -->
执行模式：auto_to_impl（来源：用户确认选择「自动执行至 impl」）

# 录入已归档词点击取消归档

## 需求陈述

在首页「背单词」录入单词时，如果录入的是一个此前已归档的词，列表中会插入该词卡片并显示「已归档」按钮（当前为禁用态）。支持用户直接点击该「已归档」按钮，将该单词取消归档变为未归档状态，使其继续留在背单词列表中参与复习。

## 适用范围与改动落点

- 面向全部登录用户的首页背单词列表（`HomeView.vue`）及单词卡片操作区（`WordCard.vue`）。
- 仅调整 `WordCard.vue` 在 `mode === 'active'` 且 `word.archived === true` 时的按钮可点击性与事件触发，并在 `HomeView.vue` 监听 `@unarchive` 执行原地取消归档；不影响归档页 `ArchiveView.vue` 原有的「取消归档并从归档列表移除」行为，不改动后端接口。

## 影响面

`codegraph impact WordCard` 原始输出：

```text
Impact of changing "WordCard" — 7 affected symbols:

component frontend/src/components/word/WordCard.vue::WordCard (vue) — frontend/src/components/word/WordCard.vue:1
frontend/src/components/word/WordCard.vue
  component   WordCard:1

frontend/src/components/word/WordList.vue
  component   WordList:1
  file        WordList.vue:1

frontend/src/views/ArchiveView.vue
  component   ArchiveView:1
  file        ArchiveView.vue:1

frontend/src/views/HomeView.vue
  component   HomeView:1
  file        HomeView.vue:1
```

摘要：`WordCard.vue` 被 `WordList.vue` 渲染，间接服务于 `HomeView.vue`（`mode="active"`）与 `ArchiveView.vue`（`mode="archived"`）。本次仅修改 `mode === 'active'` 分支中的 `word.archived` 按钮，对 `ArchiveView.vue` 零行为变化。

## 核心语义与数据模型

- 关键 ID：单词主键 `word.id`，用于调用 `POST /api/words/${word.id}/unarchive` 及并发防重标记。（已确认，来源 `backend/internal/app/words.go:578-602`）
- 存储与流转：复用既有接口 `POST /api/words/{id}/unarchive`（服务端将 `archived` 置为 `false` 并返回 `204 No Content`）；前端成功后在 `HomeView` 列表原地将 `word.archived` 设为 `false`，并调用 `loadStats()` 同步顶部统计数字。（已确认）
- 多入口一致性：`ArchiveView.vue`（`mode="archived"`）继续通过 `useWordActions.unarchiveWord` 取消归档并把卡片从归档列表移除；`HomeView.vue`（`mode="active"`）取消归档后将卡片**留在**背单词列表并转为正常未归档态（按钮切换为「归档」，中文释义遮罩自动解除）。两者列表语义相反，因此 `HomeView.vue` 使用独立原地更新逻辑而非复用会删项的 `useWordActions.unarchiveWord`。（已确认）
- 数据边界：见下方边界行为清单。

## 设计要点

- **WordCard.vue**：在 `mode === 'active'` 且 `word.archived` 时，移除按钮固定 `disabled`，改为 `:disabled="correcting"`，点击时 `$emit('unarchive', word)`；更新 `title` 提示为「点击取消归档，恢复到背单词列表」，hover 时给与主题色高亮反馈（可点击手型）。
- **HomeView.vue**：在 `<WordList>` 上绑定 `@unarchive="handleUnarchive"`；实现 `handleUnarchive(w)`：对同一 `w.id` 使用 `unarchivingIds` 集合防重复提交，调用 `apiPost(\`/api/words/${w.id}/unarchive\`)`，成功后将 `w.archived = false`、弹出轻提示「已取消归档」并调用 `loadStats()` 刷新顶部统计；失败时保持 `w.archived = true` 并弹出错误提示。

## 边界行为清单

- 空/无数据：不适用（仅在已渲染的单词卡片上点击触发）。
- 异常返回与调用方表现：`POST /api/words/{id}/unarchive` 返回 4xx/5xx 或网络异常时，不修改 `w.archived`，提示「取消归档失败，请重试」并释放该词的提交锁，允许重试。
- 历史数据/结构兼容：与既有 `word.archived` 布尔字段完全兼容；归档释义遮罩（`meaningsHidden`）依赖 `props.word.archived`，取消归档后自动解除遮罩。
- mock/本地持久化处理：不适用。
- 契约变更与同步方：不适用（复用既有 `POST /api/words/{id}/unarchive` 接口）。
- 权限/角色/客户/租户差异：不适用（后端已按当前登录用户 `user.ID` 校验归属）。
- 并发/重复请求/幂等：前端通过 `unarchivingIds` 集合防止连续快速点击同一卡片触发重复请求；正在纠错（`correcting`）期间禁用按钮避免状态冲突。

## 验收标准

- [ ] 在首页录入一个已归档的单词后，卡片显示「已归档」按钮且可点击（hover 有高亮反馈与提示文案）。
- [ ] 点击「已归档」按钮后，调用 `POST /api/words/{id}/unarchive` 成功，卡片保留在当前背单词列表中，按钮切换为「归档」（若原释义处于归档遮罩态则自动显示），顶部统计同步更新，刷新页面后该词仍在背单词列表。
- [ ] 取消归档请求失败时弹出错误提示，卡片保持「已归档」状态且可再次点击重试。
- [ ] 归档页（`/archive`）的「取消归档」功能保持原有行为（取消归档后从归档列表移除）。
- [ ] 前端 `npm run lint` 与 `npm run build` 通过。
