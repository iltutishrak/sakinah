# Optional Web Push

This Worker uses a separate SQLite-backed Durable Object for each browser endpoint. Its alarm wakes for the next prayer. There is no polling or calendar sync. The browser sends up to a year of UTC times and prayer indexes, its subscription endpoint and public subscription keys. It does not send city names, coordinates or worship logs. Times may reveal approximate geography. Delivery uses a standard Web Push library with VAPID. An initial test must succeed before the Worker stores a schedule.

The service removes each expired or disabled subscription and clears each finished queue. During transient provider failures, it retries for up to five minutes. Like all push services it cannot guarantee timely delivery. The phone must be online. Opening the app periodically refreshes the schedule. Turn off direct notifications before clearing app storage.

## Hosting

1. In this directory, use Node 22+ and pnpm. Install with `pnpm install --frozen-lockfile` and run `pnpm test`. The tests mock the delivery endpoint. Use `pnpm exec wrangler deploy --dry-run` to validate the bundle.
2. Configure your own allowed HTTPS origins and support URL in wrangler.jsonc. Use a dedicated app origin where possible. Sign in with `pnpm exec wrangler login` and deploy with `pnpm run deploy`. The device endpoint limits requests by client IP. Monitor quotas and adjust the limits for your host.
3. For a new service only, run `node key.mjs | pnpm exec wrangler secret put VAPID`. Do not print, log, commit or regenerate this secret on updates. Changes break existing subscriptions.
4. Check GET /key with your app Origin header. Set deliveryOrigin in dist/alerts.js to your HTTPS Worker origin without a trailing slash. Update the service worker cache version and publish the app. The empty origin intentionally enables foreground-only mode.
5. On an iPhone running iOS 16.4 or later, add the site to the Home Screen, launch there, choose a city and tap the bell. Opt into all five alerts, allow notifications and check for the test. Tap **Test in 30 seconds**, dismiss the app and lock your screen. Check actual delivery again at a prayer time. Verify schedule changes and disabling. Confirm Focus settings and avoid overlapping calendar alerts.

Read the [WebKit installation notes](https://webkit.org/blog/13878/web-push-for-web-apps-on-ios-and-ipados/) and [alarm documentation](https://developers.cloudflare.com/durable-objects/api/alarms/).
