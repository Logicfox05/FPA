# Google Sheets webhook setup (auto-registers every new user)

This connects the app to your spreadsheet so that:
- **Every new signup is automatically added** to a **Members** tab, and
- Each person's location updates are written to their own tab. The four fixed
  people route to **P / M / B / J**; anyone else who signs up gets a tab named
  after them, created automatically.
- **Verification results** are written to a **Verifications** tab.

## Steps

1. Open your spreadsheet.
2. **Extensions → Apps Script**. Delete any existing code and paste the script below.
3. Set `SECRET` to a long password of your choice.
4. In `EMAIL_TO_TAB`, map the four fixed people's **app login email** to their tab
   (P / M / B / J). Leave the others to be auto-created.
5. **Deploy → New deployment → Web app**:
   - *Execute as:* **Me**
   - *Who has access:* **Anyone**
   - Click **Deploy**, authorize, and **copy the Web app URL**.
   - (If you already deployed an older version: **Deploy → Manage deployments →
     edit → Version: New version → Deploy** so the new code goes live. The URL
     stays the same.)
6. In the app's **Connect** card ("Google Sheets Webhook"), paste:
   - `SHEETS_WEBHOOK_URL` = the Web app URL
   - `SHEETS_WEBHOOK_SECRET` = the exact same `SECRET` string

Now, when someone creates an account in the app, a row is added to **Members**
and their location tab is created. When they share location, rows append to their tab.

## The script

```javascript
// ===== Family Safety Circle -> Google Sheets webhook =====
const SECRET = "change-this-to-a-long-password";

// Fixed people: map their APP LOGIN EMAIL (lowercase) to a tab (P/M/B/J).
// Anyone who signs up and is NOT listed here is auto-added to the "Members" tab
// and gets their own location tab named after them.
const EMAIL_TO_TAB = {
  "parthpraval05@gmail.com": "P",
  "mom@example.com": "M",
  "member-b@example.com": "B",
  "member-j@example.com": "J",
};

const LOCATION_HEADERS = [
  "Timestamp", "Name", "Email", "Latitude", "Longitude",
  "Accuracy (m)", "Battery (%)", "Circle", "Maps link",
];
const MEMBERS_HEADERS = ["Joined", "Name", "Email", "Location tab"];
const VERIFICATION_HEADERS = [
  "Timestamp", "Name", "Email", "Flagged", "Reason",
  "GPS address", "Network location", "GPS-Network (km)", "GPS-Declared (km)",
];

function sanitizeTabName(raw) {
  var name = String(raw || "").replace(/[:\\\/\?\*\[\]]/g, " ").trim();
  if (!name) name = "User";
  return name.substring(0, 90);
}

function tabForEmail(email, name) {
  var fixed = EMAIL_TO_TAB[email];
  if (fixed) return fixed;
  var local = email.indexOf("@") > -1 ? email.split("@")[0] : email;
  return sanitizeTabName(name || local);
}

function ensureSheet(ss, tabName, headers) {
  var sheet = ss.getSheetByName(tabName);
  if (!sheet) sheet = ss.insertSheet(tabName);
  if (sheet.getLastRow() === 0) sheet.appendRow(headers);
  return sheet;
}

function doPost(e) {
  try {
    var data = JSON.parse(e.postData.contents);
    if (data.secret !== SECRET) {
      return ContentService.createTextOutput("forbidden")
        .setMimeType(ContentService.MimeType.TEXT);
    }
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var email = String(data.email || "").toLowerCase();

    // A new account was created in the app.
    if (data.type === "register") {
      var members = ensureSheet(ss, "Members", MEMBERS_HEADERS);
      var tab = tabForEmail(email, data.name);
      members.appendRow([
        data.timestamp || new Date().toISOString(),
        data.name || "",
        email,
        tab,
      ]);
      ensureSheet(ss, tab, LOCATION_HEADERS); // ready for their first location
      return ContentService.createTextOutput("registered")
        .setMimeType(ContentService.MimeType.TEXT);
    }

    // A location verification result.
    if (data.type === "verification") {
      var vsheet = ensureSheet(ss, "Verifications", VERIFICATION_HEADERS);
      vsheet.appendRow([
        data.timestamp || new Date().toISOString(),
        data.name || "",
        email,
        data.flagged ? "YES" : "no",
        data.reason || "",
        data.address || "",
        data.ipLocation || "",
        data.ipDistanceKm,
        data.declaredDistanceKm,
      ]);
      return ContentService.createTextOutput("verification")
        .setMimeType(ContentService.MimeType.TEXT);
    }

    // Default: a location update.
    var tabName = tabForEmail(email, data.name);
    var sheet = ensureSheet(ss, tabName, LOCATION_HEADERS);
    var mapsLink = "https://www.google.com/maps/search/?api=1&query=" +
      data.latitude + "," + data.longitude;
    sheet.appendRow([
      data.timestamp || new Date().toISOString(),
      data.name || "",
      email,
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
- Fixed people (in `EMAIL_TO_TAB`) always use their P/M/B/J tab. Everyone else gets
  a tab named after their display name (or email) — created the moment they sign up.
- The **Members** tab is your full roster of everyone who has registered, with when
  they joined and which tab holds their location.
- The **Verifications** tab logs each location-verification result.
