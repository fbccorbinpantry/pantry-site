# Volunteer dashboard: Google steps

The website files are already on the review site. The form script is not. Do these steps in the pantry Google account. Use the same Apps Script project, **Pantry Sign-up Form**, and the same deployment:

`AKfycbyXdVrgvfl1haU17w8I2jUh9Uw6aOzsRZAscHDC7a0oiChp2hvr7-SaiE5QuDtG2Ix1eg`

Make a **new version of that deployment**. Do not create a new deployment. The `/exec` address must stay the same.

Do not put the volunteer code, the Gemini key, or anyone's personal information in the website repo.

## 1. Pantry Settings sheet

Create a spreadsheet named **Pantry Settings**. Keep it private to pantry leaders.

Tab name: **Settings**

Row 1 headers:

| A | B |
|---|---|
| key | value |

Then these rows:

| key | value |
|---|---|
| volunteer_code | three random common words, with spaces |
| signup_sheet_url | the full link to the sign-up spreadsheet |
| meats_email | the address that may later get "Meats are ready" |
| meats_email_enabled | no |

Leave `meats_email_enabled` as `no` until James says the email may go out. The script will not send mail while it says `no`.

The code is three common words, like a phrase a volunteer can read aloud. Leaders change it in this cell. There is no code-change button on the website. The script ignores capital letters and extra spaces.

Copy the spreadsheet ID from the address bar (`/d/` this part `/edit`) for the next section.

## 2. Today's Meats sheet

Create a spreadsheet named **Today's Meats**.

Tab **Saved meats**, row 1 header `name`, then one meat per row:

- Oxtail
- Shrimp
- Rotisserie Chicken
- Fish Fillets
- Frozen Beef and Potatoes
- Mild Sausage

Tab **Today**, row 1 headers: `name` then `out`

Tab **History**, row 1 headers: `date` then `name` then `out`

## 3. Folder for the print page

Create a Drive folder named **Today's Meats printouts**. The script makes a Google Doc there when a volunteer taps Done. The doc title is **Today's Meats**. It has the date, the list, and the line "While supplies last." Light gray line art sits in the header only.

## 4. Script properties

In the Apps Script project, open Project Settings, then Script properties. Add:

| Property | Value |
|---|---|
| SETTINGS_SHEET_ID | Pantry Settings spreadsheet ID |
| MEATS_SHEET_ID | Today's Meats spreadsheet ID |
| MEATS_FOLDER_ID | Today's Meats printouts folder ID |
| SIGNUP_SHEET_ID | the sign-up spreadsheet ID |

The sign-up sheet's tabs for each day must be named `YYYY-MM-DD`. "Online sign-ups this week" counts those tab names from the last 7 days. It does not count new or returning people.

`GEMINI_API_KEY` is for a later piece. Set it yourself when that piece says so. Never paste it into the website files.

## 5. Paste the script

The file to paste is `apps-script/Code.gs` in this repo. It is plain text. It does **not** replace the sign-up or recipe code.

1. In the Apps Script editor, add a file named `Dashboard.gs`.
2. Paste all of `apps-script/Code.gs` into that new file.
3. Open the existing `doGet`. At the very top, before any other work, add:

```
var pantryGet = pantryHookGet(e);
if (pantryGet) return pantryGet;
```

4. Open the existing `doPost`. At the very top, add:

```
var pantryPost = pantryHookPost(e);
if (pantryPost) return pantryPost;
```

Those two hooks answer only the volunteer actions (`check`, `meats_public`, `meats_state`, `meats_add`, `meats_done`, `meats_out`, `meats_suggest`, `week_count`, `leaders`). Sign-up posts and `verify_address` keep going to the old code. Recipe reads keep going to the old `doGet`.

## 6. Manifest scopes

Open `appsscript.json` (View, then Show manifest file). The oauthScopes list needs these, plus the scopes the sign-up and recipe code already use:

- `https://www.googleapis.com/auth/spreadsheets`
- `https://www.googleapis.com/auth/documents`
- `https://www.googleapis.com/auth/drive`
- `https://www.googleapis.com/auth/script.send_mail`
- `https://www.googleapis.com/auth/script.external_request`

`script.send_mail` is listed now so the ready email can be turned on later. It does not send while `meats_email_enabled` is `no`.

Save. Run `pantryReadSetting` once from the editor (select the function, Run) and approve the permissions with the pantry account.

## 7. Redeploy

Deploy, Manage deployments, edit the deployment that ends in `AKfycbyXdVrgvfl1haU17w8I2jUh9Uw6aOzsRZAscHDC7a0oiChp2hvr7-SaiE5QuDtG2Ix1eg`.

New version. Description: `Volunteer meats`. Deploy.

Do not change who can open it (Anyone) or the `/exec` URL will change.

## 8. More Help Links sheet

Create a spreadsheet named **More Help Links**.

Tab **Links**. Row 1 headers, in this order:

`id, topic, topic_title, name, text, counties, links, phones, lines, texts`

Tab **Removed**. Same headers.

Tab **Change log**. Row 1 headers: `time, action, name`

Import once:

1. In this repo, open `data/more-help-links.csv`. It has the 67 listings that are on the site today.
2. In the Links tab, File, Import, Upload, replace the current sheet.
3. Check that row 2 is the SNAP listing and that the last rows are still there. You should have 67 listings under the header.

Copy the spreadsheet ID into Script properties as `HELP_SHEET_ID`.

Add two more script properties when you are ready for the paste-a-link helper:

| Property | Value |
|---|---|
| GEMINI_API_KEY | the key you create. Do not put it in the website. |
| GEMINI_MODEL | `gemini-2.0-flash` |

In the Settings tab, add a row `ai_provider` with value `gemini`. Change that cell later if you switch helpers. Leave the key out of the sheet.

The public page reads this sheet about once an hour. If the script is down, the page keeps the listings that shipped with the site.

A volunteer pastes an https link and taps Add. The script reads the page and fills a form. The form says "Filled in by AI. Please check it." Save is blocked when the page is another food pantry or food bank. Delete asks "Remove this link? You can undo this later." and moves the row to Removed. Every add, edit, remove, and undo is a row on Change log: time, action, and the link name. No personal information.

## 9. Pending recipes folder

Create a Drive folder named **Pending recipes**. Share it with the leaders who approve recipes.

Copy the folder ID into Script properties as `PENDING_FOLDER_ID`.

In the Settings sheet, add `pending_folder_url` with the folder link. The dashboard tile "Recipes waiting for review" opens that link. A leader approves a recipe by moving the file into the Pantry Recipes folder. The site does not copy photos from other websites.

The page says "Send recipes only. Never personal information." A link with recipe data on the page is read without the AI helper. A photo, or text that is not already a recipe, uses the helper named in `GEMINI_MODEL`.

## 10. Live checks (example data only)

1. Open `/volunteer` on the review site. A wrong code shows "That code is not right." Five wrong tries in a row lock the script for 10 minutes.
2. Enter the three words from the settings sheet. The home tiles open. This week shows a count, not names.
3. Check two meats, tap Done, then Print sheet. Print two copies.
4. Tap Out on one meat. Within about a minute, `/meats` shows that item crossed off with the word Out.
5. Before 11:50 AM Eastern, or on a closed day, `/meats` says "The list goes up at 11:50 on open days." and does not show the list.
6. `curl` the old `?recipes=list` address and send one sign-up proof test, so the old code still runs.
