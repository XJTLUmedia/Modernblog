import Split from 'split.js'

// Keep the quiz next to its source without taking over the browser's scroll position.
export function splitReader(quiz: HTMLElement, article: HTMLElement) {
  const desktop = matchMedia('(min-width: 820px)')
  let split: Split.Instance | undefined
  let fraction = 44
  const resize = () => {
    if (!desktop.matches) {
      split?.destroy()
      split = undefined
      return
    }
    if (split) return
    const gutter = document.createElement('div')
    gutter.className = 'reading-divider'
    gutter.tabIndex = 0
    gutter.setAttribute('role', 'separator')
    gutter.setAttribute('aria-orientation', 'vertical')
    gutter.setAttribute('aria-label', 'Quiz width')
    gutter.setAttribute('aria-controls', quiz.id)
    gutter.title = 'Drag or use arrow keys to resize. Double-click to reset.'
    function limits() {
      const usable = Math.max(1, (quiz.parentElement?.clientWidth || 1) - 16)
      const min = Math.ceil(32000 / usable)
      const max = 100 - Math.ceil(30000 / usable)
      gutter.setAttribute('aria-valuemin', String(min))
      gutter.setAttribute('aria-valuemax', String(max))
      return { min, max }
    }
    function update(size: number) {
      fraction = size
      gutter.setAttribute('aria-valuenow', String(Math.round(size)))
      gutter.setAttribute('aria-valuetext', Math.round(size) + '% for the quiz')
    }
    function move(size: number) {
      const { min, max } = limits()
      update(Math.max(min, Math.min(max, size)))
      split?.setSizes([fraction, 100 - fraction])
    }
    move(fraction)
    gutter.ondblclick = () => move(44)
    gutter.onkeydown = event => {
      const delta = event.shiftKey ? 10 : 3
      if (event.key === 'ArrowLeft') move(fraction - delta)
      else if (event.key === 'ArrowRight') move(fraction + delta)
      else if (event.key === 'Home') move(0)
      else if (event.key === 'End') move(100)
      else if (event.key === 'Enter') move(44)
      else return
      event.preventDefault()
    }
    split = Split([quiz, article], {
      minSize: [320, 300], sizes: [fraction, 100 - fraction], gutterSize: 16, snapOffset: 0,
      gutter: () => gutter,
      onDrag: sizes => update(sizes[0]),
      onDragEnd: sizes => update(sizes[0]),
    })
    const observer = new ResizeObserver(() => { if (split) move(fraction) })
    observer.observe(quiz.parentElement!)
    disconnect = () => observer.disconnect()
  }
  let disconnect = () => {}
  function layout() {
    if (!desktop.matches) disconnect()
    resize()
  }
  desktop.addEventListener('change', layout)
  layout()
  return () => {
    disconnect()
    split?.destroy()
    split = undefined
    desktop.removeEventListener('change', layout)
  }
}
