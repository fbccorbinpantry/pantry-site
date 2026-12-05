/* Next service block. Closures come from ?schedule=next.
   Open and close times come only from js/pantry-data.js. */

(function () {
  var CACHE_KEY = "pantrySchedule";
  var CACHE_TTL = 15 * 60 * 1000;
  var DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
  var MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  var WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

  function formatClock(hhmm) {
    var match = /^(\d{2}):(\d{2})$/.exec(String(hhmm || ""));
    if (!match) return "";
    var hour = Number(match[1]);
    var minute = Number(match[2]);
    if (hour === 12 && minute === 0) return "noon";
    if (hour === 0 && minute === 0) return "midnight";
    var suffix = hour >= 12 ? "PM" : "AM";
    var h12 = hour % 12;
    if (h12 === 0) h12 = 12;
    if (minute === 0) return h12 + " " + suffix;
    var mm = minute < 10 ? "0" + minute : String(minute);
    return h12 + ":" + mm + " " + suffix;
  }

  function formatRange(openTime, closeTime) {
    var open = formatClock(openTime);
    var close = formatClock(closeTime);
    if (!open || !close) return "";
    return open + " to " + close;
  }

  function easternParts(date) {
    var fmt = new Intl.DateTimeFormat("en-US", {
      timeZone: "America/New_York",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23"
    });
    var parts = fmt.formatToParts(date);
    var map = {};
    for (var i = 0; i < parts.length; i++) map[parts[i].type] = parts[i].value;
    var hour = Number(map.hour);
    if (hour === 24) hour = 0;
    return {
      year: map.year,
      month: map.month,
      day: map.day,
      hour: hour,
      minute: Number(map.minute),
      ymd: map.year + "-" + map.month + "-" + map.day
    };
  }

  function validDate(ymd) {
    if (!DATE_RE.test(ymd || "")) return false;
    var year = Number(ymd.slice(0, 4));
    var month = Number(ymd.slice(5, 7));
    var day = Number(ymd.slice(8, 10));
    if (month < 1 || month > 12 || day < 1 || day > 31) return false;
    var utc = new Date(Date.UTC(year, month - 1, day));
    return utc.getUTCFullYear() === year && utc.getUTCMonth() === month - 1 && utc.getUTCDate() === day;
  }

  function utcDate(ymd) {
    return new Date(Date.UTC(Number(ymd.slice(0, 4)), Number(ymd.slice(5, 7)) - 1, Number(ymd.slice(8, 10))));
  }

  function weekdayName(ymd) {
    return WEEKDAYS[utcDate(ymd).getUTCDay()];
  }

  function monthDay(ymd) {
    return MONTHS[Number(ymd.slice(5, 7)) - 1] + " " + Number(ymd.slice(8, 10));
  }

  function dayGap(fromYmd, toYmd) {
    var ms = utcDate(toYmd).getTime() - utcDate(fromYmd).getTime();
    return Math.round(ms / 86400000);
  }

  function minutes(hhmm) {
    var match = /^(\d{2}):(\d{2})$/.exec(String(hhmm || ""));
    if (!match) return null;
    return Number(match[1]) * 60 + Number(match[2]);
  }

  function clipReason(reason) {
    var text = String(reason || "").replace(/\s+/g, " ").trim();
    if (text.length <= 60) return text;
    return text.slice(0, 60).trim();
  }

  function upcomingLabel(day) {
    var when = monthDay(day.date);
    if (day.open) return when;
    var reason = clipReason(day.reason);
    if (!reason) return when + ": closed";
    if (reason.toLowerCase() === "5th thursday") return when + ": closed (5th Thursday)";
    return when + ": closed (" + reason + ")";
  }

  function closedLine(day) {
    var when = monthDay(day.date);
    var reason = clipReason(day.reason);
    if (!reason) return "Closed " + when;
    if (reason.toLowerCase() === "5th thursday") return "Closed " + when + " (5th Thursday of the month)";
    return "Closed " + when + " for " + reason;
  }

  function unit(count, word) {
    return count + " " + word + (count === 1 ? "" : "s");
  }

  function countdownText(nowYmd, nowMinutes, target, openMin, closeMin, closeLabel) {
    var gap = dayGap(nowYmd, target.date);
    if (gap >= 2) return "in " + gap + " days";
    if (gap === 1) return "tomorrow";
    if (nowMinutes < openMin) {
      var left = openMin - nowMinutes;
      if (left < 1) left = 1;
      var hours = Math.floor(left / 60);
      var mins = left % 60;
      var bits = [];
      if (hours > 0) bits.push(unit(hours, "hour"));
      if (mins > 0) bits.push(unit(mins, "minute"));
      return "today, starts in " + bits.join(" ");
    }
    return "open now until " + closeLabel;
  }

  function cleanDays(feed) {
    var raw = feed && Array.isArray(feed.days) ? feed.days : [];
    var days = [];
    for (var i = 0; i < raw.length; i++) {
      var day = raw[i];
      if (!day || !validDate(day.date) || typeof day.open !== "boolean") continue;
      days.push({ date: day.date, open: day.open, reason: day.reason });
    }
    days.sort(function (a, b) {
      if (a.date < b.date) return -1;
      if (a.date > b.date) return 1;
      return 0;
    });
    return days;
  }

  function describe(feed, now, openTime, closeTime) {
    var openMin = minutes(openTime);
    var closeMin = minutes(closeTime);
    var range = formatRange(openTime, closeTime);
    if (openMin === null || closeMin === null || !range) return { ok: false, range: range };
    var parts = easternParts(now);
    var nowMinutes = parts.hour * 60 + parts.minute;
    var days = cleanDays(feed);
    var next = null;
    for (var i = 0; i < days.length; i++) {
      if (!days[i].open) continue;
      if (days[i].date < parts.ymd) continue;
      if (days[i].date === parts.ymd && nowMinutes >= closeMin) continue;
      next = days[i];
      break;
    }
    if (!next) return { ok: false, range: range };

    var closed = [];
    for (var c = 0; c < days.length; c++) {
      if (days[c].date >= next.date) break;
      if (!days[c].open) closed.push(closedLine(days[c]));
    }

    var upcoming = [];
    for (var u = 0; u < days.length && upcoming.length < 3; u++) {
      if (days[u].date <= next.date) continue;
      upcoming.push(upcomingLabel(days[u]));
    }

    return {
      ok: true,
      date: next.date,
      headingDate: weekdayName(next.date) + ", " + monthDay(next.date),
      range: range,
      countdown: countdownText(parts.ymd, nowMinutes, next, openMin, closeMin, formatClock(closeTime)),
      closed: closed,
      upcoming: upcoming,
      calendarMissing: !(feed && feed.calendar === true)
    };
  }

  function regularLine(openTime, closeTime) {
    var range = formatRange(openTime, closeTime);
    if (!range) return "";
    return "Open Thursdays, " + range + ". Closed on the 5th Thursday of a month and on some holidays.";
  }

  function loadingLine(openTime, closeTime) {
    var range = formatRange(openTime, closeTime);
    if (!range) return "Open most Thursdays.";
    return "Open most Thursdays, " + range + ".";
  }

  function nowDate() {
    if (typeof window.PANTRY_CLOCK === "function") {
      var clock = window.PANTRY_CLOCK();
      if (clock instanceof Date && !isNaN(clock.getTime())) return clock;
    }
    return new Date();
  }

  function readCache() {
    try {
      var raw = sessionStorage.getItem(CACHE_KEY);
      if (!raw) return null;
      var parsed = JSON.parse(raw);
      if (!parsed || typeof parsed.ts !== "number") return null;
      if (Date.now() - parsed.ts > CACHE_TTL) return null;
      return parsed.value;
    } catch (error) {
      return null;
    }
  }

  function writeCache(value) {
    try {
      sessionStorage.setItem(CACHE_KEY, JSON.stringify({ ts: Date.now(), value: value }));
    } catch (error) {
      /* ignore quota errors */
    }
  }

  function fetchSchedule() {
    if (typeof PANTRY_API !== "string" || !PANTRY_API || PANTRY_API === PANTRY_API_PLACEHOLDER) {
      return Promise.reject(new Error("no feed"));
    }
    var controller = typeof AbortController === "function" ? new AbortController() : null;
    var timer = setTimeout(function () {
      if (controller) controller.abort();
    }, 10000);
    var options = { method: "GET" };
    if (controller) options.signal = controller.signal;
    return fetch(PANTRY_API + "?schedule=next", options).then(function (response) {
      if (!response.ok) throw new Error("bad response");
      return response.json();
    }).then(function (data) {
      clearTimeout(timer);
      if (!data || !Array.isArray(data.days)) throw new Error("bad schedule");
      writeCache(data);
      return data;
    }, function (error) {
      clearTimeout(timer);
      throw error;
    });
  }

  function clearNode(node) {
    if (node) node.textContent = "";
  }

  function render(feed) {
    var data = window.PANTRY || {};
    var heading = document.getElementById("next-service-heading");
    var count = document.getElementById("next-service-count");
    var closed = document.getElementById("next-service-closed");
    var status = document.getElementById("next-service-status");
    var regular = document.getElementById("next-service-regular");
    var upcoming = document.getElementById("next-service-upcoming");
    var faq = document.getElementById("hours-faq");
    if (!heading) return;

    var rule = regularLine(data.openTime, data.closeTime);
    if (faq && rule) faq.textContent = rule;

    var result = describe(feed, nowDate(), data.openTime, data.closeTime);
    if (!result.ok) {
      heading.textContent = "Open most Thursdays. Closed on the 5th Thursday of a month and on some holidays.";
      clearNode(count);
      clearNode(closed);
      clearNode(status);
      if (status && data.hours) status.textContent = data.hours;
      if (regular) regular.hidden = true;
      if (upcoming) upcoming.hidden = true;
      return;
    }

    heading.textContent = "";
    heading.appendChild(document.createTextNode("Next service: "));
    var time = document.createElement("time");
    time.setAttribute("datetime", result.date);
    time.textContent = result.headingDate;
    heading.appendChild(time);
    heading.appendChild(document.createTextNode(", " + result.range));

    if (count) count.textContent = result.countdown;

    clearNode(closed);
    if (closed) {
      for (var i = 0; i < result.closed.length; i++) {
        var line = document.createElement("p");
        line.textContent = result.closed[i];
        closed.appendChild(line);
      }
    }

    clearNode(status);
    if (status && result.calendarMissing) {
      status.appendChild(document.createTextNode("Holiday closings may not be listed. Call "));
      var phone = document.createElement("a");
      phone.href = data.phoneHref || "#phone";
      phone.textContent = data.phone || "";
      status.appendChild(phone);
      status.appendChild(document.createTextNode(" to check."));
    }

    if (regular && rule) {
      regular.hidden = false;
      regular.textContent = rule;
    }

    if (upcoming) {
      var list = upcoming.querySelector("ul");
      if (list) {
        list.textContent = "";
        for (var n = 0; n < result.upcoming.length; n++) {
          var item = document.createElement("li");
          item.textContent = result.upcoming[n];
          list.appendChild(item);
        }
      }
      upcoming.hidden = result.upcoming.length === 0;
    }
  }

  function load(force) {
    var cached = force ? null : readCache();
    if (cached) {
      render(cached);
      return Promise.resolve(cached);
    }
    return fetchSchedule().then(function (feed) {
      render(feed);
      return feed;
    }).catch(function () {
      render(null);
      return null;
    });
  }

  window.PantrySchedule = {
    formatClock: formatClock,
    formatRange: formatRange,
    easternParts: easternParts,
    describe: describe,
    regularLine: regularLine
  };

  if (!document.getElementById("next-service")) return;

  var data = window.PANTRY || {};
  var heading = document.getElementById("next-service-heading");
  var startLine = loadingLine(data.openTime, data.closeTime);
  if (heading && startLine) heading.textContent = startLine;
  var faq = document.getElementById("hours-faq");
  var rule = regularLine(data.openTime, data.closeTime);
  if (faq && rule) faq.textContent = rule;

  load(false);
  setInterval(function () {
    var cached = readCache();
    if (!cached) load(true);
    else render(cached);
  }, 60000);
  document.addEventListener("visibilitychange", function () {
    if (document.visibilityState === "visible") load(false);
  });
})();
