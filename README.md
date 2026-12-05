# First Baptist Food Pantry website

This is the website for the First Baptist Food Pantry in Corbin, Kentucky. It is a ministry of First Baptist Church.

The site is plain files. There is no database and no build step. It is meant to be hosted at [https://fbccorbinpantry.org](https://fbccorbinpantry.org).

## Change hours, address, phone, email, or counties

Edit one file:

`js/pantry-data.js`

Change the words inside the quotes. Keep the quotes. Every page reads this file.

- `hours` — when the pantry is open
- `locationName` — the building name
- `address` — street, city, state, and ZIP
- `phone` — the phone number people call
- `email` — the pantry email
- `counties` — the counties we serve

Counties look like this:

```js
counties: ["Knox", "Whitley", "Laurel"]
```

Do not edit below the line that says STOP.

## Change recipes

Edit one file:

`data/recipes.json`

It starts as an empty list: `[]`

The recipes page then says "Recipes coming soon."

When you add recipes, use this shape. The sample is not a real recipe. It only shows where the words go. Do not publish the sample as a recipe.

```json
[
  {
    "title": "ExampleTest recipe DeleteMe",
    "ingredients": ["Example ingredient DeleteMe"],
    "steps": ["Example step DeleteMe"]
  }
]
```

A picture is optional. Add `"image": "/images/your-photo.jpg"` only when you have a real photo file. Do not use photos of people.

You do not need to edit `js/recipes.js` to add a recipe. That file only draws the cards. The list of recipes stays in `data/recipes.json`.

## Sign-up form

The sign-up page is `/signup`. Answers go to a private Google Sheet for pantry volunteers. They are not saved in this project.

The form address is the `SIGNUP_URL` line at the top of `js/signup.js`. Change that line only if the church makes a new form.

## Donate button

Not ready yet. In `index.html`, find `TODO: Donate button`. Add a button only after the church confirms the donation link. Do not guess a link. Do not link anything until then.

## Photos

In `index.html`, find `TODO: Add one or two photos`. That spot is for one or two real photos of the pantry or the building. No stock photos. No photos of people.

## Pages

- Home: `index.html`
- Sign up: `signup/index.html` (the address is `/signup`)
- Recipes: `recipes/index.html` (the address is `/recipes`)
- Shared look: `css/styles.css`

## Important

This project is public. Never put a real person's name, address, birth date, or other private info in these files. The sign-up form is the only place that information should go, and it goes to the private sheet, not into this project.
