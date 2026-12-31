# First Baptist Food Pantry website

This is the website for the First Baptist Food Pantry in Corbin, Kentucky. It is a ministry of First Baptist Church.

The site is plain files. There is no database and no build step. It is meant to be hosted at [https://fbccorbinpantry.org](https://fbccorbinpantry.org).

## Change hours, address, phone, email, or counties

Edit one file:

`js/pantry-data.js`

Change the words inside the quotes. Keep the quotes. Every page reads this file.

- `hours` — the words for the regular schedule, such as Thursdays, 12 to 2 PM
- `openTime` — when we open, 24-hour Eastern time, such as 12:00
- `closeTime` — when we close, 24-hour Eastern time, such as 14:00
- `pastDays` — past Thursdays the live schedule no longer lists. Keep `2026-12-24` closed for Christmas Eve so the calendar still shows that switch.

`hours`, `openTime`, and `closeTime` must match. The home page countdown and calendar use `openTime` and `closeTime`. Upcoming closings come from the pantry calendar. After a Thursday has passed, the live feed no longer lists it, so add that date to `pastDays` if the calendar should still show whether it was open or closed.

- `sundaySchool` — Sunday School time, such as 9:30 AM
- `worship` — Sunday worship time, such as 10:30 AM
- `churchUrl` — the church website, http://www.corbinfbc.org/

Sunday School and worship must match the church weekly schedule. Everyone is welcome at the pantry whether or not they attend church.
- `locationName` — the building name
- `address` — street, city, state, and ZIP
- `phone` — the phone number people call
- `email` — the pantry email
- `counties` — the counties we serve
- `donateUrl` — the church giving page
- `donateHint` — the short note under the Donate button

Counties look like this:

```js
counties: ["Knox", "Whitley", "Laurel"]
```

Do not edit below the line that says STOP.

The same address, phone number, email, and county words are also written in the HTML. That way they show when JavaScript is off, and search engines can read them. `js/pantry-data.js` is still the file the live page reads. If you change one of those facts, change it in both places. The tests check that they match. Hours stay in `js/pantry-data.js`. The home page already shows the regular hours in the page itself.

## Change recipes

To add a recipe, save it in the Pantry Recipes Drive folder in Alice's format. The recipes page keeps a cached copy and shows it right away. A new recipe shows up within about an hour.

A recipe with no photo shows a small picture of the main ingredient. To choose it yourself, add a line `Icon: chicken`. Names: chicken, turkey, cow, pig, fish, beans, greens, potato, rice, pasta, egg, corn, carrot, apple, bread, cupcake, pot. The recipes page groups those pictures into Beef, Poultry, Pork, Fish, Vegetable, Dessert, and Other.

## More help

The More help page is `/more-help`. The list of groups is in `js/more-help-data.js`. Edit that file to change a phone number, address, link, or county. Do not add another food pantry. Do not add the senior food box.

`counties` is `["all"]` for help that covers the whole state, or `whitley`, `knox`, and/or `laurel` for a local office. The buttons at the top show statewide help plus the county someone picks.

New Laurel County entries, from official pages:

- Laurel County Family Support office, 31 S. Laurel Road, London, KY 40744, phone 855-306-8959. Street and phone: https://prd.webapps.chfs.ky.gov/Office_Phone/index.aspx?county=65 ZIP 40744 is from the March 2026 service-region directory, https://www.chfs.ky.gov/agencies/dcbs/dsr/Documents/directoryofserviceregions.pdf James confirmed that ZIP on the Google Maps listing for the office. The office-search page lists 40743, so the directory and the Maps listing are the ones used.
- Laurel County Health Department, 525 Whitley Street, London, KY 40741, phone 606-864-5187. Source: https://www.laurelcohealthdept.org/contact-us
- Laurel County heating help, Daniel Boone Community Action Agency, 188 Dog Patch Trading Center, London, KY 40741, LIHEAP appointment line 606-729-4000. Sources: https://danielboonecaa.org/contact-us and https://danielboonecaa.org/programs/liheap

These were not added because a phone or address could not be checked on an official page: a Laurel-only Medicaid ride number, a Laurel veterans benefits representative, a Laurel legal aid office, and a Laurel mental health center other than the lines already listed for Whitley and Knox.

More county offices, from official pages:

- Housing Authority of London, 100 Scott Street, Suite 100, London, KY 40741, phone 606-864-5474. Source: https://www.hud.gov/sites/dfiles/PIH/documents/PHA_Contact_Report_KY.pdf
- Laurel County Section 8, 194 County Extension Road, London, KY 40741, phone 606-878-0512, extension 22. Source: the same HUD list.
- Housing Authority of Williamsburg address, 600 Brush Arbor Apartments, Williamsburg, KY 40769. The phone was already on the page. Source: the same HUD list.
- Laurel County senior center, Laurel County OPAC, 426 1/2 East Fourth Street, London, KY 40741, phone 606-878-6261. Source: https://cvadd.org/aging-independent-living/senior-centers/
- Whitley County Extension office, 4275 N. Highway 25W, Williamsburg, KY 40769, phone 606-549-1430. Source: https://extension.mgcafe.uky.edu/whitley
- Knox County Extension office, 215 Treuhaft Boulevard, Suite 7, Barbourville, KY 40906, phone 606-546-3447. Source: https://extension.mgcafe.uky.edu/knox
- Laurel County Extension office, 200 County Extension Road, London, KY 40741, phone 606-864-4167. Source: https://extension.mgcafe.uky.edu/laurel

## Sign-up form

The sign-up page is [https://fbccorbinpantry.org/signup](https://fbccorbinpantry.org/signup). It has 6 steps. Answers go to a private Google Sheet for pantry volunteers. They are not saved in this project. Use that address on QR codes and printed signs.

Only pantry volunteers see the answers. They are used only to sign someone up for food. They are never sold. A person can skip any question that is not marked required.

The form address is the `SIGNUP_URL` line at the top of `js/signup.js`. Change that line only if the church makes a new form. The field list is in `docs/signup-fields.md`. The hidden `form_version` is `2`. Option lists are in `signup/index.html`. The words people see, in English and Spanish, are in `js/i18n-signup.js`. County and ethnicity are required. Email, phone type, and the SNAP question are optional.

Spanish text needs review by a fluent volunteer before launch. The file to review is `js/i18n-signup.js`. Birth dates stay in US order on purpose (month, then day, then year, like the Kentucky form). In Spanish the hint says MM/DD/AAAA, and the saved date is still MM/DD/YYYY.

## Donate button

The Donate button is on. It opens the church's giving page in a new tab. The link is `donateUrl` in `js/pantry-data.js`. The note under the button is `donateHint` in that same file.

This website never takes money. Gifts go through First Baptist Church. The giving page starts on a recurring gift. The note tells people to tap One-time if they want to give just once.

## Photos

Photos of the pantry live in the `images/` folder. The home page shows them. Alt text for the photos that are there now is in `images/ALT-TEXT.md`.

To add or replace a photo:

1. Use a real photo of the pantry or the building. No photos of people. No client names, phone numbers, or other private info.
2. Resize the long side to about 1600 pixels. Also save a smaller copy with the long side about 800 pixels.
3. Save a JPG and a WebP of each size. Name them like `produce-room-1600.jpg` and `produce-room-800.webp`.
4. Strip location data and other hidden info from the file before you add it. A phone photo often stores where it was taken.
5. Put the files in `images/`.
6. On the home page (`index.html`), point the picture at the new files and write a short alt text that says what is in the photo.

## Getting here maps

The two maps are `images/area-map.svg` (the wider area) and `images/map.svg` (parking and the door). The words under Getting here and Once you're inside are on the home page. Change those words only when the church says the directions or the visit steps have changed.

## Search engines

The public site is live at [https://fbccorbinpantry.org](https://fbccorbinpantry.org). `robots.txt` allows crawling and points at `sitemap.xml`. Each public page has a canonical link.

Volunteer pages stay out of search. They still have `<meta name="robots" content="noindex, nofollow">`, and `robots.txt` disallows `/volunteer`. Those pages are `/volunteer`, `/volunteer/meats/print`, `/volunteer/recipes/review`, `/volunteer/links`, `/volunteer/recipe`, `/volunteer/howto`, `/volunteer/contacts`, and `/volunteer/hours`.

## Pages

- Home: `index.html`
- Sign up: `signup/index.html` (the address is `/signup`)
- Recipes: `recipes/index.html` (the address is `/recipes`)
- One recipe: `recipe/index.html` (the address is `/recipe`)
- Shared look: `css/styles.css`

## Important

This project is public. Never put a real person's name, address, birth date, or other private info in these files. The sign-up form is the only place that information should go, and it goes to the private sheet, not into this project.
