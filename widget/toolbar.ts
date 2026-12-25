import { install } from './auto-runtime'

// A user click grants access only to the active tab. No extension data crosses into the page.
install(null, true)
