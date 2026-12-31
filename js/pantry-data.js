/* Volunteers: edit the values below. Every page uses this file.
   Change the words inside the quotes. Keep the quotes.
   Do not put any person's private information in this file.
   Do not edit below the line that says STOP. */

window.PANTRY = {
  hours: "Thursdays, 12 to 2 PM",
  /* openTime and closeTime must match the hours line above. 24-hour, Eastern. */
  openTime: "12:00",
  closeTime: "14:00",
  /* Sunday times are from the church weekly schedule at corbinfbc.org. */
  churchUrl: "http://www.corbinfbc.org/",
  sundaySchool: "9:30 AM",
  worship: "10:30 AM",
  locationName: "FBC Family Life Center, beside the church",
  address: "401 N. Laurel Ave, Corbin, KY 40701",
  phone: "606-528-4738",
  email: "fbccorbinpantry@gmail.com",
  counties: ["Knox", "Whitley", "Laurel"],
  donateUrl: "https://forms.ministryforms.net/viewForm.aspx?formid=be0382f8-d34b-4098-b5ba-e1b89a0f304e&fundId=174151",
  donateHint: "The church's giving page starts on Recurring. Tap One-time to give just once.",
  /* Past Thursdays the live schedule feed no longer lists.
     The calendar uses these only when a date is missing from the feed.
     date is YYYY-MM-DD. open is true or false. reason is optional words for a closed day. */
  pastDays: [
    { date: "2026-12-24", open: false, reason: "Christmas Eve" }
  ],
  /* Yearly TEFAP chart. Change these when Kentucky posts a new handbook. */
  tefapYear: 2026,
  tefapSource: "Kentucky Department of Agriculture, 2026 The Emergency Food Assistance Program handbook, Appendix I, Income Guidelines",
  tefapSourceUrl: "https://www.kyagr.com/consumer/documents/FD_EFAP_Handbook_2026.pdf",
  tefapMonthly: [2461, 3337, 4212, 5088, 5964, 6839, 7715, 8591],
  tefapExtra: 876
};

/* STOP. You do not need to change anything below this line. */

(function () {
  var data = window.PANTRY;
  if (!data) return;

  function formatCounties(counties) {
    if (typeof counties === "string") return counties.trim();
    if (!Array.isArray(counties)) return "";
    var names = [];
    for (var i = 0; i < counties.length; i++) {
      var name = String(counties[i] || "").trim();
      if (name) names.push(name);
    }
    if (!names.length) return "";
    if (names.length === 1) return names[0] + " County";
    if (names.length === 2) return names[0] + " and " + names[1] + " counties";
    return names.slice(0, -1).join(", ") + ", and " + names[names.length - 1] + " counties";
  }

  data.mapsUrl =
    "https://www.google.com/maps/search/?api=1&query=" +
    encodeURIComponent(data.address || "");

  var digits = String(data.phone || "").replace(/\D/g, "");
  if (digits.length === 10) data.phoneHref = "tel:+1" + digits;
  else if (digits.length === 11 && digits.charAt(0) === "1") data.phoneHref = "tel:+" + digits;
  else if (digits) data.phoneHref = "tel:" + digits;
  else data.phoneHref = "#phone";

  data.emailHref = data.email ? "mailto:" + data.email : "#email";
  data.countyList = formatCounties(data.counties);
})();
