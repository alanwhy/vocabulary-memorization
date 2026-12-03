<!-- 阶段记录：模型 Gemini 4 Neon (Medium) / 开始 2026-12-04 07:37 / 结束 2026-12-04 07:39 / 规范版本 @sw/dev-skills@2.0.1 -->
<!-- 遵循用户全局规则「编码结束后减少独立复核，交给用户手动验收」，未启动独立上下文 sw-review，本文件记录实现阶段实际检查结果与待用户手工验收项。 -->

# 自审与验收

## 验收核对

| 上游验收条目 | 达成/未达成 | 依据 |
|---|---|---|
| hover「不认识」「模糊」任意条目展示单词、音标、发音、全部有效释义（含重要释义高亮）、中英文例句（含朗读）及词根词缀/近义/反义/派生/形近词 | 待手工验收（代码已实现） | `ResultWordDetailPopover.vue` 与 `FlashcardView.vue` 已接入完整 `word` 数据并渲染全部区块 |
| 指针移入浮层保活、可滚动、朗读及点击查词（层级低于 `WordLookupTooltip`） | 待手工验收（代码已实现） | 120ms 延迟关闭 + `@mouseenter`/`@mouseleave` 保活 + `z-index: 2500`（`WordLookupTooltip` 为 `3000`） + `lookup.state.open` 联动 |
| 离开条目与浮层后关闭，切换条目即时更新 | 待手工验收（代码已实现） | `FlashcardView.vue` 的 `onResultWordEnter` / `onResultWordLeave` / `scheduleHoverClose` |
| 宽屏优先右/左，窄屏回退下/上且不越界 | 达成（单测已覆盖，界面待手工验收） | `popoverPosition.test.js` 5 个用例全绿 |
| 重练/再来一组/卸载时关闭浮层并清理语音 | 待手工验收（代码已实现） | `watch(finished)`、`onBeforeUnmount` 及 `ResultWordDetailPopover` 的 `stopSpeech` |
| 浅深色主题配色、lint、build 及单测通过 | 达成（构建与单测已通过，视觉待手工验收） | 仅使用全局主题变量；`oxlint`、`eslint`、`vite build`、`node --test` 全绿 |

- 计划完成/跳过情况：`02-plan.md` 4/4 项全部完成，无跳过项。
- 适用范围与实际落点：仅改动 `frontend/src/views/FlashcardView.vue` 及新增 `frontend/src/components/flashcard/` 下 3 个文件，未触及公共层或后端；工作区原有未跟踪文件 `frontend/pnpm-lock.yaml` 未动。

## 影响面复核

`codegraph impact FlashcardView` 原始输出见 `01-spec.md`（仅影响 `FlashcardView.vue`、`router/index.js`、`AppTopbar.vue`）。

- 与 01 预估是否一致、调用方有无遗漏：一致，无遗漏调用方。
- 分层结论：未触及跨模块公共层；新增文件均归属 `frontend/src/components/flashcard/` 闪卡专用目录。
- 可读性：新增独立函数（`computeResultPopoverPosition`、`clamp`、`glossItems`、`exampleTokens`、`onTokenClick`、`openLookup`、`updatePosition` 及 `FlashcardView.vue` 悬停处理函数）均已补充中文文档注释；`ResultWordDetailPopover.vue` 顶部已注明职责。

## 验证记录

| 验证项 | 实际结果/未执行原因 | 通过/失败/未验证 |
|---|---|---|
| `node --test frontend/src/components/flashcard/popoverPosition.test.js frontend/src/composables/useFlashcardQueue.test.js` | 11 passed, 0 failed（新增定位 5 例 + 既有闪卡队列 6 例） | 通过 |
| `cd frontend && npm run lint` | `oxlint` 0 warnings / 0 errors；`eslint` 0 errors | 通过 |
| `cd frontend && npm run build` | `vite build` 成功构建产出 `dist/`（590ms） | 通过 |
| 浏览器内悬停交互与浅/深色主题视觉验收 | 未执行（按用户规则交给用户手动验收） | 未验证 |

测试状态：前端页面与交互改动（不要求强制自动化测试，定位纯逻辑属一般业务规则，已按建议档补齐 `node --test` 单测并实跑通过）。

## 未验证项与剩余风险

| 未验证/风险项 | 当前无法验证的原因 | 补验方式 | 负责人/时间 |
|---|---|---|---|
| 实际浏览器中 hover 浮层的视觉效果、移入交互、查词叠层与窄屏自适应 | 遵循用户规则减少自动复核，交由用户手动验收 | 启动前端进入 `/flashcards` 完成一组复习，hover「不认识」「模糊」条目并分别在宽/窄屏、浅/深色主题下验证 | 用户手动验收 |

## 结论

- **有条件通过（未独立复核，待用户手动验收）**：全部计划项已完成，定位单测、既有队列单测、lint 与生产构建均实测通过，无阻塞项；待用户在浏览器中完成最终交互与视觉验收。
