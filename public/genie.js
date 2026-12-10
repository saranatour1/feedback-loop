// @ts-check
// Feedback Loop's embeddable widget. Add it to any page with:
//
//   <script src="https://<your app>/genie.js" data-site="ACME"
//     data-endpoint="https://<deployment>.convex.site/widget/feedback" async></script>
//
// Optional: data-accent (a CSS color for the button), data-position
// ("bottom-right" or "bottom-left"), data-categories (a comma-separated subset
// of bug,critical,feature,feedback). Everything renders in a shadow root, so
// the host page's CSS can't reach it.
//
// To say who is signed in, add data-user-id, data-user-name and any other
// data-user-<field> attributes, or call FeedbackLoop.identify({ id, name,
// fields }) from the page, and FeedbackLoop.identify(null) on sign-out. A page
// that may call it before this script loads can set a stub first:
//
//   window.FeedbackLoop ??= { identify(user) { this.user = user } }
;(() => {
  const script = document.currentScript
  if (!(script instanceof HTMLScriptElement)) return
  const { site, endpoint } = script.dataset
  if (!site || !endpoint) {
    console.warn('[genie] data-site and data-endpoint are required.')
    return
  }
  // One widget per page, even if the snippet is pasted twice.
  if (document.querySelector('[data-feedback-genie]')) return

  const icon = (/** @type {string} */ paths) =>
    `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`
  const icons = {
    sparkles: icon(
      '<path d="M9.94 15.5A2 2 0 0 0 8.5 14.06l-6.14-1.58a.5.5 0 0 1 0-.96L8.5 9.94A2 2 0 0 0 9.94 8.5l1.58-6.14a.5.5 0 0 1 .96 0L14.06 8.5A2 2 0 0 0 15.5 9.94l6.14 1.58a.5.5 0 0 1 0 .96L15.5 14.06a2 2 0 0 0-1.44 1.44l-1.58 6.14a.5.5 0 0 1-.96 0z"/>',
    ),
    close: icon('<path d="M18 6 6 18"/><path d="m6 6 12 12"/>'),
    send: icon('<path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/>'),
    check: icon('<path d="M20 6 9 17l-5-5"/>'),
  }

  const allCategories = [
    {
      id: 'bug',
      label: 'Bug report',
      hint: 'What happened, and what did you expect instead?',
      icon: icon(
        '<path d="m8 2 1.88 1.88"/><path d="M14.12 3.88 16 2"/><path d="M9 7.13v-1a3 3 0 1 1 6 0v1"/><path d="M12 20c-3.3 0-6-2.7-6-6v-3a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v3c0 3.3-2.7 6-6 6"/><path d="M12 20v-9"/><path d="M6.53 9C4.6 8.8 3 7.1 3 5"/><path d="M6 13H2"/><path d="M3 21c0-2.1 1.7-3.9 3.8-4"/><path d="M20.97 5c0 2.1-1.6 3.8-3.5 4"/><path d="M22 13h-4"/><path d="M17.2 17c2.1.1 3.8 1.9 3.8 4"/>',
      ),
    },
    {
      id: 'critical',
      label: 'Critical issue',
      hint: 'What is broken? This goes to the top of the inbox.',
      icon: icon(
        '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4"/><path d="M12 17h.01"/>',
      ),
    },
    {
      id: 'feature',
      label: 'Feature request',
      hint: 'What would you like to be able to do?',
      icon: icon(
        '<path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5"/><path d="M9 18h6"/><path d="M10 22h4"/>',
      ),
    },
    {
      id: 'feedback',
      label: 'Feedback',
      hint: 'What is on your mind?',
      icon: icon(
        '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
      ),
    },
  ]
  const wanted = (script.dataset.categories ?? '')
    .split(',')
    .map((id) => id.trim())
    .filter(Boolean)
  const shown = wanted.length
    ? allCategories.filter((c) => wanted.includes(c.id))
    : allCategories
  const categories = shown.length ? shown : allCategories
  const position = script.dataset.position === 'bottom-left' ? 'left' : 'right'

  // Colors follow Feedback Loop's own tokens: neutral surfaces, and the
  // destructive, warning, info and success hues for the four categories.
  const css = `
:host { all: initial; }
.wrap {
  --fg: #262626; --muted: #686868; --bg: #fff; --border: rgb(0 0 0 / 8%);
  --input: rgb(0 0 0 / 12%); --ring: #a3a3a3; --accent: #262626; --accent-fg: #fafafa;
  --critical: #ef4444; --critical-fg: #b91c1c; --bug: #f59e0b; --bug-fg: #b45309;
  --feature: #3b82f6; --feature-fg: #1d4ed8; --feedback: #10b981; --feedback-fg: #047857;
  --tint: 8%; --soft: rgb(0 0 0 / 4%);
  position: fixed; bottom: 20px; right: 20px; z-index: 2147483000;
  color: var(--fg); font: 14px/1.45 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  -webkit-font-smoothing: antialiased;
}
.wrap[data-position="left"] { right: auto; left: 20px; }
@media (prefers-color-scheme: dark) {
  .wrap {
    --fg: #f5f5f5; --muted: #a3a3a3; --bg: #1a1a1a; --border: rgb(255 255 255 / 8%);
    --input: rgb(255 255 255 / 12%); --ring: #737373; --accent: #f5f5f5; --accent-fg: #262626;
    --critical-fg: #f87171; --bug-fg: #fbbf24; --feature-fg: #60a5fa; --feedback-fg: #34d399;
    --tint: 16%; --soft: rgb(255 255 255 / 8%);
  }
}
*, *::before, *::after { box-sizing: border-box; }
button, input, textarea { font: inherit; color: inherit; }
button { cursor: pointer; }
:focus-visible { outline: 2px solid var(--ring); outline-offset: 2px; }
svg { flex: none; }
[hidden] { display: none !important; }
.launcher {
  display: flex; align-items: center; gap: 8px; height: 48px; padding: 0 18px 0 14px;
  border: 0; border-radius: 999px; background: var(--accent); color: var(--accent-fg);
  font-weight: 600; box-shadow: 0 8px 24px rgb(0 0 0 / 20%); transition: transform .15s ease;
}
.launcher:hover { transform: translateY(-2px); }
.wrap[data-position="left"] .launcher { margin-right: auto; }
.panel {
  position: absolute; bottom: calc(100% + 12px); right: 0;
  width: min(360px, calc(100vw - 40px)); max-height: calc(100vh - 110px); overflow: auto;
  padding: 18px; background: var(--bg); border: 1px solid var(--border); border-radius: 18px;
  box-shadow: 0 24px 60px rgb(0 0 0 / 18%), 0 2px 6px rgb(0 0 0 / 6%);
}
.wrap[data-position="left"] .panel { right: auto; left: 0; }
.form, .done { display: flex; flex-direction: column; gap: 16px; }
.head { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; }
h2 { margin: 0; font-size: 16px; font-weight: 700; }
p { margin: 0; }
.sub, .muted { color: var(--muted); font-weight: 400; }
.sub { margin-top: 2px; font-size: 13px; }
.close { display: grid; place-items: center; width: 36px; height: 36px; border: 0; border-radius: 10px; background: var(--soft); }
fieldset { margin: 0; padding: 0; border: 0; min-width: 0; }
legend, .label { padding: 0; margin-bottom: 8px; font-size: 13px; font-weight: 600; }
.grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
.cat {
  position: relative; display: flex; align-items: center; gap: 6px; min-height: 48px; padding: 0 10px;
  border: 1.5px solid var(--input); border-radius: 12px; font-size: 13px; font-weight: 600; cursor: pointer;
  color: var(--muted);
}
.cat input { position: absolute; inset: 0; opacity: 0; margin: 0; cursor: pointer; }
.cat:has(input:focus-visible) { outline: 2px solid var(--ring); outline-offset: 2px; }
${categories
  .map(
    ({ id }) =>
      `.cat[data-cat="${id}"]:has(input:checked) { border-color: var(--${id}); color: var(--${id}-fg); background: color-mix(in srgb, var(--${id}) var(--tint), transparent); }`,
  )
  .join('\n')}
.field { display: flex; flex-direction: column; gap: 6px; font-size: 13px; font-weight: 600; }
textarea, input[type="email"] {
  width: 100%; padding: 10px 12px; border: 1px solid var(--input); border-radius: 12px;
  background: transparent; font-size: 14px; font-weight: 400;
}
textarea { resize: none; line-height: 1.45; }
input[type="email"] { min-height: 44px; padding-block: 0; }
.error { color: var(--critical-fg); font-size: 13px; }
.foot { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
.page { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--muted); font-size: 12px; }
.send {
  flex: none; display: inline-flex; align-items: center; gap: 8px; min-height: 44px; padding: 0 16px;
  border: 0; border-radius: 12px; background: var(--accent); color: var(--accent-fg); font-weight: 600;
}
.send[aria-busy="true"] { opacity: .64; cursor: progress; }
.done { align-items: center; padding: 28px 8px 20px; text-align: center; }
.done h2:focus { outline: none; }
.tick { display: grid; place-items: center; width: 52px; height: 52px; border-radius: 50%; color: var(--feedback-fg); background: color-mix(in srgb, var(--feedback) var(--tint), transparent); }
.in { animation: genie-in .5s cubic-bezier(.2, .8, .2, 1) both; }
.out { animation: genie-out .38s cubic-bezier(.6, 0, .8, .4) both; }
.wrap[data-position="left"] .in { animation-name: genie-in-left; }
.wrap[data-position="left"] .out { animation-name: genie-out-left; }
@keyframes genie-in {
  0% { opacity: 0; transform: scale(.36, .04); clip-path: polygon(0 0, 100% 0, 88% 100%, 76% 100%); filter: blur(6px); }
  35% { opacity: 1; transform: scale(.74, .36); clip-path: polygon(4% 0, 100% 0, 90% 100%, 60% 100%); filter: blur(2px); }
  70% { transform: scale(1, .92); clip-path: polygon(0 0, 100% 0, 98% 100%, 18% 100%); filter: blur(0); }
  100% { opacity: 1; transform: none; clip-path: polygon(-20% -20%, 120% -20%, 120% 120%, -20% 120%); filter: none; }
}
@keyframes genie-out {
  0% { opacity: 1; transform: none; clip-path: polygon(-20% -20%, 120% -20%, 120% 120%, -20% 120%); filter: none; }
  30% { transform: scale(1, .92); clip-path: polygon(0 0, 100% 0, 98% 100%, 18% 100%); filter: blur(0); }
  65% { opacity: 1; transform: scale(.74, .36); clip-path: polygon(4% 0, 100% 0, 90% 100%, 60% 100%); filter: blur(2px); }
  100% { opacity: 0; transform: scale(.36, .04); clip-path: polygon(0 0, 100% 0, 88% 100%, 76% 100%); filter: blur(6px); }
}
@keyframes genie-in-left {
  0% { opacity: 0; transform: scale(.36, .04); clip-path: polygon(0 0, 100% 0, 24% 100%, 12% 100%); filter: blur(6px); }
  35% { opacity: 1; transform: scale(.74, .36); clip-path: polygon(0 0, 96% 0, 40% 100%, 10% 100%); filter: blur(2px); }
  70% { transform: scale(1, .92); clip-path: polygon(0 0, 100% 0, 82% 100%, 2% 100%); filter: blur(0); }
  100% { opacity: 1; transform: none; clip-path: polygon(-20% -20%, 120% -20%, 120% 120%, -20% 120%); filter: none; }
}
@keyframes genie-out-left {
  0% { opacity: 1; transform: none; clip-path: polygon(-20% -20%, 120% -20%, 120% 120%, -20% 120%); filter: none; }
  30% { transform: scale(1, .92); clip-path: polygon(0 0, 100% 0, 82% 100%, 2% 100%); filter: blur(0); }
  65% { opacity: 1; transform: scale(.74, .36); clip-path: polygon(0 0, 96% 0, 40% 100%, 10% 100%); filter: blur(2px); }
  100% { opacity: 0; transform: scale(.36, .04); clip-path: polygon(0 0, 100% 0, 24% 100%, 12% 100%); filter: blur(6px); }
}
@media (prefers-reduced-motion: reduce) {
  .in, .out { animation-duration: 1ms; }
  .launcher { transition: none; }
}`

  const host = document.createElement('div')
  host.setAttribute('data-feedback-genie', '')
  const root = host.attachShadow({ mode: 'open' })
  // Only fixed markup goes through innerHTML; anything from the page or the
  // server is set with textContent or properties below.
  root.innerHTML = `<style>${css}</style>
<div class="wrap" data-position="${position}">
  <section class="panel" id="panel" role="dialog" aria-labelledby="title" hidden>
    <form class="form" novalidate>
      <div class="head">
        <div>
          <h2 id="title">Send a message</h2>
          <p class="sub">It goes straight to the site owner.</p>
          <p class="sub who" hidden></p>
        </div>
        <button type="button" class="close" aria-label="Close">${icons.close}</button>
      </div>
      <fieldset>
        <legend>What is it about?</legend>
        <div class="grid">
          ${categories
            .map(
              (c, i) =>
                `<label class="cat" data-cat="${c.id}"><input type="radio" name="category" value="${c.id}"${i === 0 ? ' checked' : ''}>${c.icon}<span>${c.label}</span></label>`,
            )
            .join('')}
        </div>
      </fieldset>
      <label class="field">Message
        <textarea name="text" rows="4" maxlength="2000"></textarea>
      </label>
      <label class="field"><span>Email <span class="muted">(optional, if you want a reply)</span></span>
        <input type="email" name="email" maxlength="254" autocomplete="email" placeholder="you@example.com">
      </label>
      <p class="error" role="alert" hidden></p>
      <div class="foot">
        <span class="page"></span>
        <button type="submit" class="send">Send ${icons.send}</button>
      </div>
    </form>
    <div class="done" hidden>
      <span class="tick">${icons.check}</span>
      <h2 tabindex="-1">Sent. Thank you!</h2>
      <p class="sub done-text"></p>
    </div>
  </section>
  <button type="button" class="launcher" aria-expanded="false" aria-controls="panel"></button>
</div>`

  /**
   * @template {Element} T
   * @param {string} selector
   * @param {{ new (): T }} type
   * @returns {T}
   */
  const $ = (selector, type) => {
    const el = root.querySelector(selector)
    if (!(el instanceof type)) throw new Error(`[genie] missing ${selector}`)
    return el
  }
  const wrap = $('.wrap', HTMLDivElement)
  const panel = $('.panel', HTMLElement)
  const form = $('form', HTMLFormElement)
  const launcher = $('.launcher', HTMLButtonElement)
  const closeButton = $('.close', HTMLButtonElement)
  const textarea = $('textarea', HTMLTextAreaElement)
  const email = $('input[type="email"]', HTMLInputElement)
  const error = $('.error', HTMLParagraphElement)
  const send = $('.send', HTMLButtonElement)
  const page = $('.page', HTMLSpanElement)
  const done = $('.done', HTMLDivElement)
  const doneTitle = $('.done h2', HTMLHeadingElement)
  const doneText = $('.done-text', HTMLParagraphElement)
  const who = $('.who', HTMLParagraphElement)

  // The same limits the inbox stores. Anything longer is cut here, so a
  // visitor's message is never refused because of what the page passed in.
  const userLimits = { id: 200, name: 120, fields: 10, key: 40, value: 200 }

  /**
   * @typedef {{ id?: string, name?: string, fields?: Record<string, string> }} User
   */

  /**
   * @param {unknown} value
   * @param {number} max
   */
  const asText = (value, max) => {
    if (!['string', 'number', 'boolean'].includes(typeof value)) return ''
    const text = String(value).trim()
    if (text.length > max) {
      console.warn(`[genie] Cut a user value to ${max} characters.`)
    }
    return text.slice(0, max)
  }

  /**
   * @param {unknown} input
   * @returns {User | null}
   */
  const cleanUser = (input) => {
    if (typeof input !== 'object' || input === null) return null
    const { id, name, fields } = /** @type {Record<string, unknown>} */ (input)
    const entries =
      typeof fields === 'object' && fields !== null ? Object.entries(fields) : []
    if (entries.length > userLimits.fields) {
      console.warn(`[genie] Only the first ${userLimits.fields} user fields are sent.`)
    }
    /** @type {Record<string, string>} */
    const kept = {}
    for (const [key, value] of entries.slice(0, userLimits.fields)) {
      const k = asText(key, userLimits.key)
      const v = asText(value, userLimits.value)
      if (k && v) kept[k] = v
    }
    /** @type {User} */
    const user = {}
    const cleanId = asText(id, userLimits.id)
    const cleanName = asText(name, userLimits.name)
    if (cleanId) user.id = cleanId
    if (cleanName) user.name = cleanName
    if (Object.keys(kept).length > 0) user.fields = kept
    return Object.keys(user).length > 0 ? user : null
  }

  const userFromAttributes = () => {
    /** @type {Record<string, string>} */
    const fields = {}
    for (const { name, value } of Array.from(script.attributes)) {
      const key = /^data-user-(.+)$/.exec(name)?.[1]
      if (key && key !== 'id' && key !== 'name') fields[key] = value
    }
    return cleanUser({
      id: script.dataset.userId,
      name: script.dataset.userName,
      fields,
    })
  }

  const globals = /** @type {Record<string, unknown>} */ (
    /** @type {unknown} */ (window)
  )
  const stub = globals.FeedbackLoop
  // A stub's identify() call, even with null, wins over the attributes: the
  // page ran it after the snippet was written.
  let user =
    typeof stub === 'object' && stub !== null && 'user' in stub
      ? cleanUser(stub.user)
      : userFromAttributes()

  const showUser = () => {
    who.textContent = user?.name ? `Sending as ${user.name}` : ''
    who.hidden = !user?.name
  }
  showUser()

  globals.FeedbackLoop = {
    /** @param {unknown} next The signed-in user, or null after sign-out. */
    identify(next) {
      user = cleanUser(next)
      showUser()
    },
  }

  const accent = script.dataset.accent
  if (accent && CSS.supports('color', accent)) {
    wrap.style.setProperty('--accent', accent)
    wrap.style.setProperty('--accent-fg', '#fff')
  }

  const selected = () => {
    const checked = form.querySelector('input[name="category"]:checked')
    const id = checked instanceof HTMLInputElement ? checked.value : ''
    return categories.find((c) => c.id === id) ?? categories[0]
  }
  const showHint = () => {
    textarea.placeholder = selected().hint
  }
  form.addEventListener('change', showHint)
  showHint()

  /** @param {boolean} open */
  const setLauncher = (open) => {
    launcher.setAttribute('aria-expanded', String(open))
    launcher.innerHTML = open
      ? `${icons.close}<span>Close</span>`
      : `${icons.sparkles}<span>Feedback</span>`
  }
  setLauncher(false)

  // The panel funnels out of the launcher, so the animation grows from the
  // launcher's middle.
  const aimAtLauncher = () => {
    const fromEdge = launcher.offsetWidth / 2
    const x = position === 'left' ? fromEdge : panel.offsetWidth - fromEdge
    const y = 12 + launcher.offsetHeight / 2
    panel.style.transformOrigin = `${x}px calc(100% + ${y}px)`
  }

  let closeTimer = 0
  const isOpen = () => !panel.hidden && !panel.classList.contains('out')

  const open = () => {
    window.clearTimeout(closeTimer)
    page.textContent = location.host + location.pathname
    form.hidden = false
    done.hidden = true
    panel.hidden = false
    panel.classList.remove('out')
    panel.classList.add('in')
    aimAtLauncher()
    setLauncher(true)
    const checked = form.querySelector('input[name="category"]:checked')
    if (checked instanceof HTMLInputElement) checked.focus()
  }

  const close = () => {
    if (!isOpen()) return
    const hadFocus = root.activeElement !== null
    panel.classList.remove('in')
    panel.classList.add('out')
    setLauncher(false)
    const finish = () => {
      window.clearTimeout(closeTimer)
      panel.removeEventListener('animationend', finish)
      if (!panel.classList.contains('out')) return
      panel.hidden = true
      panel.classList.remove('out')
    }
    panel.addEventListener('animationend', finish)
    // In case the animation never runs, e.g. in a background tab.
    closeTimer = window.setTimeout(finish, 600)
    if (hadFocus) launcher.focus()
  }

  launcher.addEventListener('click', () => (isOpen() ? close() : open()))
  closeButton.addEventListener('click', close)
  wrap.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && isOpen()) {
      event.stopPropagation()
      close()
    }
  })

  /** @param {string} message */
  const showError = (message) => {
    error.textContent = message
    error.hidden = !message
  }

  let sending = false
  form.addEventListener('submit', async (event) => {
    event.preventDefault()
    if (sending) return
    const text = textarea.value.trim()
    if (!text) {
      showError('Write a message first.')
      textarea.focus()
      return
    }
    showError('')
    sending = true
    send.setAttribute('aria-busy', 'true')
    const category = selected()
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        mode: 'cors',
        credentials: 'omit',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          site,
          category: category.id,
          text,
          email: email.value.trim() || undefined,
          pageUrl: location.href,
          user: user ?? undefined,
        }),
      })
      if (!response.ok) {
        /** @type {unknown} */
        const body = await response.json().catch(() => null)
        const message =
          body !== null &&
          typeof body === 'object' &&
          'error' in body &&
          typeof body.error === 'string'
            ? body.error
            : "Couldn't send that. Try again in a moment."
        showError(message)
        return
      }
      form.reset()
      showHint()
      doneText.textContent = `It landed in the inbox, tagged ${category.label}.`
      form.hidden = true
      done.hidden = false
      doneTitle.focus()
      closeTimer = window.setTimeout(close, 1800)
    } catch {
      showError("Couldn't reach the inbox. Check your connection and try again.")
    } finally {
      sending = false
      send.removeAttribute('aria-busy')
    }
  })

  document.body.appendChild(host)
})()
