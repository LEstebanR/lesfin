import { initPostHog } from './lib/analytics'

try {
  initPostHog()
} catch {
  // Analytics must never break the page it is watching.
}
