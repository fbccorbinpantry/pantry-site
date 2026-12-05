# Pantry recipe feed: Apps Script endpoints

The "Pantry Sign-up Form" web app also serves recipes, read-only, from the Drive folder
**Pantry Recipes** (`1wHkxBcyMtiDSyx0BlBUBeWiUM_rmsMfl`). Code: `Code.gs` (the backup from before the recipe feed is `Code-v2.gs`).
`doPost`/`notify` (sign-ups) are unchanged. `doGet` only reads that folder and never opens the sign-up sheet.

Base URL: the existing `/exec` URL of the deployment (`RECIPES_API` on the site).

The recipes page does not call that address for the list. It calls `/api/recipes` on this site. That small function reads `?recipes=list` and the edge keeps the answer for an hour (`s-maxage=3600`, `stale-while-revalidate=86400`). A phone that has opened recipes before shows the saved list at once, then checks for newer ones. A recipe Alice adds shows up within about an hour, without a new deploy. The list is about 4 KB and none of the current cards have photos.

## Endpoints (all GET, all JSON, CORS-safe with plain `fetch`)

| Request | Returns |
|---|---|
| `?recipes=list` | Array of cards: `[{id, slug, title, summary?, source?, hasImage, icon?}]`, sorted by file name |
| `?recipe=<slug or id>` | One full recipe, or `{"error":"not found"}` |
| `?img=<slug or id>` | `{mime, data}`: a small thumbnail as base64 (under about 150 KB), or `{"error":"no image"}` |
| (no params) | `{"ok":true,"service":"pantry-signup"}` (health check, same as before) |
| any failure | `{"error":"unavailable"}` |

Use as an image: `img.src = 'data:' + j.mime + ';base64,' + j.data`.

### Example: `?recipes=list` (LABELED EXAMPLE DATA)
```json
[
  {
    "id": "EXAMPLE_FILE_ID_1",
    "slug": "example-bean-soup",
    "title": "Example Bean Soup",
    "summary": "Example subtitle line",
    "source": { "name": "Example Recipe Site", "url": "https://www.example.com/example-bean-soup" },
    "hasImage": false
  }
]
```

### Example: `?recipe=example-bean-soup` (LABELED EXAMPLE DATA)
```json
{
  "id": "EXAMPLE_FILE_ID_1",
  "slug": "example-bean-soup",
  "title": "Example Bean Soup",
  "hasImage": false,
  "summary": "Example subtitle line",
  "servings": "4",
  "time": { "prep": "10 min", "cook": "30 min", "total": "40 min" },
  "method": "Stovetop",
  "ingredients": ["1 can example beans", "For the topping:", "1 example green onion"],
  "steps": ["Example step one.", "Example step two."],
  "notes": ["Example pantry note."],
  "source": { "name": "Example Recipe Site", "url": "https://www.example.com/example-bean-soup" }
}
```
Optional keys (`summary`, `servings`, `time`, `method`, `notes`, `source`) are left out when the file doesn't have them.
`time` keys can be `prep`, `cook`, `total`, `soak`, `rest`, `chill`, `bake`, `inactive`.
An ingredient or step that ends in `:` is a sub-heading (from a `###` line). Show it as a label, not a checkbox.

## Caching and refresh
- The folder index and each recipe are cached for 1 hour (CacheService). Thumbnails too.
- A new or edited recipe shows up within an hour. To show it now, open the Apps Script editor and run `clearRecipeCache`.
- The slug comes from the recipe title, so renaming a title changes its link.

## What gets published (and what doesn't)
- **Published:** `.md`, `.markdown`, or `.txt` files (or files of type text/markdown or text/plain) in the folder or up to 2 levels of subfolders, that have a title plus ingredients or steps.
- **Ignored:** PDFs (the printable cards), Google Docs, Sheets, and any other type.
- **Kept private:** any file whose name starts with `_`, `~`, `.`, or the word `Draft`. Use this for works in progress.
- **Images:** image files in the folder are used only when they match a recipe (see below). Unmatched images are never served.

## Alice's recipe file format (what the parser expects)

