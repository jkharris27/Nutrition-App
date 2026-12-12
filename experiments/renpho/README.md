# RENPHO cloud integration — development experiment
Production is unchanged. This branch contains a local, read-only feasibility probe and a synthetic fixture test. No live account has been tested and no connection is advertised as working.

## Authentication decision
RENPHO has no verified public developer OAuth flow. The independently maintained renpho-api 0.5.1 client documents that logging into the primary account ends the mobile session. Its friend-reading method uses a separate email/password account with an accepted RENPHO Friends relationship. Only use a profile explicitly shared by its owner. No login credentials in chat, repository, frontend assets or logs. Do not roll out a private API without confirming permitted use with RENPHO.

## Developer-only test
Use an isolated Python environment; review the pinned third-party package and dependencies before installation. Run:
```
python -m pip install -r experiments/renpho/requirements.txt
python experiments/renpho/probe.py --self-test
python experiments/renpho/probe.py
```
The last command prompts privately for the dedicated account and explicitly selected shared profile, reads a bounded 30-day history, and reports field coverage only. It does not export personal measurements. Never use the primary account password. Test that the main mobile app remains signed in. The friend API is daily, not per-weigh-in; verify timezone grouping and absent impedance measurements. A probe is not a background sync service.

## Release gates
1. Obtain permission for integration and confirm a supported authorization mechanism, or explicitly approved use of the friend API.
2. Verify actual field units and definitions against the ES-BS20M app display; particularly bone, skeletal muscle and muscle mass, which third-party descriptions disagree on. Validate all 13 available metrics and ignore missing/invalid values. Confirm whether values are derived or measured.
3. Build authenticated server-side consent, account binding, encrypted token storage, disconnect and revocation. Never store passwords in the PWA or GitHub. Use rate limits and bounded polling. No manual daily exports.
4. Reconcile source identity with Health Connect; RENPHO cloud and RENPHO Health Connect are the same source, not two votes. Preserve daily per-source averaging and original records. Use existing encrypted shared-data system to deliver measurements to Android and iPhone web.
5. Follow docs/body-metrics-design.md for colors, actual applicable reference ranges, and trend graphics. Verify integration and regression tests before any production release.

References:
- https://pypi.org/project/renpho-api/0.5.1/ (friend API, session collision, field names; unofficial)
- https://renpho.com/pages/user-manual-body-composition-scale (official Friends feature)
- https://github.com/ChocoTonic/renpho-py (metric-unit descriptions; conflicting bone/muscle descriptions require verification)
