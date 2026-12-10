import { defineApp } from "convex/server";
import { v } from "convex/values";
import auth from "@convex-dev/auth/convex.config.js";
import password from "@convex-dev/auth/components/password/convex.config.js";
import username from "@convex-dev/auth/components/username/convex.config.js";
import passkey from "@convex-dev/auth/components/passkey/convex.config.js";
import email from "@convex-dev/auth/components/email/convex.config.js";
import github from "@convex-dev/auth/components/github/convex.config.js";
import google from "@convex-dev/auth/components/google/convex.config.js";
import discord from "@convex-dev/auth/components/discord/convex.config.js";
import resend from "@convex-dev/resend/convex.config.js";
import workflow from "@convex-dev/workflow/convex.config.js";
import batchWorker from "@convex-dev/batch-worker/convex.config.js";
import linq from "@linqapp/convex/convex.config.js";

const app = defineApp({
  env: {
    // Frontend origin: OAuth redirect allowlist, magic-link landing page, passkey origin.
    SITE_URL: v.string().optional(),
    PASSKEY_RP_ID: v.string().optional(),
    PASSKEY_ORIGIN: v.string().optional(), // comma-separated for several origins
    RESEND_API_KEY: v.string().optional(), // unset in dev: magic-link sign-in is hidden
    AUTH_EMAIL_FROM: v.string().optional(),
    // OAuth apps. Required because the auth components declare CLIENT_ID and
    // CLIENT_SECRET as required, and Convex rejects binding an optional var to
    // them. Set to `unset` in dev to hide that provider on the sign-in page.
    AUTH_GITHUB_CLIENT_ID: v.string(),
    AUTH_GITHUB_CLIENT_SECRET: v.string(),
    AUTH_GOOGLE_CLIENT_ID: v.string(),
    AUTH_GOOGLE_CLIENT_SECRET: v.string(),
    AUTH_DISCORD_CLIENT_ID: v.string(),
    AUTH_DISCORD_CLIENT_SECRET: v.string(),
    // Linq (iMessage, RCS, SMS). Optional until messaging is wired up.
    LINQ_API_KEY: v.string().optional(),
    LINQ_BASE_URL: v.string().optional(), // e.g. a Linq sandbox origin
    LINQ_WEBHOOK_SECRET: v.string().optional(), // read by the app's webhook route, not the component
    // The Linq line people text, in E.164 (+15551234567). Shown on each site.
    LINQ_LINE_NUMBER: v.string().optional(),
  },
});

app.use(auth);
app.use(password);
app.use(username);
app.use(passkey);
app.use(email);
app.use(resend);
// Each callback is served at <CONVEX_SITE_URL><httpPrefix>/callback.
app.use(github, {
  httpPrefix: "/oauth/github",
  env: {
    CLIENT_ID: app.env.AUTH_GITHUB_CLIENT_ID,
    CLIENT_SECRET: app.env.AUTH_GITHUB_CLIENT_SECRET,
  },
});
app.use(google, {
  httpPrefix: "/oauth/google",
  env: {
    CLIENT_ID: app.env.AUTH_GOOGLE_CLIENT_ID,
    CLIENT_SECRET: app.env.AUTH_GOOGLE_CLIENT_SECRET,
  },
});
app.use(discord, {
  httpPrefix: "/oauth/discord",
  env: {
    CLIENT_ID: app.env.AUTH_DISCORD_CLIENT_ID,
    CLIENT_SECRET: app.env.AUTH_DISCORD_CLIENT_SECRET,
  },
});

// Durable multi-step functions. Mounts its own Workpool internally.
app.use(workflow);
// Self-looping workers that process queues stored in app tables.
app.use(batchWorker);
// The component can read only the env vars bound here; the webhook secret stays with the app.
app.use(linq, {
  env: {
    LINQ_API_KEY: app.env.LINQ_API_KEY,
    LINQ_BASE_URL: app.env.LINQ_BASE_URL,
  },
});

export default app;
