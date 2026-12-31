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
  } else {
    el.dataset.source = '#article-text'
    el.dataset.quiz = JSON.stringify(JSON.parse(document.getElementById('tutorial-data').textContent).quiz)
  }
  document.getElementById('practice').replaceChildren(el)
  generated.setAttribute('aria-pressed', String(automatic))
  reviewed.setAttribute('aria-pressed', String(!automatic))
  document.getElementById('edit-quiz').href = 'studio.html?tutorial=' + (automatic ? 'auto' : 'cache')
}
generated.onclick = () => showQuiz(true)
reviewed.onclick = () => showQuiz(false)
if (location.hostname !== 'xjtlumedia.github.io') {
  document.getElementById('snippet').textContent = '<script defer src="./modern-quiz-auto.js"></script>'
  document.getElementById('hosting').textContent = 'Download the script and place it beside your article, or change the script path to match your site. Article text stays in the browser.'
}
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


// An imported reading temporarily hides the built-in example. Restore it
// before following a first-run link so repeat visitors don't hit a dead anchor.
for (const link of document.querySelectorAll('[data-try-example]')) {
  link.addEventListener('click', () => {
    if (document.getElementById('sample-lesson').hidden) {
      document.getElementById('restore-lesson').click()
    }
  })
}
