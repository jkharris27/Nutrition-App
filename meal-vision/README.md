# Fuel Forward meal vision service (staged)
This Cloudflare Worker uses the account's Workers AI binding. No provider API key is stored in Fuel Forward, and no end user enters a key. It accepts only a resized JPEG and optional food notes, returns editable estimates, and does not store photos or log request bodies.

## One-time administrator deployment
[Deploy to Cloudflare](https://deploy.workers.cloudflare.com/?url=https%3A%2F%2Fgithub.com%2Fjkharris27%2FNutrition-App%2Ftree%2Fmeal-vision-service%2Fmeal-vision)

The deployment link requests authorization in your own Cloudflare/GitHub account. Keep the free plan and do not enter a provider key into Fuel Forward. If the deployment link cannot resolve the subdirectory, use Workers Builds to select this repository and branch manually.

1. Sign into https://dash.cloudflare.com/ and keep Workers on the Free plan. Enable Workers AI. Review and accept the Meta Llama model license for the account using the model playground or the documented CLI agreement request (`cf ai run @cf/meta/llama-3.2-11b-vision-instruct --body '{"prompt":"agree"}'`).
2. From a checkout of the meal-vision-service branch, in this directory, run `npx wrangler login` and `npx wrangler deploy`. Alternatively connect this repository/branch in Workers Builds, root directory meal-vision, and use the deploy command `npx wrangler deploy`.
3. Verify the assigned HTTPS workers.dev URL using /health and POST /analyze with a sample JPEG data URL and notes. This is an account-specific endpoint; do not invent it.
4. Replace the empty MEAL_VISION_URL in app.js and the empty mealVisionUrl in MainActivity.kt with the exact deployed HTTPS /analyze URL. Test real photo results, error cases, barcode/label regression, Android and PWA builds, and then merge/release.
5. Keep the account on the free plan if you do not want paid overages. Current free allowance and supported models may change. The rate-limit binding is approximate and origin checks are not authentication; a public endpoint can be abused. Do not enable paid billing without a stronger abuse protection scheme. The service is deliberately not live until provisioned.

Model docs: https://developers.cloudflare.com/workers-ai/guides/tutorials/llama-vision-tutorial/
Pricing: https://developers.cloudflare.com/workers-ai/platform/pricing/
