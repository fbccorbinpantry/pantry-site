/* Next service block. Closures come from ?schedule=next.
   Open and close times come only from js/pantry-data.js.
   Past dates missing from the feed use PANTRY.pastDays. */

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

    return {
      ok: true,
      date: next.date,
      headingDate: weekdayName(next.date) + ", " + monthDay(next.date),
      range: range,
      countdown: countdownText(parts.ymd, nowMinutes, next, openMin, closeMin, formatClock(closeTime)),
      closed: closed,
      calendarMissing: !(feed && feed.calendar === true)
    };
  }

  var FULL_MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  var viewYear = 0;
  var viewMonth = 0;
  var latestFeed = null;

  function ymdOf(year, month, day) {
    var m = month < 10 ? "0" + month : String(month);
    var d = day < 10 ? "0" + day : String(day);
    return year + "-" + m + "-" + d;
  }

  function fullDate(ymd) {
    return weekdayName(ymd) + ", " + FULL_MONTHS[Number(ymd.slice(5, 7)) - 1] + " " + Number(ymd.slice(8, 10));
  }

  function dayKind(year, month, day, byDate) {
    var ymd = ymdOf(year, month, day);
    var weekday = utcDate(ymd).getUTCDay();
    var fromFeed = byDate[ymd];
    if (weekday === 0) {
      return { ymd: ymd, kind: "sunday", reason: "" };
    }
    if (weekday === 4) {
      var fifth = day >= 29;
      if (fifth && !(fromFeed && fromFeed.open === true)) {
        var fifthReason = fromFeed ? clipReason(fromFeed.reason) : "";
        if (!fifthReason || fifthReason.toLowerCase() === "5th thursday") fifthReason = "5th Thursday";
        return { ymd: ymd, kind: "closed", reason: fifthReason };
      }
      if (fromFeed && fromFeed.open === false) {
        return { ymd: ymd, kind: "closed", reason: clipReason(fromFeed.reason) };
      }
      return { ymd: ymd, kind: "open", reason: "" };
    }
    return { ymd: ymd, kind: "plain", reason: "" };
  }

  function dayLabel(info, worship) {
    var spoken = fullDate(info.ymd);
    if (info.kind === "sunday") return spoken + ": worship " + worship;
    if (info.kind === "open") return spoken + ": open";
    if (info.kind === "closed") {
      return info.reason ? spoken + ": closed, " + info.reason : spoken + ": closed";
    }
    return spoken;
  }

  function daysByDate(feed) {
    var byDate = {};
    var days = cleanDays(feed);
    for (var i = 0; i < days.length; i++) byDate[days[i].date] = days[i];
    /* Feed wins. pastDays only fills dates the live feed no longer returns. */
    var local = window.PANTRY && Array.isArray(window.PANTRY.pastDays) ? window.PANTRY.pastDays : [];
    var extra = cleanDays({ days: local });
    for (var j = 0; j < extra.length; j++) {
      if (!byDate[extra[j].date]) byDate[extra[j].date] = extra[j];
    }
    return byDate;
  }

  function buildMonth(year, month, feed, now, worship) {
    var byDate = daysByDate(feed);
    var count = new Date(Date.UTC(year, month, 0)).getUTCDate();
    var pad = new Date(Date.UTC(year, month - 1, 1)).getUTCDay();
    var today = easternParts(now).ymd;
    var worshipText = worship || "10:30 AM";
    var cells = [];
    for (var blank = 0; blank < pad; blank++) cells.push(null);
    for (var day = 1; day <= count; day++) {
      var info = dayKind(year, month, day, byDate);
      info.number = day;
      info.today = info.ymd === today;
      info.label = dayLabel(info, worshipText);
      cells.push(info);
    }
    while (cells.length % 7 !== 0) cells.push(null);
    var weeks = [];
    for (var w = 0; w < cells.length; w += 7) weeks.push(cells.slice(w, w + 7));
    return {
      caption: FULL_MONTHS[month - 1] + " " + year,
      weeks: weeks
    };
  }

  function legendItems(data) {
    var range = formatRange(data.openTime, data.closeTime) || "noon to 2 PM";
    var school = data.sundaySchool || "9:30 AM";
    var worship = data.worship || "10:30 AM";
    return [
      { kind: "open", text: "Open, " + range },
      { kind: "closed", text: "Closed" },
      { kind: "sunday", text: "Sunday worship: Sunday School " + school + ", Worship " + worship }
    ];
  }

  function renderLegend(legend, data) {
    var items = legendItems(data);
    legend.textContent = "";
    for (var i = 0; i < items.length; i++) {
      var item = document.createElement("li");
      if (items[i].kind === "sunday") item.className = "cal-legend-sunday";
      var swatch = document.createElement("span");
      swatch.className = "cal-swatch cal-" + items[i].kind;
      swatch.setAttribute("aria-hidden", "true");
      if (items[i].kind === "sunday") {
        swatch.appendChild(crossIcon());
      } else {
        var mark = document.createElement("span");
        mark.className = "cal-mark";
        mark.textContent = markChar(items[i].kind);
        swatch.appendChild(mark);
      }
      var words = document.createElement("span");
      words.className = "cal-legend-words";
      words.textContent = items[i].text;
      item.appendChild(swatch);
      item.appendChild(words);
      legend.appendChild(item);
    }
  }

  function markChar(kind) {
    if (kind === "open") return "✓";
    if (kind === "closed") return "✕";
    return "";
  }

  function crossIcon() {
    var svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 16 16");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("focusable", "false");
    svg.className.baseVal = "cal-cross";
    var path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute("d", "M8 1.5v13M3 5.5h10");
    path.setAttribute("fill", "none");
    path.setAttribute("stroke", "currentColor");
    path.setAttribute("stroke-width", "2");
    path.setAttribute("stroke-linecap", "round");
    svg.appendChild(path);
    return svg;
  }

  function ensureView() {
    if (viewYear) return;
    var parts = easternParts(nowDate());
    viewYear = Number(parts.year);
    viewMonth = Number(parts.month);
  }

  function renderCalendar() {
    var body = document.getElementById("cal-body");
    var caption = document.getElementById("cal-caption");
    var tableCaption = document.getElementById("cal-table-caption");
    var legend = document.getElementById("cal-legend");
    var prev = document.getElementById("cal-prev");
    var next = document.getElementById("cal-next");
    if (!body) return;
    ensureView();
    var data = window.PANTRY || {};
    var model = buildMonth(viewYear, viewMonth, latestFeed, nowDate(), data.worship);
    if (caption) caption.textContent = model.caption;
    if (tableCaption) tableCaption.textContent = model.caption;
    body.textContent = "";
    for (var w = 0; w < model.weeks.length; w++) {
      var row = document.createElement("tr");
      for (var c = 0; c < model.weeks[w].length; c++) {
        var info = model.weeks[w][c];
        var cell = document.createElement("td");
        if (!info) {
          cell.className = "cal-empty";
          cell.setAttribute("aria-hidden", "true");
          row.appendChild(cell);
          continue;
        }
        cell.className = "cal-" + info.kind + (info.today ? " cal-today" : "");
        var hidden = document.createElement("span");
        hidden.className = "visually-hidden";
        hidden.textContent = info.label;
        cell.appendChild(hidden);
        var face = document.createElement("span");
        face.className = "cal-face";
        face.setAttribute("aria-hidden", "true");
        var num = document.createElement("span");
        num.className = "cal-num";
        num.textContent = String(info.number);
        face.appendChild(num);
        if (info.kind === "sunday") {
          face.appendChild(crossIcon());
          var word = document.createElement("span");
          word.className = "cal-word";
          word.textContent = "Worship";
          face.appendChild(word);
        } else if (markChar(info.kind)) {
          var mark = document.createElement("span");
          mark.className = "cal-mark";
          mark.textContent = markChar(info.kind);
          face.appendChild(mark);
        }
        cell.appendChild(face);
        row.appendChild(cell);
      }
      body.appendChild(row);
    }
    if (legend) renderLegend(legend, data);
    var current = easternParts(nowDate());
    var atNow = viewYear === Number(current.year) && viewMonth === Number(current.month);
    if (prev) prev.disabled = atNow;
    if (next) next.disabled = false;
  }

  function shiftMonth(step) {
    ensureView();
    viewMonth += step;
    if (viewMonth > 12) {
      viewMonth = 1;
      viewYear += 1;
    }
    if (viewMonth < 1) {
      viewMonth = 12;
      viewYear -= 1;
    }
    var current = easternParts(nowDate());
    if (viewYear < Number(current.year) || (viewYear === Number(current.year) && viewMonth < Number(current.month))) {
      viewYear = Number(current.year);
      viewMonth = Number(current.month);
    }
    renderCalendar();
  }

  function scheduleRange(openTime, closeTime) {
    var open = formatClock(openTime);
    var close = formatClock(closeTime);
    if (!open || !close) return "";
    if (open === "noon") open = "Noon";
    return open + " - " + close;
  }

  function regularLine(openTime, closeTime) {
    var range = scheduleRange(openTime, closeTime);
    if (!range) return "";
    return "Open Thursdays, " + range + ". Closed 5th Thursdays & some holidays";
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
    var faq = document.getElementById("hours-faq");
    if (!heading) return;

    var rule = regularLine(data.openTime, data.closeTime);
    if (faq && rule) faq.textContent = rule;

    var result = describe(feed, nowDate(), data.openTime, data.closeTime);
    if (!result.ok) {
      heading.textContent = rule || "Open Thursdays. Closed 5th Thursdays & some holidays";
      clearNode(count);
      clearNode(closed);
      clearNode(status);
      if (status && data.hours) status.textContent = data.hours;
      if (regular) regular.hidden = true;
      renderCalendar();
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

    renderCalendar();
  }

  function load(force) {
    var cached = force ? null : readCache();
    if (cached) {
      latestFeed = cached;
      render(cached);
      return Promise.resolve(cached);
    }
    return fetchSchedule().then(function (feed) {
      latestFeed = feed;
      render(feed);
      return feed;
    }).catch(function () {
      latestFeed = null;
      render(null);
      return null;
    });
  }

  function serviceDay(year, month, day, feed) {
    return dayKind(Number(year), Number(month), Number(day), daysByDate(feed || {}));
  }

  window.PantrySchedule = {
    formatClock: formatClock,
    formatRange: formatRange,
    easternParts: easternParts,
    describe: describe,
    regularLine: regularLine,
    buildMonth: buildMonth,
    serviceDay: serviceDay
  };

  if (!document.getElementById("next-service")) return;

  var data = window.PANTRY || {};
  var heading = document.getElementById("next-service-heading");
  var startLine = loadingLine(data.openTime, data.closeTime);
  if (heading && startLine) heading.textContent = startLine;
  var faq = document.getElementById("hours-faq");
  var rule = regularLine(data.openTime, data.closeTime);
  if (faq && rule) faq.textContent = rule;
  renderCalendar();
  var prevButton = document.getElementById("cal-prev");
  var nextButton = document.getElementById("cal-next");
  if (prevButton) prevButton.addEventListener("click", function () { shiftMonth(-1); });
  if (nextButton) nextButton.addEventListener("click", function () { shiftMonth(1); });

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
