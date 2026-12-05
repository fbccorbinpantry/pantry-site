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

`hours`, `openTime`, and `closeTime` must match. The home page countdown and calendar use `openTime` and `closeTime`. Closings come from the pantry calendar, not from this file.

- `sundaySchool` — Sunday School time, such as 9:30 AM
- `worship` — Sunday worship time, such as 10:30 AM
- `churchUrl` — the church website, http://www.corbinfbc.org/

Sunday School and worship must match the church weekly schedule. Everyone is welcome at the pantry whether or not they attend church.
- `locationName` — the building name
- `address` — street, city, state, and ZIP
- `phone` — the phone number people call
- `email` — the pantry email
- `counties` — the counties we serve
- `donateUrl` — the church giving page, or leave it empty

Counties look like this:

```js
counties: ["Knox", "Whitley", "Laurel"]
```

Do not edit below the line that says STOP.

## Change recipes

To add a recipe, save it in the Pantry Recipes Drive folder in Alice's format; it shows up within an hour.

## More help

The More help page is `/more-help`. The list of groups is in `js/more-help-data.js`. Edit that file to change a phone number, address, or link. Do not add another food pantry. Do not add the senior food box.

## Sign-up form

The sign-up page is `/signup`. It has 6 steps. Answers go to a private Google Sheet for pantry volunteers. They are not saved in this project.

Only pantry volunteers see the answers. They are used only to sign someone up for food. They are never sold. A person can skip any question that is not marked required.

The form address is the `SIGNUP_URL` line at the top of `js/signup.js`. Change that line only if the church makes a new form. The field list is in `docs/signup-fields.md`. The hidden `form_version` is `2`. Option lists are in `signup/index.html`. The words people see, in English and Spanish, are in `js/i18n-signup.js`.

Spanish text needs review by a fluent volunteer before launch. The file to review is `js/i18n-signup.js`. Birth dates stay in US order on purpose (month, then day, then year, like the Kentucky form). In Spanish the hint says MM/DD/AAAA, and the saved date is still MM/DD/YYYY.

## Donate button

To turn on the Donate button, paste the church's giving page link into `donateUrl` in `js/pantry-data.js`.

Leave `donateUrl` empty until that link is ready. The button then says "Donate: coming soon" and cannot be clicked. This website never takes money. Gifts go through First Baptist Church.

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

## Before the site goes public

Church leaders still need to approve this site. Search engines are asked not to list it.

At launch, remove both of these:

- The line `<meta name="robots" content="noindex, nofollow">` on every page (`index.html`, `signup/index.html`, `recipes/index.html`, and `recipe/index.html`)
- The file `robots.txt` (it says `Disallow: /`)

## Pages

- Home: `index.html`
- Sign up: `signup/index.html` (the address is `/signup`)
- Recipes: `recipes/index.html` (the address is `/recipes`)
- One recipe: `recipe/index.html` (the address is `/recipe`)
- Shared look: `css/styles.css`

## Important

This project is public. Never put a real person's name, address, birth date, or other private info in these files. The sign-up form is the only place that information should go, and it goes to the private sheet, not into this project.
