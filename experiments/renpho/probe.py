"""Opt-in development probe; never runs from the production app.
Use a dedicated RENPHO sharing account, not the primary scale account.
Only read data from an explicitly accepted friend. Never write to RENPHO.
"""
from datetime import date, datetime, timezone, timedelta
from getpass import getpass
from math import isfinite
import argparse
import json

KG_TO_LB = 2.20462262185
# Confirm each unit against the live friend response and official app before release.
# Bone units conflict in third-party documentation: intentionally not mapped yet.
FIELDS = {
    "weight": ("weightLb", KG_TO_LB, 0.45, 680),
    "bodyfat": ("bodyFatPct", 1, 0.01, 100),
    "bmi": ("bmi", 1, 1, 150),
    "water": ("waterPct", 1, 0.01, 100),
    "bmr": ("bmr", 1, 1, 15000),
    "visfat": ("visceral", 1, 0.01, 1000),
    "subfat": ("subFat", 1, 0.01, 100),
    "protein": ("protein", 1, 0.01, 100),
    "bodyage": ("metAge", 1, 1, 150),
    "fatFreeWeight": ("fatFreeLb", KG_TO_LB, 0.01, 680),
}
# 'muscle', 'sinew' and 'bone' need model-specific definition/unit verification.
def normalize(rows):
    grouped = {}
    for row in rows:
        if not isinstance(row, dict):
            continue
        try:
            day = date.fromisoformat(row["day"]).isoformat()
            ts = float(row["timeStamp"])
            if ts < 1e12:
                ts *= 1000
            if not isfinite(ts) or ts <= 0:
                continue
        except (KeyError, ValueError, TypeError, OverflowError):
            continue
        for field, (key, factor, low, high) in FIELDS.items():
            try:
                raw = row[field]
                if isinstance(raw, bool):
                    continue
                val = float(raw)
                if not isfinite(val) or not low <= val <= high:
                    continue
            except (KeyError, TypeError, ValueError, OverflowError):
                continue
            # Canonical source alias is provisional; production must deduplicate
            # RENPHO Health Connect and cloud measurements as one scale source.
            item = {"date": day, "key": key, "value": val * factor,
                    "time": int(ts), "origin": "com.renpho.health"}
            index = (day, key)
            if index not in grouped or item["time"] > grouped[index]["time"]:
                grouped[index] = item
    return sorted(grouped.values(), key=lambda x: (x["date"], x["key"]))

def self_test():
    rows = [{"day": "2026-12-12", "timeStamp": 1797090000,
             "weight": 85, "bodyfat": 29, "water": 52, "bone": 3,
             "bmr": 1720, "protein": 0},
            {"day": "2026-12-12", "timeStamp": 1797080000, "weight": 84}]
    r = {m["key"]: m for m in normalize(rows)}
    assert abs(r["weightLb"]["value"] - 85 * KG_TO_LB) < 1e-8
    assert r["bodyFatPct"]["value"] == 29
    assert r["waterPct"]["value"] == 52
    assert "boneLb" not in r and "protein" not in r
    assert len(normalize([{"day": "bad", "timeStamp": 0}])) == 0
    print("PASS: fixture units, latest daily measurement, missing/ambiguous metrics.")

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--self-test", action="store_true")
    args = parser.parse_args()
    if args.self_test:
        self_test()
        return
    from renpho import RenphoClient
    email = input("Dedicated RENPHO sharing-account email: ").strip()
    primary = input("Primary RENPHO account email (must differ): ").strip()
    if not email or not primary or email.casefold() == primary.casefold():
        raise SystemExit("Use a separate sharing account to protect your phone session.")
    if input("Confirm the two accounts have accepted the RENPHO friend request (yes): ").lower() != "yes":
        raise SystemExit("No connection attempted.")
    password = getpass("Sharing-account password (not saved): ")
    try:
        client = RenphoClient(email, password)
        client.login()
        friends = client.get_friends()
        # Explicit selection from authorized friends; no probing arbitrary IDs.
        for i, f in enumerate(friends):
            print(i + 1, f.get("accountName") or "(unnamed friend)")
        chosen = int(input("Select your own primary account by number: ")) - 1
        if chosen < 0 or chosen >= len(friends):
            raise SystemExit("No friend selected.")
        friend = friends[chosen]
        if input("Confirm this is your own shared profile (yes): ").lower() != "yes":
            raise SystemExit("No measurements requested.")
        since = int((datetime.now(timezone.utc) - timedelta(days=30)).timestamp())
        rows = client.get_friend_measurements(friend["userId"], since=since)
        normalized = normalize(rows)
        # Only report coverage by default. No personal values, credentials or
        # tokens written to disk, GitHub, production storage or stdout.
        print("Available raw field names:", ", ".join(sorted({k for r in rows if isinstance(r,dict) for k in r})))
        print("Validated candidate metrics:", ", ".join(sorted({r["key"] for r in normalized})))
        print("Dates returned:", len({r["date"] for r in normalized}))
    except Exception:
        raise SystemExit("RENPHO probe failed. Check the sharing account, accepted friend and service availability. No data saved.") from None

if __name__ == "__main__":
    main()
