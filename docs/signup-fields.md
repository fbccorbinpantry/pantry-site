# Sign-up fields (intake version 2)

The page is `/signup`. `Code-intake.gs` is the matching server. The site posts to the same Apps Script address in `SIGNUP_URL` at the top of `js/signup.js`. The hidden field `form_version` is `2`. `form_lang` is `en` or `es`. The words on the page can change language. The values sent for choices stay English.

Do not put a real person's answers in this repo. Use example data only.

## How answers are sent

- One `POST` with `URLSearchParams`. No custom headers.
- Checkbox groups are one field. Checked values are joined with `|`, such as `WIC|Food stamps`. The boxes themselves have no `name`.
- `Prefer not to say` clears the other boxes in that group.
- Empty household people are left out. People are numbered `member1` through `member10`.
- The honeypot field is `website`. It should be empty.

## Required

`first_name`, `last_name`, `street`, `city`, `state`, `county`, `zip`, `household_size`, `ethnicity`.

`county` is a Kentucky county name. Whitley, Knox, Laurel, Bell, McCreary, and Clay are listed first. The rest of the Kentucky counties follow in alphabetical order. Grayson is not in the list. The last choice says "I live outside Kentucky" and stores `x Other State(s)`.

`ethnicity` is required for the main person and for each household person who is listed. Pick at least one. The stored values are African American/Black, Asian, Caucasian/White, Hispanic/Latino, Middle Eastern, Native American, Pacific Islander, North African, Native Alaskan, Native Hawaiian, Other Multi-racial, and Prefer not to answer. "Did not ask" is not on the public form. Prefer not to answer clears the other boxes in that group.

`state` is a two-letter code (`KY`, `TN`, and the other states, plus `DC`). City starts as Corbin. State starts as KY.

`household_size` is a whole number from 1 to 30.

## Optional choices

The lists are in `signup/index.html`.

- `language`: English, Spanish, Chinese, Japanese, French, Vietnamese, German, Arabic, Swahili, Ukrainian, Cantonese, Other
- `household_disability`: Yes, No, Prefer not to say
- `household_military`: No one, Veteran, Active duty, National Guard or Reserve, Prefer not to say
- `benefits`: Medicaid, Medicare, Social Security, Veterans, WIC, SSDI, TANF, Food stamps, Wellcare, Prefer not to say, Other
- `other_concerns`: At risk of homeless, Unhoused, Pregnant, Evacuee, Other
- `dietary`: Low sugar, Low sodium, Gluten-free, Dairy allergy, Peanut allergy, Tree nut allergy, Seafood allergy, Vegetarian, Vegan, Kosher, Soft diet, Halal, Infant formula, Infant food, Nutrition supplements, Prefer not to say, Other
- `cooks_holiday_meals`: Yes, No, Prefer not to say
- `gender` and `member{n}_gender`: Female, Male, Non-binary, Other, Prefer not to say
- `snap`: Yes, No, Need SNAP Application Assistance, Prefer not to answer. The question is "Does your household get SNAP (food stamps)?" The third choice is shown as "I need help applying for SNAP".
- `phone_type`: Cell or Home. It starts as Cell.
- `email`: optional. It must look like an email address when it is filled in.
- `marital_status`: Single, Married, Living together, Common law, Separated, Divorced, Widowed, Prefer not to say
- `education`: Grade 0-8, HS incomplete, HS/GED, Trade/Tech, College incomplete, 2-yr, 4-yr, Master's, PhD, Prefer not to say
- `employment`: Employed full-time, Employed part-time, Self-employed, Unemployed, Retired, Unable to work, Student, Homemaker, Prefer not to say
- `housing_type`: Own, Rent, Staying with family or friends, Shelter or transitional housing, Motel or hotel, Other, Prefer not to say
- `member{n}_relationship`: Spouse or partner, Child, Grandchild, Parent, Sibling, Other relative, Not related, Prefer not to say

## Other fields

`middle_name`, `maiden_name`, `nickname`, `dob`, `phone`, `phone_type`, `email`, `apt`, `mailing_address`, `income_monthly`, `snap`, `certify_read` (`yes` when checked), `notes`.

`dob` and `member{n}_dob` are typed as `MM/DD/YYYY`. The page adds the slashes while someone types. A month that cannot start with that digit is written as two digits (typing 4 becomes 04/). The month must be 01 to 12. The day must exist in that month, including February 29 only in a leap year. The year must be 1900 through the current year, and the full date cannot be in the future. An empty date is allowed. A date that was started but is not finished, or is not a real day, blocks Next and Submit. The form sends `MM/DD/YYYY`, which is the format the intake script checks. With JavaScript off, the script also accepts `YYYY-MM-DD`. Only the client's own birth date uses `autocomplete="bday"`.

`zip` is 5 digits. ZIP+4 (`12345-6789`) is also allowed.

`phone` is typed as digits and shown as `(606) 555-0100`. A leading 1 is dropped. An empty phone is allowed. One to nine digits shows "Please enter a 10-digit phone number." The form sends the formatted number.

On the address step, Next asks the sign-up service to check the street, apartment, city, state, and ZIP. The mailing address is not checked. The check waits at most 5 seconds. A suggested address is shown in title case when it is different from what was typed, ignoring capitals and extra spaces. A ZIP+4 by itself does not open the card. It is saved in `zip4` and `address_verified` is set to `usps`. If the building matched but the apartment is missing, the card asks for a unit number and still lets the person continue. If nothing is found, they can keep going (`not_found`). If the check is skipped, errors, times out, returns `ok: false`, or is turned off, nothing is shown and `address_verified` stays `unchecked`. `ADDRESS_CHECK_ENABLED` in `js/signup.js` turns the check on. It starts on. Submit also sends `form_lang` (`en` or `es`) and `zip4` (blank when there is none). The page does not tell the person which county the address is in.

`income_monthly` is a number from 0 to 100000. `$` and commas are allowed. Two decimals are allowed.

`certify_read` is optional. It is not a signature.

## Household people

After the household size, up to 10 people can be added. The person filling out the form is not one of those people. Names are `member1_first`, `member1_last`, `member1_dob`, `member1_relationship`, `member1_gender`, `member1_ethnicity`, then `member2_...`. If any line for a person is filled in, the first name and at least one ethnicity box are required. Removing a person renumbers the rest.

## Sheet order

The Sign-ups tab is written in this order: Identification, then Income, then Demographics. Identification is the name, phone, phone type, email, address, county, and each household person (including that person's ethnicity). Income is the monthly amount, the statement checkbox, SNAP, benefits, and other concerns. Demographics is gender, ethnicity, marital status, school, work, housing, food needs, and notes. The same order is in `apps-script/signup-columns.gs` for the live Code.gs file. The privacy note does not change. Volunteers still use the answers only to sign the household up for food.

## Privacy

Only pantry volunteers see the answers. They are used only to sign the household up for food. They are never sold. Questions that are not marked required can be skipped.

`intake-forms/FIELD-SPEC.md` was not in this repo. The page uses the privacy sentences from the intake brief. If that file's section 6 is different, it should replace the note on step 6.
