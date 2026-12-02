# Google Sheets webhook setup (P / M / B / J tabs)

This connects the app to your spreadsheet so every location update is written
into the right person's tab automatically.

## Steps

1. Open your spreadsheet (the one with tabs **P, M, B, J**).
2. **Extensions → Apps Script**. Delete any existing code and paste the script below.
3. Set `SECRET` to a long password of your choice.
4. Fill in `EMAIL_TO_TAB`: map each family member's **app login email** (the email
   they sign in to the app with) to their tab name.
5. **Deploy → New deployment → Web app**:
   - *Execute as:* **Me**
   - *Who has access:* **Anyone**
   - Click **Deploy**, authorize, and **copy the Web app URL**.
6. In the app's **Connect** card ("Google Sheets Webhook"), paste:
   - `SHEETS_WEBHOOK_URL` = the Web app URL from step 5
   - `SHEETS_WEBHOOK_SECRET` = the exact same `SECRET` string from step 3

That's it. Each location a member shares appends a row to their tab.

## The script

```javascript
// ===== Family Safety Circle -> Google Sheets webhook =====
const SECRET = "change-this-to-a-long-password";

// Map each person's APP LOGIN EMAIL (lowercase) to their tab name.
const EMAIL_TO_TAB = {
  "parth@example.com": "P",
  "mom@example.com": "M",
  "member-b@example.com": "B",
  "member-j@example.com": "J",
};

const HEADERS = [
  "Timestamp", "Name", "Email", "Latitude", "Longitude",
  "Accuracy (m)", "Battery (%)", "Circle", "Maps link",
];

function doPost(e) {
  try {
    const data = JSON.parse(e.postData.contents);
    if (data.secret !== SECRET) {
      return ContentService.createTextOutput("forbidden")
        .setMimeType(ContentService.MimeType.TEXT);
    }
    const email = String(data.email || "").toLowerCase();
    const tabName = EMAIL_TO_TAB[email];
    if (!tabName) {
      return ContentService.createTextOutput("no tab for " + email)
        .setMimeType(ContentService.MimeType.TEXT);
    }
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    let sheet = ss.getSheetByName(tabName);
    if (!sheet) sheet = ss.insertSheet(tabName);
    if (sheet.getLastRow() === 0) sheet.appendRow(HEADERS);

    const mapsLink =
      "https://www.google.com/maps/search/?api=1&query=" +
      data.latitude + "," + data.longitude;

    sheet.appendRow([
      data.timestamp || new Date().toISOString(),
      data.name || "",
      data.email || "",
      data.latitude,
      data.longitude,
      data.accuracy,
      data.battery,
      data.circle || "",
      mapsLink,
    ]);
    return ContentService.createTextOutput("ok")
      .setMimeType(ContentService.MimeType.TEXT);
  } catch (err) {
    return ContentService.createTextOutput("error: " + err)
      .setMimeType(ContentService.MimeType.TEXT);
  }
}
```

## Notes

- The `secret` check means only the app (which knows the secret) can write to your sheet.
- If a member's email isn't in `EMAIL_TO_TAB`, their rows are skipped (not written to any tab).
- To change who maps to which tab later, just edit `EMAIL_TO_TAB` and re-deploy
  (Deploy → Manage deployments → edit → new version).
