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

Paste it just before the closing `</body>` tag. The card's options add these attributes for you:

| Attribute         | Value                                                                                 | Default                                |
| ----------------- | ------------------------------------------------------------------------------------- | -------------------------------------- |
| `data-site`       | Your site's code. Required.                                                           |                                        |
| `data-endpoint`   | Where messages are sent. Required.                                                    |                                        |
| `data-accent`     | Any CSS color for the button. Text on it is white, so pick a dark enough color.       | Near-black, or near-white in dark mode |
| `data-position`   | `bottom-right` or `bottom-left`                                                       | `bottom-right`                         |
| `data-categories` | A comma-separated subset of `bug,critical,feature,feedback`, to offer only some types | All four                               |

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

A message from any other address is refused, and the visitor sees why in the panel.

## 3. Check it works

1. Open your site and click **Feedback** in the corner.
2. Pick a type, write a message and send it. The panel says it was sent and closes.
3. Open **Inbox** in Feedback Loop. The message is at the top, tagged with its type, the page it came from and the email if one was given.

## Good to know

- **It can't clash with your styles.** The widget draws inside its own shadow root, so your CSS doesn't reach it and its CSS doesn't reach your page.
- **It follows the visitor's settings.** It switches to dark colors when their system is in dark mode, and skips the opening animation when they've asked for reduced motion.
- **It's keyboard friendly.** Escape closes the panel and puts focus back on the button.
- **What's sent:** the type, the message, the email if given, and the address of the page. Nothing else is collected and no cookies are set.
- **Limits:** messages can be up to 2,000 characters. Each site accepts up to 20 messages a minute, to stop floods.
- **Your code doesn't change** when you edit the site, so snippets you've already published keep working.

## For whoever runs Feedback Loop

- `CONVEX_SITE_URL` is provided by Convex and fills in `data-endpoint`.
- Set `SITE_URL` on the deployment to the app's public address so the card shows the full `src` for `genie.js`. Until it's set, the card uses the address the app is open on.
