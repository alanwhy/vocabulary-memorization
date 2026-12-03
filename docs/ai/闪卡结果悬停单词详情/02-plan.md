<!-- 阶段记录：模型 Gemini 4 Neon (Medium) / 开始 2026-12-04 07:36 / 结束 2026-12-04 07:37 / 规范版本 @sw/dev-skills@2.0.1 -->
<!-- 执行模式与状态引用 01-spec.md -->

# 实现计划

## 背景

`feature` 新功能：为闪卡「本组完成」结果页中「不认识」「模糊」列表条目增加悬停详情浮层，展示完整释义、例句与关联词。详见 [`01-spec.md`](./01-spec.md)。

## 验证方式

### 验证前置

| 命令/操作路径 | 预期结果 |
|---|---|
| `node --test frontend/src/components/flashcard/popoverPosition.test.js` | 覆盖右侧优先、左侧回退、窄屏下方/上方回退、视口上下边界夹紧及空输入边界，全部用例通过 |
| `node --test frontend/src/composables/useFlashcardQueue.test.js` | 既有闪卡队列单测全部通过，无回归 |
| `cd frontend && npm run lint && npm run build` | oxlint、eslint 与 vite 生产构建零报错通过 |
| 浏览器/手工操作路径：进入 `/flashcards` 完成一组（含「不认识」或「模糊」词）→ hover 任意条目 → 移入浮层滚动/点击例句朗读/点击关联词查词 → 移出关闭 → 切换浅深色主题与窄屏窗口 | 浮层完整展示所有释义、重要释义高亮、中英文例句、词根词缀及近/反/派生/形近词；移入不闪烁不关闭；查词浮层叠在详情浮层上方；离开及重新开始分组时自动关闭 |

### 受影响的测试

`codegraph impact FlashcardView` 显示无直接覆盖 `FlashcardView.vue` 的既有前端测试；项目已有 `node --test` 单测基建（如 `frontend/src/composables/useFlashcardQueue.test.js`）。本次为新增定位纯函数补充 `node --test` 单元测试，并回归运行既有 `useFlashcardQueue.test.js`。

## 改动方案

### 改动清单

1. - [x] `frontend/src/components/flashcard/popoverPosition.js` —— 新增悬停详情浮层定位纯函数 `computeResultPopoverPosition(anchorRect, viewport, popoverSize)`，实现右侧优先、左侧回退、窄屏下方/上方回退与视口夹紧 —— 运行 `node --test frontend/src/components/flashcard/popoverPosition.test.js` 验证
2. - [x] `frontend/src/components/flashcard/popoverPosition.test.js` —— 为定位函数编写单元测试（宽屏右侧、右侧不足转左侧、窄屏下方/上方回退、上下越界夹紧） —— 运行 `node --test` 验证全绿
3. - [x] `frontend/src/components/flashcard/ResultWordDetailPopover.vue` —— 新增结果条目悬停详情浮层组件（`<Teleport to="body">`，展示单词头、全部有效词性释义及重要释义高亮、例句分词高亮与朗读、词根词缀及近/反/派生/形近词点击查词，支持移入保活与定位自适应） —— 运行 `npm run lint` 与 `npm run build` 验证编译与规范
4. - [x] `frontend/src/views/FlashcardView.vue` —— `resultGroups` 保留原始 `word` 对象；为 `.result-word` 绑定悬停高亮态与 `@mouseenter` / `@mouseleave` 事件，接入 `ResultWordDetailPopover`，并在离开结果态、窗口滚动或组件卸载时清理悬停状态 —— 运行 `npm run lint`、`npm run build` 及手工交互验证

### 本次不做

- 不修改后端接口、数据库表结构或 `useFlashcardQueue.js` 队列逻辑。
- 不修改 `WordCard.vue`、`WordLookupTooltip.vue` 等其他页面的既有组件。
- 不在「本组完成」结果页增加「认识」单词列表（沿用既有仅展示「不认识」「模糊」列表的设计）。

## 关键文件

| 文件 | 改动点 | 调用方/依赖摘要 |
|---|---|---|
| `frontend/src/components/flashcard/popoverPosition.js` | 新增纯函数定位计算 | 被 `ResultWordDetailPopover.vue` 与单测引用 |
| `frontend/src/components/flashcard/popoverPosition.test.js` | 新增定位单测 | 由 `node --test` 执行 |
| `frontend/src/components/flashcard/ResultWordDetailPopover.vue` | 新增悬停单词详情浮层 | 被 `FlashcardView.vue` 引用；复用 `splitGlosses`、`tokenizeExample`、`splitWordRef`、`useVocabularyIndex`、`useWordLookup`、`useReviewColors`、`usePronunciation` |
| `frontend/src/views/FlashcardView.vue` | 结果条目保留完整 `word` 并接入悬停详情浮层 | 仅被 `router/index.js` 引用 |
