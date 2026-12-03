<script setup>
/**
 * 闪卡「本组完成」结果列表条目的悬停单词详情浮层。
 * 复用本组队列中已持有的完整单词数据，展示全部释义、例句与关联词，
 * 并支持在浮层内滚动、朗读及点击单词触发查词浮层。
 */
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'
import { useVocabularyIndex } from '@/composables/useVocabularyIndex'
import { useWordLookup } from '@/composables/useWordLookup'
import { useReviewColors } from '@/composables/useReviewColors'
import { speakWord, speakExample, stopSpeech, isSpeechLoading } from '@/composables/usePronunciation'
import { tokenizeExample, splitWordRef } from '@/utils/highlight'
import { splitGlosses } from '@/utils/gloss'
import { countBadgeClass, reviewColorStyle } from '@/utils/reviewLevel'
import { computeResultPopoverPosition } from './popoverPosition'

const props = defineProps({
  word: { type: Object, default: null },
  anchorEl: { type: Object, default: null },
})

const emit = defineEmits(['mouseenter', 'mouseleave'])

const speechSource = 'flashcard-result-popover'
const vocab = useVocabularyIndex()
const lookup = useWordLookup()
const { reviewColors } = useReviewColors()

const popoverRef = ref(null)
const position = ref({ left: 12, top: 12, width: 380, maxHeight: 520, placement: 'right' })

const validSenses = computed(() =>
  (props.word?.senses || []).filter((s) => s.pos !== 'error' && s.pos !== '系统提示'),
)

// 词级强化信息（音标/词根词缀/近反义/派生/形近词）平铺在每条 Sense 上，统一从第一条有效释义读取
const firstSense = computed(() => validSenses.value[0] || {})
const phonetic = computed(() => firstSense.value.phonetic || '')
const rootAffix = computed(() =>
  [firstSense.value.root, firstSense.value.affix].filter(Boolean).join(' + '),
)
const enrichGroups = computed(() => {
  const mk = (label, list) => ({ label, refs: (list || []).map((r) => splitWordRef(r)) })
  return [
    mk('近义词', firstSense.value.synonyms),
    mk('反义词', firstSense.value.antonyms),
    mk('派生词', firstSense.value.derivatives),
    mk('形近词', firstSense.value.lookalikes),
  ].filter((g) => g.refs.length)
})
const hasEnrichment = computed(() => !!(rootAffix.value || enrichGroups.value.length))
const importantSet = computed(() => new Set(props.word?.important_glosses || []))

/** 将单条词性的中文释义拆为义项数组，以便渲染重要释义高亮。 */
function glossItems(sense) {
  return splitGlosses(sense.translation)
}

/** 对例句英文进行词库分词高亮，供浮层内展示与点击查词。 */
function exampleTokens(sense) {
  return tokenizeExample(sense.example || '', vocab.lookup, props.word?.word_key)
}

/** 点击例句中的英文词时弹出查词浮层并阻止冒泡。 */
function onTokenClick(event, token) {
  if (!token.isWord) return
  event.stopPropagation()
  lookup.open(event, token.text)
}

/** 点击关联词中的英文词时弹出查词浮层并阻止冒泡。 */
function openLookup(event, word) {
  event.stopPropagation()
  lookup.open(event, word)
}

/** 根据当前锚点元素与实际浮层高度重新计算视口内定位。 */
function updatePosition() {
  if (!props.word || !props.anchorEl) return
  const rect = props.anchorEl.getBoundingClientRect()
  const viewport = { width: window.innerWidth, height: window.innerHeight }
  const measuredHeight = popoverRef.value?.offsetHeight
  position.value = computeResultPopoverPosition(rect, viewport, {
    width: 380,
    maxHeight: 520,
    height: measuredHeight || undefined,
  })
}

const popoverStyle = computed(() => ({
  left: `${position.value.left}px`,
  top: `${position.value.top}px`,
  width: `${position.value.width}px`,
  maxHeight: `${position.value.maxHeight}px`,
}))

watch(
  () => [props.word?.id, props.word?.word_key],
  () => stopSpeech(speechSource),
)

watch(
  () => [props.word, props.anchorEl],
  async ([word, anchor]) => {
    if (!word || !anchor) return
    updatePosition()
    await nextTick()
    updatePosition()
  },
  { immediate: true },
)

onBeforeUnmount(() => {
  stopSpeech(speechSource)
})

defineExpose({ updatePosition })
</script>

