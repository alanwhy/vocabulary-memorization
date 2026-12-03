<!-- 阶段记录：模型 Gemini 4 Neon (Medium) / 开始 2026-12-04 07:41 / 结束 2026-12-04 07:41 / 规范版本 @sw/dev-skills@2.0.1 -->
<!-- 执行模式与状态引用 01-spec.md -->

# 实现计划

## 背景

`feature` 新功能：支持在首页录入已归档单词后，点击卡片上的「已归档」按钮将其取消归档并留在背单词列表。详见 [`01-spec.md`](./01-spec.md)。

## 验证方式

### 验证前置

| 命令/操作路径 | 预期结果 |
|---|---|
| `cd frontend && npm run lint && npm run build` | oxlint、eslint 与 vite 生产构建零报错通过 |
| 浏览器手工路径 1：在 `/archive` 记下一个已归档词 → 回到 `/` 录入该词 → hover 并点击卡片上的「已归档」按钮 → 刷新页面 | 按钮 hover 有可点击高亮反馈；点击后提示「已取消归档」，卡片留在列表且按钮变为「归档」、释义遮罩解除、顶部统计更新；刷新后该词仍在首页列表且不再出现在归档页 |
| 浏览器手工路径 2：进入 `/archive` 点击某词的「取消归档」 | 原有行为不变，该词从归档列表移除 |

### 受影响的测试

`codegraph impact WordCard` 显示 `WordCard.vue` / `HomeView.vue` / `ArchiveView.vue` 均无既有前端单测；本次仅涉及 2 个前端视图/卡片文件的按钮交互与原地状态切换，按验证规则走验证前置与手工验收。

## 改动方案

### 改动清单

1. - [x] `frontend/src/components/word/WordCard.vue` —— 在 `mode === 'active'` 且 `word.archived` 分支中启用「已归档」按钮（`:disabled="correcting"`、`@click="$emit('unarchive', word)"`），更新 `title` 提示与 hover 样式 —— `npm run lint && npm run build` + 手工点击验证
2. - [x] `frontend/src/views/HomeView.vue` —— 新增防重 `handleUnarchive(w)` 方法调用 `POST /api/words/${w.id}/unarchive`，成功后原地置 `w.archived = false`、提示并刷新 `loadStats()`，在 `<WordList>` 绑定 `@unarchive="handleUnarchive"` —— `npm run lint && npm run build` + 手工全链路验证

### 本次不做

- 不修改后端接口或数据库结构。
- 不修改 `useWordActions.js` 或 `ArchiveView.vue` 的既有取消归档移除逻辑。

## 关键文件

| 文件 | 改动点 | 调用方/依赖摘要 |
|---|---|---|
| `frontend/src/components/word/WordCard.vue` | 启用 `active` 模式下 `已归档` 按钮并触发 `unarchive` 事件 | 被 `WordList.vue` 渲染（`HomeView` 与 `ArchiveView`） |
| `frontend/src/views/HomeView.vue` | 监听 `@unarchive` 并原地更新 `archived` 与顶部统计 | 被 `router/index.js` 引用 |
