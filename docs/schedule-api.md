# Pantry schedule feed

The home page asks the same Apps Script web app as recipes for the next open Thursdays.

Base URL: `PANTRY_API` in `js/config.js`.

## Request

`GET ?schedule=next`

Plain `fetch`, no custom headers. The browser follows the Apps Script redirect. Give up after 10 seconds.

Times are America/New_York. The server cache lasts 15 minutes. The site keeps a copy in `sessionStorage` for 15 minutes (`pantrySchedule`).

## Response

```json
{
  "tz": "America/New_York",
  "generated": "2026-12-04T23:50:00-05:00",
  "calendar": true,
  "days": [
    {"date": "2026-12-10", "open": true},
    {"date": "2026-12-24", "open": false, "reason": "Christmas Eve"},
    {"date": "2026-12-31", "open": true}
  ]
}
```

`days` is the next 8 Thursdays, in order. Today is included when today is Thursday.

- `date` must look like `YYYY-MM-DD`. The site ignores anything else.
- `open` is true or false.
- `reason` is words from a volunteer's calendar event. The site shows it as plain text and cuts it off at about 60 characters.
- A 5th Thursday is closed unless that date is in `days` with `open: true`. The server sends `open: true` when the closures calendar has an event whose title starts with "Open" on that Thursday. A 5th Thursday that is not in the feed, or is in the feed with `open: false`, stays closed. The home page still says "Closed 5th Thursdays & some holidays" as the regular rule.
- The feed lists today and future Thursdays only. For a past Thursday missing from the feed, the home calendar uses `pastDays` in `js/pantry-data.js` when that date is listed there.
- `calendar: false` means the closures calendar could not be read. The site still shows the next open day and says holiday closings may not be listed.

Open and close times are not in this feed. They live only in `js/pantry-data.js` as `openTime` and `closeTime`, and they must match the `hours` line.

If the response has no `days` array, the request fails, or no Thursday is still open, the home page shows the regular rule and the hours line. It does not invent a next-service date.
