import * as React from 'react'

const mobile = '(max-width: 767px)'
function subscribe(callback: () => void) {
  const query = window.matchMedia(mobile)
  query.addEventListener('change', callback)
  return () => query.removeEventListener('change', callback)
}

export function useIsMobile() {
  return React.useSyncExternalStore(subscribe, () => window.matchMedia(mobile).matches, () => false)
}
