import { install } from './auto-runtime'

const script = document.currentScript instanceof HTMLScriptElement ? document.currentScript : null
if (!script?.hasAttribute('data-manual')) {
  const start = () => {
    if (!document.querySelector('modern-quiz-auto')) install(script)
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true })
  else start()
}
