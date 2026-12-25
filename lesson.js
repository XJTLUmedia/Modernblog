const generated = document.getElementById('generated')
const reviewed = document.getElementById('reviewed')
function showQuiz(automatic) {
  const button = automatic ? generated : reviewed
  if (button.getAttribute('aria-pressed') === 'true') return
  const el = document.createElement(automatic ? 'modern-quiz-auto' : 'modern-quiz')
  el.setAttribute('theme', 'light')
  if (automatic) {
    el.dataset.source = '#article-text'
    el.dataset.id = 'modernblog-auto-cache'
  } else el.setAttribute('src', 'cache.json')
  document.getElementById('practice').replaceChildren(el)
  generated.setAttribute('aria-pressed', String(automatic))
  reviewed.setAttribute('aria-pressed', String(!automatic))
  document.getElementById('edit-quiz').href = 'studio.html?tutorial=' + (automatic ? 'auto' : 'cache')
}
generated.onclick = () => showQuiz(true)
reviewed.onclick = () => showQuiz(false)
document.getElementById('copy-script').onclick = async () => {
  const text = document.getElementById('snippet')
  const status = document.getElementById('copied')
  try {
    await navigator.clipboard.writeText(text.textContent)
    status.textContent = 'Copied. Paste into your page layout.'
  } catch {
    const range = document.createRange()
    range.selectNodeContents(text)
    const selection = window.getSelection()
    selection?.removeAllRanges()
    selection?.addRange(range)
    status.textContent = 'Select Copy in your browser to copy the script.'
  }
}