This is the format Alice already uses. One recipe per `.md` file:

```markdown
# Example Bean Soup
*Example subtitle line (optional)*

Serves 4. Prep 10 min, Cook 30 min, Total 40 min. Stovetop.

## Ingredients
- 1 can example beans
### For the topping
- 1 example green onion

## Steps
1. Example step one, in Alice's own words.
2. Example step two.

## Pantry notes
- Pantry note: Example note.

Image: example-bean-soup.jpg
Adapted from [Example Recipe Site](https://www.example.com/example-bean-soup)
Original recipe: https://www.example.com/example-bean-soup
```

Rules:
1. **Title:** the first `# ` line. If there isn't one, the first line of text is used, then the file name.
2. **Subtitle/summary:** the first plain or *italic* line after the title that isn't the serves/time line.
3. **Serves/time line:** sentences or parts split by `.`, `,`, `;`, `|` or `·`. `Serves N` / `Servings: N` / `Makes N`, then `Prep …`, `Cook …`, `Total …`, `Soak …` (an optional word "time" and a colon are fine), and a method word (Stovetop, Slow cooker, Oven, Instant Pot, Air fryer, and so on).
4. **Sections:** headings `##`, `**Bold**` lines, or a bare `Ingredients:` line. Heading names are matched loosely: *ingredient* → Ingredients; *step/direction/instruction/method* → Steps; *note/tip* → Notes. Any other heading inside Ingredients or Steps becomes a sub-heading item ending in `:`.
5. **Items:** `-`, `*`, `•`, `+`, `1.` or `1)` bullets. In Steps, an indented line under a step joins that step.
6. **Notes:** a leading `Pantry note:` is removed, since the site labels the section.
7. **Credit:** `Adapted from [Name](url)` is preferred. `Source: url`, `Credit: …`, `Original recipe: url` work too, and they can go anywhere. With only a URL, the site name is the domain.
8. **Image (optional):** put the image file in the same folder and either name it like the recipe (`Example Bean Soup.jpg` or `example-bean-soup.png`) or add a line `Image: file-name.jpg` (or `![](file-name.jpg)`). Use only photos the pantry took or owns: no recipe-website photos and no photos of people.
9. **Icon (optional):** a line `Icon: chicken` picks the picture on the card when there is no photo. Names: chicken, turkey, cow, pig, fish, beans, greens, potato, rice, pasta, egg, corn, carrot, apple, bread, cupcake, pot. Frosting, cake, cookies, pie, and the other sweet words use the cupcake. Pot pie stays with chicken, and shepherd's pie stays with beef. The site uses that name when the list or recipe JSON includes `"icon": "chicken"`. This feed does not send `icon` or the ingredients list on `?recipes=list` yet. Until it does, the card matches the title, then the summary, and does not fetch the full recipe. The recipe page matches the title, then the ingredients. If nothing matches, the card shows a cooking pot. A real photo still replaces the icon.
10. Steps must be in Alice's own words (not pasted from the source site). Ingredient lists may match the source.

## Deploying (later, with James's go; not done yet)
- The recipe feed adds a **Drive read permission** to the project, so the pantry account has to approve a new consent screen once. Use the same incognito, pantry-account-only method as before. To keep the permission read-only, set the scopes explicitly in `appsscript.json` (Project Settings → "Show appsscript.json"), keeping whatever else is already there:
  ```json
  "oauthScopes": [
    "https://www.googleapis.com/auth/spreadsheets",
    "https://www.googleapis.com/auth/script.send_mail",
    "https://www.googleapis.com/auth/drive.readonly"
  ]
  ```
  Without this, Apps Script asks for full Drive access.
- Paste `Code.gs` over the old code, but keep the live project's `authorizeMail()` helper if you still want it. Run `clearRecipeCache` once from the editor to trigger the consent screen. Then **edit the existing deployment** (new version). Never create a new deployment, so the `/exec` URL stays the same.
- Smoke test: `curl -sL "$EXEC?recipes=list"` and `curl -sL "$EXEC?recipe=<slug>"`. Then run one sign-up proof test, because doPost runs in the same project.
