/**
 * 将数值限制在 [min, max] 区间内。
 *
 * @param {number} value 待夹紧的数值
 * @param {number} min 下界
 * @param {number} max 上界
 * @returns {number} 夹紧后的结果
 */
function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max)
}

/**
 * 计算闪卡结果条目悬停详情浮层的 fixed 定位坐标与最大高度。
 * 优先放置在触发条目右侧，空间不足时依次回退到左侧、下方、上方，并夹紧在视口安全边距内。
 *
 * @param {{ top: number, right: number, bottom: number, left: number, width?: number, height?: number }} anchorRect 触发条目的视口矩形
 * @param {{ width: number, height: number }} viewport 当前视口尺寸
 * @param {{ width?: number, height?: number, maxHeight?: number, gap?: number, margin?: number }} [options] 浮层期望尺寸、间距与边距
 * @returns {{ left: number, top: number, width: number, maxHeight: number, placement: 'right' | 'left' | 'bottom' | 'top' }}
 */
export function computeResultPopoverPosition(anchorRect, viewport, options = {}) {
  const margin = options.margin ?? 12
  const gap = options.gap ?? 10
  const preferredWidth = options.width ?? 380
  const preferredMaxHeight = options.maxHeight ?? 520

  const vw = Math.max(0, viewport?.width ?? 0)
  const vh = Math.max(0, viewport?.height ?? 0)
  const width = Math.min(preferredWidth, Math.max(220, vw - margin * 2))

  const anchorLeft = anchorRect?.left ?? 0
  const anchorRight = anchorRect?.right ?? anchorLeft
  const anchorTop = anchorRect?.top ?? 0
  const anchorBottom = anchorRect?.bottom ?? anchorTop
  const anchorWidth = anchorRect?.width ?? Math.max(0, anchorRight - anchorLeft)

  const spaceRight = vw - anchorRight - gap - margin
  const spaceLeft = anchorLeft - gap - margin
  const spaceBelow = vh - anchorBottom - gap - margin
  const spaceAbove = anchorTop - gap - margin

  const sideMaxHeight = Math.min(preferredMaxHeight, Math.max(180, vh - margin * 2))

  if (spaceRight >= width) {
    const measuredHeight = Math.min(options.height ?? sideMaxHeight, sideMaxHeight)
    return {
      placement: 'right',
      width,
      maxHeight: sideMaxHeight,
      left: anchorRight + gap,
      top: clamp(anchorTop, margin, Math.max(margin, vh - margin - measuredHeight)),
    }
  }

  if (spaceLeft >= width) {
    const measuredHeight = Math.min(options.height ?? sideMaxHeight, sideMaxHeight)
    return {
      placement: 'left',
      width,
      maxHeight: sideMaxHeight,
      left: anchorLeft - gap - width,
      top: clamp(anchorTop, margin, Math.max(margin, vh - margin - measuredHeight)),
    }
  }

  const centeredLeft = anchorLeft + (anchorWidth - width) / 2
  const left = clamp(centeredLeft, margin, Math.max(margin, vw - margin - width))
  const stackedCap = Math.min(preferredMaxHeight, 420)

  if (spaceBelow >= spaceAbove) {
    const maxHeight = Math.min(stackedCap, Math.max(160, spaceBelow))
    const maxTop = Math.max(margin, vh - margin - maxHeight)
    return {
      placement: 'bottom',
      width,
      maxHeight,
      left,
      top: clamp(anchorBottom + gap, margin, maxTop),
    }
  }

  const maxHeight = Math.min(stackedCap, Math.max(160, spaceAbove))
  const measuredHeight = Math.min(options.height ?? maxHeight, maxHeight)
  return {
    placement: 'top',
    width,
    maxHeight,
    left,
    top: Math.max(margin, anchorTop - gap - measuredHeight),
  }
}
