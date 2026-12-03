---
task_id: 20261204-flashcard-result-hover-detail
status: awaiting_user
current_stage: impl
stage_status: ready
execution_mode: auto_to_impl
updated_at: 2026-12-04T07:39:00+08:00
review_base: 2cc376b81e1df41ac28ec29bc5113d5270955e20
---
<!-- 阶段记录：模型 Gemini 4 Neon (Medium) / 开始 2026-12-04 07:33 / 结束 2026-12-04 07:36 / 规范版本 @sw/dev-skills@2.0.1 -->
执行模式：auto_to_impl（来源：用户首轮确认选择「自动执行至 impl」）

# 闪卡结果悬停单词详情

## 需求陈述

在闪卡复习「本组完成」结果页的「不认识」和「模糊」单词列表中，用户将鼠标悬停（hover）在任意条目上时，浮层展示该单词的完整详情：全部词性与释义（含重要释义高亮）、各释义对应的中英文例句（支持例句词库高亮、点击查词与例句朗读），以及词根词缀、近义词、反义词、派生词、形近词等全部关联词（支持词库命中高亮与点击查词）。

## 适用范围与改动落点

- 面向全部登录用户的闪卡结果汇总页（`frontend/src/views/FlashcardView.vue`），仅在「本组完成」结果列表生效。
- 新增闪卡结果专用悬停详情组件及定位工具，不修改后端接口、数据库表结构或其他页面公共组件（`WordCard.vue`、`WordLookupTooltip.vue`）。
- 项目 `.claude/ai-profile.md` 仍为旧模板（未确认分层声明），本次按 `codegraph impact` 影响面兜底，改动限定在闪卡视图及新增闪卡子组件内，不触及跨模块公共层。

## 影响面

`codegraph impact FlashcardView` 原始输出：

```text
Impact of changing "FlashcardView" — 3 affected symbols:

component frontend/src/views/FlashcardView.vue::FlashcardView (vue) — frontend/src/views/FlashcardView.vue:1
frontend/src/views/FlashcardView.vue
  component   FlashcardView:1

frontend/src/router/index.js
  route       /flashcards:31

frontend/src/components/layout/AppTopbar.vue
  component   AppTopbar:1
```

摘要：仅影响闪卡页面自身（`/flashcards`），不涉及其他路由、公共工具函数或后端接口。

## 核心语义与数据模型

- 关键 ID：沿用单词主标识 `word.id`（用于列表 key 与当前悬停条目匹配）及 `word.word_key`（用于单词朗读与例句高亮匹配）。（已确认，来源 `useFlashcardQueue.js` 与 `FlashcardView.vue`）
- 存储与流转：直接复用 `useFlashcardQueue` 内存单例 `groupResults` 中已保存的完整 `word` 对象（包含 `senses`、`important_glosses`、`review_count` 等全量字段），无需新增网络请求或后端接口。（已确认，`useFlashcardQueue.js:82` 存入 `{ word, rating }`，来源 `/api/flashcards/queue` 并由 `updateContent` 同步补全）
- 多入口一致性：悬停浮层中的释义拆分（`splitGlosses`）、重要释义高亮（`important_glosses`）、例句分词与高亮（`tokenizeExample`）、关联词拆分与点击查词（`splitWordRef` + `useWordLookup`）与 `WordCard.vue` / 闪卡背面保持一致。不涉及修改其他入口。（已确认）
- 数据边界：见下方边界行为清单。

## 设计要点

- **数据传递**：`FlashcardView.vue` 的 `resultGroups` 保留原始 `word` 引用，悬停时将该对象与锚点元素传递给新增的 `ResultWordDetailPopover.vue`。
- **浮层定位与交互**：
  - 使用 `<Teleport to="body">` + `position: fixed` 渲染，避免被父容器裁剪；`z-index: 2500` 低于 `WordLookupTooltip`（`3000`），保证在浮层内点击例句词或关联词弹出查词卡片时层级正确。
  - 优先在条目右侧弹出，右侧空间不足时放左侧，左右均不足（窄屏）时放条目下方或上方，并做视口边界夹紧（`12px` 边距）及 `max-height` 内部滚动。
  - 支持鼠标从列表条目平滑移入浮层（短暂关闭延迟约 120ms，进入浮层取消关闭），方便滚动查看长内容、点击朗读例句或点击关联词查词；当 `WordLookupTooltip` 打开期间暂不因移出关闭，查词关闭且指针不在条目/浮层时再收起。
  - 离开结果页（点击「当前组再来一次」/「再来一组」）、页面卸载或窗口滚动导致条目移出视口时自动收起浮层并停止对应语音。
- **独立定位算法**：将浮层坐标计算抽为纯函数，便于用 `node --test` 覆盖右侧/左侧/上下回退与边界夹紧场景。

## 边界行为清单

- 空/无数据：单词 `senses` 为空或仅含 `pos === 'error' || pos === '系统提示'` 占位项时，浮层释义区显示「暂无释义」；无例句时不渲染例句块；无词根词缀及四类关联词时不渲染关联词区块。
- 异常返回与调用方表现：本功能不新增接口请求；浮层内触发的查词/朗读异常由既有 `useWordLookup` / `usePronunciation` 兜底处理，不影响结果列表展示。
- 历史数据/结构兼容：兼容缺失 `root`、`affix`、`synonyms`、`antonyms`、`derivatives`、`lookalikes`、`important_glosses` 或空字符串字段的旧词条数据，按空值安全降级。
- mock/本地持久化处理：不适用（不涉及本地持久化或 mock 数据，直接消费队列内存数据）。
- 契约变更与同步方：不适用（无接口或数据结构契约变更）。
- 权限/角色/客户/租户差异：不适用（面向全部登录用户，无角色或租户差异）。
- 并发/重复请求/幂等：不适用（纯前端悬停展示，无写请求；快速在多个条目间滑过时取消旧的关闭定时器并即时切换到当前悬停条目）。

## 验收标准

- [ ] 在闪卡「本组完成」结果页的「不认识」与「模糊」列表中，鼠标 hover 任意单词条目时，出现单词详情浮层，包含单词、音标、发音按钮、全部有效词性与释义（含重要释义高亮）、各释义对应的中英文例句（含例句朗读）以及词根词缀、近义词、反义词、派生词、形近词。
- [ ] 鼠标从列表条目移入浮层时浮层保持打开，可滚动查看长内容、点击朗读例句、点击例句单词或关联词打开查词浮层（且查词浮层显示在详情浮层之上）。
- [ ] 鼠标离开条目与浮层后浮层自动关闭；切换悬停到另一条目时内容与位置平滑更新。
- [ ] 浮层在宽屏优先显示于条目右侧/左侧，窄屏自动回退到下方/上方且不超出视口边界。
- [ ] 点击「当前组再来一次」/「再来一组」或离开页面时浮层关闭且无残留状态。
- [ ] 浅色与深色主题下浮层配色清晰，前端构建（`npm run build`）与 lint（`npm run lint`）及定位单测通过。
