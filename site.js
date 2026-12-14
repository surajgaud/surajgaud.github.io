const root = document.documentElement
const toggle = document.querySelector('#themeToggle')
const dark = () => getComputedStyle(root).colorScheme === 'dark'
function nameTheme() {
    toggle.title = toggle.ariaLabel = dark() ? 'Use light theme' : 'Use dark theme'
}
toggle.hidden = false
nameTheme()
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', nameTheme)
toggle.addEventListener('click', () => {
    root.dataset.theme = dark() ? 'light' : 'dark'
    try { localStorage.setItem('sg-theme',root.dataset.theme) } catch {}
    nameTheme()
})

// Count one visit across pages and tabs until 30 minutes of inactivity.
// No visitor ID, page URL or referrer is sent to the counter.
async function recordVisit() {
    const key = 'sg-visit'
    const now = Date.now()
    const age = now - Number(localStorage.getItem(key))
    const returning = age >= 0 && age < 30 * 60 * 1000
    // Check storage before sending. Skip counting when storage is disabled.
    localStorage.setItem(key, String(now))
    const operation = returning ? 'get' : 'hit'
    const response = await fetch('https://abacus.jasoncameron.dev/'+operation+'/surajgaud-github-io/site-visits-2026', {
        cache:'no-store', credentials:'omit', referrerPolicy:'no-referrer',
        signal: AbortSignal.timeout(5000)
    })
    if (!response.ok) return
    const { value } = await response.json()
    if (!Number.isSafeInteger(value) || value < 1) return
    const count = document.querySelector('#visits')
    count.textContent = value.toLocaleString('en-US') + (value === 1 ? ' site visit' : ' site visits')
    count.hidden = false
}

function countIfVisible() {
    if (document.visibilityState !== 'visible') return
    document.removeEventListener('visibilitychange',countIfVisible)
    const request = navigator.locks ? navigator.locks.request('sg-visit',recordVisit) : recordVisit()
    request.catch(() => {}) // The footer stays usable offline or when blocked.
}
if (location.origin === 'https://surajgaud.github.io' &&
    navigator.doNotTrack !== '1' && !navigator.globalPrivacyControl) {
    document.addEventListener('visibilitychange',countIfVisible)
    countIfVisible()
}
