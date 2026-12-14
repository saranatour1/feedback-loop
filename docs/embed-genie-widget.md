# Add the feedback widget to your site

This guide is for site owners adding the Feedback Loop widget to their own website. The widget is one script tag. It adds a **Feedback** button to the corner of the page. The button opens a small panel where visitors pick a type (bug report, critical issue, feature request or feedback), write a message and, if they want a reply, leave an email. Messages land in your **Inbox**.

It needs no package and no build step. It works on any page where you can edit the HTML.

## 1. Copy the snippet

Sign in to Feedback Loop, open **Your sites**, and pick your site. The **Widget** card has the snippet, already filled in for that site:

```html
<script
  src="https://<your Feedback Loop app>/genie.js"
  data-site="ACME"
  data-endpoint="https://<your deployment>.convex.site/widget/feedback"
  async
></script>
```

Paste it just before the closing `</body>` tag, not in `<head>`. Keep it a plain script: with `type="module"` the widget doesn't start. The card's options add these attributes for you:

| Attribute         | Value                                                                                                                                                                              | Default                                |
| ----------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------- |
| `data-site`       | Your site's code. Required.                                                                                                                                                        |                                        |
| `data-endpoint`   | Where messages are sent. Required.                                                                                                                                                 |                                        |
| `data-accent`     | Any CSS color for the **Feedback** and **Send** buttons. Text on them is white, so pick a dark enough color. A value that isn't a valid color is ignored.                          | Near-black, or near-white in dark mode |
| `data-position`   | `bottom-right` or `bottom-left`                                                                                                                                                    | `bottom-right`                         |
| `data-categories` | A comma-separated subset of `bug,critical,feature,feedback`, to offer only some types. Unknown types are ignored. They always show in that order, and the first one starts picked. | All four                               |

### React and other frameworks

Load the same script once per page. In Next.js, for example:

```tsx
import Script from 'next/script'

export function FeedbackWidget() {
  return (
    <Script
      src="https://<your Feedback Loop app>/genie.js"
      data-site="ACME"
      data-endpoint="https://<your deployment>.convex.site/widget/feedback"
      strategy="afterInteractive"
    />
  )
}
```

Render `<FeedbackWidget />` once in the root layout.

The widget adds itself once per page, so loading the script twice is harmless.

## 2. Allow your site's addresses

The site code sits in your page's HTML, so anyone can read it. To stop other sites from sending messages with your code, the inbox only accepts messages from the **allowed origins** listed on the Widget card.

- Your site's URL is always allowed.
- Add every other address the widget runs on: `https://www.example.com` as well as `https://example.com`, a staging domain, or `http://localhost:3000` while you test.
- An origin must match exactly, including `http` or `https` and the port. A site can have up to 10 extra origins.

A message from any other address is refused, and the visitor sees why in the panel.

This stops other websites from using your code. It doesn't stop someone sending messages from a script, which can claim any origin. The limit of 20 messages a minute per site keeps that in check.

## 3. Say who is signed in (optional)

If people sign in to your site, tell the widget who they are. Their name, your ID for them and any fields you add (a plan, a company, a role) show on their messages in the inbox, so you know who wrote in without asking. The panel shows "Sending as" with their name, so they know too.

On pages your server renders for the signed-in person, add `data-user-*` attributes to the snippet. `data-user-id` and `data-user-name` are the ID and name. Every other `data-user-<field>` becomes a field. HTML lowercases attribute names, so `data-user-companyName` becomes the field `companyname`:

```html
<script
  src="https://<your Feedback Loop app>/genie.js"
  data-site="ACME"
  data-endpoint="https://<your deployment>.convex.site/widget/feedback"
  data-user-id="u_42"
  data-user-name="Jo Smith"
  data-user-plan="Pro"
  async
></script>
```

In an app where people sign in and out without a page load, call `FeedbackLoop.identify` instead:

```js
// After sign-in.
FeedbackLoop.identify({
  id: user.id,
  name: user.name,
  fields: { plan: user.plan, company: user.company },
})

// After sign-out.
FeedbackLoop.identify(null)
```

The widget loads with `async`, so it may not be there yet when your sign-in code runs. Add this before your first call, and the widget picks the user up when it loads:

```js
window.FeedbackLoop ??= {
  identify(user) {
    this.user = user
  },
}
```

A call to `identify` wins over the attributes, including `identify(null)`.

In TypeScript, add a file such as `feedback-loop.d.ts` so these calls compile:

```ts
type FeedbackLoopUser = {
  id?: string | number
  name?: string
  fields?: Record<string, string | number | boolean>
}

declare global {
  // eslint-disable-next-line no-var
  var FeedbackLoop:
    | {
        user?: FeedbackLoopUser | null
        identify(user: FeedbackLoopUser | null): void
      }
    | undefined
}

export {}
```

Then write the calls as `FeedbackLoop?.identify(...)`, since TypeScript can't know the widget has loaded.

**These details aren't verified.** Your page sends them, and anyone can change a page in their own browser, so the inbox marks them **Signed in** as a hint rather than proof. Don't act on them for anything that needs to be sure who someone is, such as account changes or refunds.

Limits: IDs up to 200 characters, names up to 120, and up to 10 fields with names up to 40 and values up to 200. Numbers and true/false are sent as text, and any other kind of value is left out. Anything longer is cut, with a warning in the browser console.

## 4. Check it works

1. Open your site and click **Feedback** in the corner.
2. Pick a type, write a message and send it. The panel says it was sent and closes.
3. Open **Inbox** in Feedback Loop. The message is at the top, tagged with its type, the page it came from, the email if one was given, and who was signed in if you set that up.

No **Feedback** button? Open the browser console. The widget's messages start with `[genie]`, and it says so there if `data-site` or `data-endpoint` is missing.

## Good to know

- **It can't clash with your styles.** The widget draws inside its own shadow root, so your CSS doesn't reach it and its CSS doesn't reach your page.
- **It follows the visitor's settings.** It switches to dark colors when their system is in dark mode, and skips the opening animation when they've asked for reduced motion. It follows the system setting, not a theme switch on your site, and there's no option to force light or dark.
- **It's keyboard friendly.** While the panel has focus, Escape closes it and puts focus back on the button.
- **What's sent:** the type, the message, the email if given, the full address of the page, and the signed-in user if your site passes one in. The address includes anything after `?` or `#`, so tokens or emails in your URLs reach the inbox too. Nothing else is collected and no cookies are set.
- **Limits:** messages can be up to 2,000 characters. Each site accepts up to 20 messages a minute, to stop floods.
- **Your code doesn't change** when you edit the site, so snippets you've already published keep working. If you change the site's URL to a new address, add the old one under allowed origins while the widget still runs there, or messages from it are refused.

## For whoever runs Feedback Loop

- `CONVEX_SITE_URL` is provided by Convex and fills in `data-endpoint`.
- Set `SITE_URL` on the deployment to the app's public address so the card shows the full `src` for `genie.js`. Until it's set, the card uses the address the app is open on.
