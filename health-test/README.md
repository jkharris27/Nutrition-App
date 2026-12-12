# Fuel Forward private Google Health test

Deploy only this directory as a separate Cloudflare Worker from experimental/google-health-sync. Use the existing harrisj1122 subdomain. Run node --test worker.test.mjs before deploying. Use npx wrangler deploy in this directory. Do not point production at it.

Confirm the actual Worker origin matches worker.mjs. Register the exact HTTPS origin followed by /callback on the staging Google web client. Remove the example google.com redirect if unused. Keep the audience in Testing with only authorized testers.

Set encrypted Worker secrets CLIENT_ID and CLIENT_SECRET from the web client and SESSION_KEY from a password manager (32 random bytes or more, encoded as hex). Never commit the downloaded credentials. The app returns 503 until configured.

Test in Chrome. Compare daily steps and latest weight with Google Health, check body fat if present, reopen in the same browser and check renewal after an hour. Disconnect revokes the Google grant for the test project. Confirm reconnection is required. Testing requires renewed consent after seven days. No production data is imported. No background polling when the page is closed.
