# Fuel Forward private Google Health test

Deploy only this directory as a separate Cloudflare Worker from experimental/google-health-sync. Use the existing harrisj1122 subdomain. Run node --test worker.test.mjs before deploying. Use npx wrangler deploy in this directory. Do not point production at it.

Confirm the actual Worker origin matches worker.mjs. Register the exact HTTPS origin followed by /callback on the staging Google web client. Remove the example google.com redirect if unused. Keep the audience in Testing with only authorized testers.

Set encrypted Worker secrets CLIENT_ID and CLIENT_SECRET from the web client and SESSION_KEY from a password manager (32 random bytes or more, encoded as hex). Never commit the downloaded credentials. The app returns 503 until configured.

Test in Chrome. Compare daily steps and latest weight with Google Health, check body fat if present, reopen in the same browser and check renewal after an hour. Disconnect revokes the Google grant for the test project. Confirm reconnection is required. Testing requires renewed consent after seven days. No production data is imported. No background polling when the page is closed.

The full experimental dashboard is served from /app/ on the same test Worker origin. Its local browser storage is isolated from the production site, and the preview and dashboard share the encrypted test OAuth session. The dashboard automatically refreshes every five minutes while open, imports dated readings without replacing manual or native data, and prefers Samsung Health daily counts. If the raw source lookup fails or a date cannot be trusted, saved step counts are retained. The diagnostic table continues to display Google's combined totals. No production deployment or storage migration is performed. OAuth testing mode still requires renewed authorization after seven days. Deploy from this branch with the existing Worker secrets, then verify both preview and /app/ in the authorized browser.
