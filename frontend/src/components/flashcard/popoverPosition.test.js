import test from 'node:test'
import assert from 'node:assert/strict'
import { computeResultPopoverPosition } from './popoverPosition.js'

test('宽屏右侧空间充足时优先放在条目右侧', () => {
  const pos = computeResultPopoverPosition(
    { top: 200, right: 860, bottom: 280, left: 340, width: 520, height: 80 },
    { width: 1440, height: 900 },
    { width: 380, height: 300 },
  )
  assert.equal(pos.placement, 'right')
  assert.equal(pos.left, 870)
  assert.equal(pos.top, 200)
  assert.equal(pos.width, 380)
})

test('右侧空间不足且左侧足够时回退到左侧', () => {
  const pos = computeResultPopoverPosition(
    { top: 180, right: 1180, bottom: 260, left: 660, width: 520, height: 80 },
    { width: 1280, height: 900 },
    { width: 380, height: 260 },
  )
  assert.equal(pos.placement, 'left')
  assert.equal(pos.left, 660 - 10 - 380)
  assert.equal(pos.top, 180)
})

test('条目靠近视口底部时右侧浮层向上夹紧不超出视口', () => {
  const pos = computeResultPopoverPosition(
    { top: 760, right: 860, bottom: 840, left: 340, width: 520, height: 80 },
    { width: 1440, height: 900 },
    { width: 380, height: 320 },
  )
  assert.equal(pos.placement, 'right')
  assert.equal(pos.top, 900 - 12 - 320)
})

test('窄屏左右均放不下且下方空间更大时回退到条目下方并水平夹紧', () => {
  const pos = computeResultPopoverPosition(
    { top: 120, right: 380, bottom: 200, left: 20, width: 360, height: 80 },
    { width: 400, height: 800 },
    { width: 380, height: 280 },
  )
  assert.equal(pos.placement, 'bottom')
  assert.equal(pos.width, 376)
  assert.equal(pos.left, 12)
  assert.equal(pos.top, 210)
})

test('窄屏条目靠底部时回退到条目上方', () => {
  const pos = computeResultPopoverPosition(
    { top: 620, right: 380, bottom: 700, left: 20, width: 360, height: 80 },
    { width: 400, height: 760 },
    { width: 380, height: 240 },
  )
  assert.equal(pos.placement, 'top')
  assert.equal(pos.top, 620 - 10 - 240)
})
