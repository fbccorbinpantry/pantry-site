/* Public meats list. Cached about one minute so cross-offs show quickly. */

var UPSTREAM = "https://script.google.com/macros/s/AKfycbyXdVrgvfl1haU17w8I2jUh9Uw6aOzsRZAscHDC7a0oiChp2hvr7-SaiE5QuDtG2Ix1eg/exec?action=meats_public";

module.exports = async function handler(req, res) {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    res.setHeader("Cache-Control", "no-store");
    res.status(405).json({ error: "unavailable" });
    return;
  }
  try {
    var response = await fetch(UPSTREAM, { redirect: "follow" });
    var text = await response.text();
    var data = JSON.parse(text);
    if (!response.ok || !data || data.ok !== true || !Array.isArray(data.items)) throw new Error("bad");
    res.setHeader("Cache-Control", "public, s-maxage=60, stale-while-revalidate=120");
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.status(200).send(text);
  } catch (error) {
    res.setHeader("Cache-Control", "no-store");
    res.status(200).json({
      ok: true,
      windowOpen: false,
      items: [],
      message: "The list goes up at 11:50 on open days."
    });
  }
};
