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
| pending_folder_url | leave blank. Review happens on the site. |

Leave `meats_email_enabled` as `no` until James says the email may go out. The script will not send mail while it says `no`.

The code is three common words, like a phrase a volunteer can read aloud. Leaders change it in this cell. There is no code-change button on the website. The script ignores capital letters and extra spaces.

Add a tab named **Contacts**. Row 1 headers, in this order:

`id, group, location, name, phone, store_or_role, pickup_day, notes, updated`

`group` is `Store` or `Volunteer`. `location` is the nickname volunteers use, such as Bee Creek, not the chain name. `name` is the person. `store_or_role` is the store name for a store, or the job for a volunteer. `pickup_day` is free text, such as Tuesday or Tue and Fri. The phone cell stores digits only. Keep this tab private. The website does not ship any of these numbers.

Add a tab named **Removed contacts** with the same headers. Delete moves a row there. Undo moves it back.

Add a tab named **Sign-up log**. Row 1 header: `time`

The script adds one row there for each online sign-up. The row is only the time. It does not store a name or anything else. "Online sign-ups this week" counts those times for the last 7 days. The sign-up sheet's own tabs can stay named "Last, First", and deleting a tab does not change the count.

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

Create a Drive folder named **Today's Meats printouts**. The script makes a Google Doc there when a volunteer taps Done. The doc title includes the date, like **Today's Meats - Thu Dec 10, 2026**. The page and the Doc show the full date large at the top, like **Thursday, December 10, 2026**. The list and the line "While supplies last." stay. Seasonal line art, in black and gray, sits in all four corners with a thick double border. December uses snowflakes and holly. The words stay black on white. Each Done writes four identical pages in the Doc. The print page also prints four pages. Change the count in `MEAT_SHEET_COPIES` in `js/config.js`, then paste Dashboard.gs again.

## 4. Script properties

In the Apps Script project, open Project Settings, then Script properties. Add:

| Property | Value |
|---|---|
| SETTINGS_SHEET_ID | Pantry Settings spreadsheet ID |
| MEATS_SHEET_ID | Today's Meats spreadsheet ID |
| MEATS_FOLDER_ID | Today's Meats printouts folder ID |
| PENDING_FOLDER_ID | Pending recipes folder ID |
| RECIPES_FOLDER_ID | Pantry Recipes folder ID (`1wHkxBcyMtiDSyx0BlBUBeWiUM_rmsMfl`) |

`GEMINI_API_KEY` is the key you set yourself. Never paste it into the website files. `GEMINI_MODEL` is already `gemini-2.5-flash`. Leave it.

## 5. Paste the script

Two files. Do not paste the dashboard file over the sign-up file.

1. Replace the whole **Dashboard.gs** file with `apps-script/Code.gs` from this repo. It is plain text. It does **not** replace the sign-up or recipe code in **Code.gs**.
2. In **Code.gs**, replace the old sign-up column list with `apps-script/signup-columns.gs`. Paste that short file into Code.gs where the household columns are built, or add it as its own script file. Do not paste it into Dashboard.gs. Dashboard.gs already writes a **Sign-ups** tab in that order when `pantryRecordSignup` runs. The tab is on the spreadsheet in `signup_sheet_url`. Row 1 is the column names. Each accepted sign-up adds one row. The Sign-up log tab stays time only.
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

A sign-up post is not answered by the hook. `verify_address` is unchanged. Recipe reads keep going to the old `doGet`.

The Sign-up log row is not written at the top of `doPost`. Failed and spam posts must not count. In the existing sign-up code, on the path that has already accepted the form, immediately before the success response, add:

```
pantryRecordSignup(e.parameter);
```

That writes one time-only row on the Sign-up log, and one full row on the Sign-ups tab. A honeypot or a post missing a required answer does not.

The hook answers these actions:

- GET: `meats_public`, `links_public`
- POST, code checked on the server: `check`, `week_count`, `leaders`, `meats_state`, `meats_suggest`, `meats_add`, `meats_done`, `meats_out`, `meats_print`, `links_state`, `links_save`, `links_remove`, `links_undo`, `links_draft`, `recipes_draft`, `recipes_save`, `recipes_pending`, `recipes_read`, `recipes_edit`, `recipes_approve`, `recipes_reject`, `recipes_undo`, `contacts_list`, `contacts_save`, `contacts_remove`, `contacts_undo`

Contacts are not on any public GET. Each add, edit, remove, and undo is a row on the More Help Links Change log: time, action, and the contact name. The phone number is not written there.

`meats_public` uses the same schedule feed as the calendar (`?schedule=next`) when that feed is there, so a holiday Thursday stays closed. If the feed is missing, the list still follows Thursdays, not a 5th Thursday, from 11:50 AM until 2 PM Eastern.

## 6. Manifest scopes

Open Project Settings, then Show `appsscript.json`. The oauthScopes list needs these, plus the scopes the sign-up and recipe code already use:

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

In the Settings tab, add a row `ai_provider` with value `gemini`. Change that cell later if you switch helpers. Leave the key out of the sheet.

The public page reads this sheet about once an hour. If the script is down, the page keeps the listings that shipped with the site.

A volunteer pastes an https link and taps Add. The script reads the page and fills a form. The form says "Filled in by AI. Please check it." Save is blocked when the page is another food pantry or food bank. Delete asks "Remove this link? You can undo this later." and moves the row to Removed. Every add, edit, remove, and undo is a row on Change log: time, action, and the link name. No personal information.

## 9. Pending recipes folder

Create a Drive folder named **Pending recipes**. You do not share it with leaders. Anyone with the volunteer code reviews recipes on the site.

Copy the folder ID into Script properties as `PENDING_FOLDER_ID`. Set `RECIPES_FOLDER_ID` to the Pantry Recipes folder the site already reads.

The dashboard tile "Recipes waiting for review" opens `/volunteer/recipes/review`. Approve moves the file into Pantry Recipes, the same place an approved recipe is published today. Reject asks "Are you sure?" and moves the file into a Rejected folder inside Pending recipes. Undo puts it back during that visit. Approve and reject are rows on the Change log: time, action, and the recipe name. The page says "Send recipes only. Never personal information." A link that already has recipe data is read without the helper. A photo, or text that is not already a recipe, uses the helper. `GEMINI_MODEL` is already set.

## 10. Live checks (example data only)

1. Open `/volunteer` on the review site. A wrong code shows "That code is not right." Five wrong tries on one phone lock that phone for 10 minutes. Other phones still work. One hundred wrong tries in an hour lock everyone for an hour.
2. Enter the three words from the settings sheet. The home tiles open. This week shows a count of sign-up times, not names.
3. Check two meats, tap Done, then Print meat sheet. That opens `/volunteer/meats/print` and the print box. Print two copies. The Google Doc is only the saved copy.
4. Tap Out on one meat. Within about a minute, `/meats` shows that item crossed off with the word Out.
5. Before 11:50 AM Eastern, or on a closed day from the schedule feed, `/meats` says "The list goes up at 11:50 on open days." and does not show the list.
6. Open Recipes waiting for review. Approve or reject an example recipe there. You do not need to open Drive.
