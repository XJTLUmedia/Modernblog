// The bundled reader registers custom elements in the page. It receives no extension privileges.
chrome.action.onClicked.addListener(async (tab) => {
  if (typeof tab.id !== 'number') return
  const tabId = tab.id
  try {
    await chrome.scripting.executeScript({ target: { tabId }, world: 'MAIN', files: ['quiz-page.js'] })
    await chrome.action.setBadgeText({ tabId, text: '' })
    await chrome.action.setTitle({ tabId, title: 'Quiz this article' })
  } catch {
    await chrome.action.setBadgeText({ tabId, text: '!' })
    await chrome.action.setTitle({
      tabId,
      title: 'Open an ordinary web article. This page does not allow extensions.',
    })
  }
})