<template>
  <Teleport to="body">
    <aside
      v-if="word && anchorEl"
      ref="popoverRef"
      class="result-detail-popover"
      :style="popoverStyle"
      role="region"
      :aria-label="`${word.display_word} 单词详情`"
      @mouseenter="emit('mouseenter')"
      @mouseleave="emit('mouseleave')"
    >
      <header class="pop-head">
        <div class="pop-title">
          <strong class="pop-word">{{ word.display_word }}</strong>
          <span v-if="phonetic" class="pop-phonetic">{{ phonetic }}</span>
          <button
            type="button"
            class="pop-speak"
            :aria-label="`朗读 ${word.display_word}`"
            @click.stop="speakWord(word.word_key, { sourceId: speechSource })"
          >
            🔊
          </button>
        </div>
        <span
          v-if="word.review_count != null"
          class="pop-count"
          :class="countBadgeClass(word.review_count)"
          :style="reviewColorStyle(word.review_count, reviewColors)"
        >
          ×{{ word.review_count }}
        </span>
      </header>

      <div class="pop-senses" v-if="validSenses.length">
        <div class="pop-sense" v-for="(s, idx) in validSenses" :key="idx">
          <div class="pop-sense-line">
            <span v-if="s.pos" class="pop-pos">{{ s.pos }}</span>
            <span class="pop-translation">
              <template v-for="(g, gi) in glossItems(s)" :key="gi">
                <span v-if="gi > 0">；</span><span
                  :class="{ 'gloss-important': importantSet.has(g) }"
                >{{ g }}</span>
              </template>
            </span>
          </div>
          <div class="pop-example" v-if="s.example || s.example_translation">
            <span class="pop-example-en" v-if="s.example?.trim()">
              <span
                v-for="(t, ti) in exampleTokens(s)"
                :key="ti"
                :class="[t.isWord ? 'lookup-word' : '', t.count ? 'hl-word' : '']"
                :style="t.count ? reviewColorStyle(t.count, reviewColors) : undefined"
                @click="onTokenClick($event, t)"
              >{{ t.text }}</span>
              <button
                type="button"
                class="pop-speak example-speak"
                aria-label="朗读例句"
                :disabled="isSpeechLoading(`example:${s.example.trim()}`, speechSource)"
                @click.stop="speakExample(s.example, { sourceId: speechSource })"
              >{{ isSpeechLoading(`example:${s.example.trim()}`, speechSource) ? '…' : '🔊' }}</button>
            </span>
            <span class="pop-example-trans" v-if="s.example_translation">{{ s.example_translation }}</span>
          </div>
        </div>
      </div>
      <p v-else class="pop-empty">暂无释义</p>

      <div class="pop-enrich" v-if="hasEnrichment">
        <div v-if="rootAffix" class="pop-enrich-row">
          <span class="pop-enrich-label">词根词缀：</span>{{ rootAffix }}
        </div>
        <div v-for="g in enrichGroups" :key="g.label" class="pop-enrich-row">
          <span class="pop-enrich-label">{{ g.label }}：</span><span
            v-for="(r, ri) in g.refs"
            :key="ri"
          >{{ ri > 0 ? '、' : '' }}<span
            class="lookup-word"
            :class="{ 'known-word': vocab.lookup(r.word.toLowerCase()) }"
            @click="openLookup($event, r.word)"
          >{{ r.word }}</span>{{ r.rest }}</span>
        </div>
      </div>
    </aside>
  </Teleport>
</template>

<style scoped>
.result-detail-popover {
  position: fixed;
  z-index: 2500;
  overflow-y: auto;
  background: var(--card-bg);
  border: 1px solid var(--border);
  border-radius: 12px;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.2);
  padding: 14px 16px;
  display: flex;
  flex-direction: column;
  gap: 10px;
  overflow-wrap: anywhere;
}
.pop-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 10px;
}
.pop-title {
  display: flex;
  align-items: baseline;
  flex-wrap: wrap;
  gap: 8px;
  min-width: 0;
}
.pop-word {
  font-size: 18px;
  font-weight: 700;
  color: var(--text);
}
.pop-phonetic {
  font-size: 13px;
  color: var(--muted);
}
.pop-count {
  flex-shrink: 0;
  font-size: 12px;
}
.pop-speak {
  border: none;
  background: none;
  cursor: pointer;
  padding: 0 2px;
  font-size: 14px;
  line-height: 1;
  opacity: 0.75;
  transition: opacity 0.15s;
}
.pop-speak:hover {
  opacity: 1;
}
.example-speak {
  margin-left: 6px;
  font-size: 12px;
  vertical-align: baseline;
}
.example-speak:disabled {
  cursor: wait;
  opacity: 0.5;
}
.pop-senses {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.pop-sense {
  display: flex;
  flex-direction: column;
  gap: 3px;
}
.pop-sense-line {
  display: flex;
  align-items: baseline;
  flex-wrap: wrap;
  gap: 6px;
}
.pop-pos {
  font-size: 12px;
  color: var(--accent);
  background: var(--accent-soft);
  padding: 1px 6px;
  border-radius: 4px;
  white-space: nowrap;
}
.pop-translation {
  font-size: 14px;
  line-height: 1.5;
  color: var(--text);
}
.gloss-important {
  font-weight: 700;
  font-style: italic;
  color: var(--danger);
}
.pop-example {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding-left: 2px;
}
.pop-example-en {
  font-size: 12px;
  line-height: 1.5;
  color: var(--muted);
  font-style: italic;
}
.pop-example-trans {
  font-size: 12px;
  line-height: 1.5;
  color: var(--muted);
}
.pop-empty {
  margin: 0;
  font-size: 13px;
  color: var(--muted);
  font-style: italic;
}
.pop-enrich {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding-top: 8px;
  border-top: 1px solid var(--border);
  font-size: 12px;
  line-height: 1.5;
  color: var(--muted);
}
.pop-enrich-label {
  font-weight: 600;
  color: var(--text);
}
</style>
