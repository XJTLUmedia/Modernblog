// Chrome grants the extension access to the selected page on a toolbar click.
async function openStudy(tab) {
  if (typeof chrome.tabs.createSplit !== 'function') return false
  if ((tab.splitViewId ?? -1) >= 0) {
    try {
      return !!(await chrome.runtime.sendMessage({ kind: 'refresh-study', target: tab.id }))
    } catch {
      return false
    }
  }
  if (tab.pinned || (tab.groupId ?? -1) >= 0) return false
  try {
    // Inserting at the article's index keeps the live website on the right.
    const left = await chrome.tabs.create({
      windowId: tab.windowId,
      index: tab.index,
      active: false,
      splitWithTabId: tab.id,
      url: chrome.runtime.getURL('study.html') + '#' + tab.id,
    })
    if ((left.splitViewId ?? -1) >= 0) return true
    if (typeof left.id === 'number') await chrome.tabs.remove(left.id)
  } catch {
    // Not all browsers, tab groups or windows allow native split view.
  }
  return false
}

chrome.action.onClicked.addListener(async tab => {
  if (typeof tab.id !== 'number') return
  const tabId = tab.id
  try {
    if (tab.url && !/^https?:\/\//.test(tab.url || '')) throw new Error('Open a web article.')
    const [result] = await chrome.scripting.executeScript({
      target: { tabId },
      injectImmediately: true,
      func: () => {
        const generator = document.querySelector('#generate-form #article-url')
        if (generator && document.querySelector('#web-quiz') && document.querySelector('#web-passages')) {
          const generated = document.querySelector('#web-quiz modern-quiz')
          const focus = generated || generator
          focus.scrollIntoView({ block: 'center' })
          if (!generated) generator.focus({ preventScroll: true })
          return true
        }
        const embedded = document.querySelector('modern-quiz-auto,modern-quiz')
        if (!embedded?.getClientRects().length) return false
        embedded.scrollIntoView({ block: 'center' })
        return true
      },
    })
    if (!result?.result && !(await openStudy(tab))) {
      await chrome.scripting.executeScript({
        target: { tabId }, injectImmediately: true, world: 'MAIN', files: ['quiz-page.js'],
      })
    }
    await chrome.action.setBadgeText({ tabId, text: '' })
    await chrome.action.setTitle({ tabId, title: 'Quiz this article' })
  } catch {
    await chrome.action.setBadgeText({ tabId, text: '!' })
    await chrome.action.setTitle({
      tabId, title: 'Open an ordinary web article. This page does not allow extensions.',
    })
  }
})
