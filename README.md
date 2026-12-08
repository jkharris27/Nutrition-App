# Fuel Forward · v1.0.29

Your Metabolic Health Companion. Independent, unofficial lifestyle companion. Deploy using Settings → Pages → Deploy from a branch → main → / (root).

Includes adaptive exercise targets with repeat days and manual difficulty controls, timers, checkboxes, rest days, time-zone-aware meal logging, historical corrections, a single daily nutrition meter and adaptive targets, extras, manual steps, local storage, backup export, offline cache and About/share. Set the workout start date in Settings.

Limits: Android Health Connect implementation is awaiting an APK build and on-device testing; no Apple Health sync, reliable background notifications or full coaching engine yet. Calendar export uses fixed reminders. Nutrition limits must be configured. Keep the same hosting origin and storage keys when updating. No personal health information included.

Version 1.0.14 — Forecast nutrition pace from observed meal intervals and usual schedule; warn before actual excess.

Android build: see android/README.md. No background health access is requested; refresh runs in the foreground. The browser version still supports manual entry.

Version 1.0.21 — Calendar-first collapsible workout, continuous nutrition progress and timing colors, primary body-composition trends, and new branding. Existing storage keys, URL and workout progression are retained. Native integration and clinical metrics require separate on-device validation.

Version 1.0.22 — The existing sliding marker follows the usual fueling day, while colors show plan adherence; status explanations are inside expandable details. Saved snacks and condiments log repeatedly without dismissing their popup.

Version 1.0.23 — Snack and condiment confirmations count servings of the selected item only during the currently open popup. Closing and reopening resets the confirmation counter without deleting earlier food logs.

Version 1.0.24 — Added an explicit Hide workout button beneath the expanded workout. The selected calendar date can also still be tapped to collapse it. Existing workout completion and calendar status are unchanged.

Version 1.0.25 — Consolidated December 8 interface release. Synchronizes the Android web-update manifest with the visible app version (minimum native version remains 19), shows early-morning fueling warnings even before the time marker starts moving, avoids projecting extra meals after the planned meals are complete, and closes an old workout at the date rollover. Existing logs, four one-tap food controls, session serving counts, calendar and health-sync bridge remain intact. Native clinical measurements, proprietary scale integrations, and on-device testing remain separate work.

Version 1.0.26 — Simplified body composition display: only metric values and labels in the grids; removed the formula-like trend text, visible source/date captions and color legend. Available readings are green regardless of reference range, and missing readings remain neutral. Sources and dates remain available in stored records and value titles; existing measurements, imports, calculations, and saved reference settings are retained, although reference-color controls are no longer displayed. Green indicates availability, not a health rating.

Version 1.0.27 — Restores meaningful health-range colors without restoring dashboard captions, formula-like trend text or legend. Uses the source reading's supplied green/yellow/red classification first; explicitly configured personal ranges are the fallback when the source has no classification. Numeric readings without a classification or sufficient reference boundaries remain neutral, as do missing readings. Health Connect's current native bridge supplies numeric measurements, not vendor-specific classifications; no proprietary reference thresholds are inferred. Personal reference settings remain accessible under health-sync settings.

Version 1.0.28 — Optional personal profile in Settings: sex for calculations, date of birth (age automatically calculated), and manual height fallback. Uses existing Health Connect height records when available. Existing BMI calculation is preserved; a missing BMR reading can be supplemented with an estimated resting energy expenditure using the Mifflin–St Jeor equation (validated here for ages 19–78; source https://pubmed.ncbi.nlm.nih.gov/2305711/). Imported BMR takes precedence for the same day. Estimates are not calorie intake prescriptions or proprietary scale readings. No new health permissions, automatic diet changes or guessed healthy ranges. Profile is stored locally with the existing backup format; DOB and sex are not fetched from Health Connect fitness records.

Version 1.0.29 — Adds adult BMI and height-adjusted weight screening colors, and optional example scale-app reference bands derived from the supplied reference screenshots. Source classifications and explicit personal boundaries take precedence. Light and dark greens are collapsed to green; blue/low is mapped to yellow, and red is used only where a severe band is supplied. The optional scale preset is not a universal medical reference and must be enabled per profile. Fat-free mass and metabolic age have no numerical reference boundaries supplied; they remain neutral unless separately classified. Calculated resting energy is not rated against the example scale BMR threshold. No personal readings or profile records are included in the repository. Dashboard text/layout remains unchanged.
