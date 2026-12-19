/* Waiver Watch: renders data/waivers.json. All data goes in via textContent, never innerHTML. */
(function () {
  "use strict";

  var EMAIL = (typeof ALERT_EMAIL === "string" && ALERT_EMAIL) || "waiverwatch.alerts@gmail.com";
  var PENDING_PREVIEW = 12;
  var DAY = 86400000;

  function mailto(subject, body) {
    return "mailto:" + EMAIL + "?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(body);
  }

  var ALERT_BODY = "Please send me Waiver Watch alerts.\n\nCompany:\nWhat you make:\nYour email:\n";

  // Small DOM builder. Text is always set with textContent.
  function el(tag, attrs, kids) {
    var n = document.createElement(tag);
    if (attrs) for (var k in attrs) {
      if (k === "text") n.textContent = attrs[k];
      else if (k === "className") n.className = attrs[k];
      else n.setAttribute(k, attrs[k]);
    }
    (kids || []).forEach(function (c) { if (c) n.appendChild(typeof c === "string" ? document.createTextNode(c) : c); });
    return n;
  }

  // Many buyer and product names arrive in ALL CAPS. Soften them so they read like names.
  var KEEP_UPPER = /^(LLC|INC|USA|US|HVAC|VRF|LED|HUD|EPA|DOT|FTA|FHWA|USDA|DOE|ADA|II|III|IV|PV|EV|NY|NYC|LA|DC|AK|CO|WA|MN|KY|SCADA|UV|IP|IO|BABA|PVC|HDPE|AC|DC|PLC)$/;
  var SMALL = /^(a|an|and|as|at|by|for|in|of|on|or|the|to|with)$/;
  function soften(s) {
    s = String(s || "").trim();
    if (!s || /[a-z]/.test(s)) return s;
    return s.toLowerCase().split(/(\s+|[-\/(),&])/).map(function (w, i) {
      var up = w.toUpperCase();
      if (KEEP_UPPER.test(up.replace(/[.,]/g, ""))) return up;
      if (i > 0 && SMALL.test(w)) return w;
      return w.charAt(0).toUpperCase() + w.slice(1);
    }).join("");
  }

  function money(n) {
    if (typeof n !== "number" || !isFinite(n) || n <= 0) return null;
    return "$" + Math.round(n).toLocaleString("en-US");
  }

  function todayUTC() {
    var d = new Date();
    return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
  }
  function parseDay(s) {
    var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s || "");
    return m ? Date.UTC(+m[1], +m[2] - 1, +m[3]) : null;
  }
  function niceDate(t) {
    return new Date(t).toLocaleDateString("en-US", { timeZone: "UTC", month: "long", day: "numeric", year: "numeric" });
  }
  function daysLeft(w) {
    var t = parseDay(w.comment_deadline);
    return t === null ? null : Math.round((t - todayUTC()) / DAY);
  }

  function productOf(w) {
    var items = Array.isArray(w.items) ? w.items.filter(function (i) { return i && i.product; }) : [];
    var first = items.length ? items[0].product : (w.title || "Unnamed product");
    return { name: soften(first), more: Math.max(0, items.length - 1) };
  }

  function card(w, open) {
    var p = productOf(w);
    var left = daysLeft(w);
    var deadlineText, urgent = false;
    if (open) {
      deadlineText = left === 0 ? "Last day to comment" : left + (left === 1 ? " day left" : " days left") + " to comment";
      urgent = left <= 5;
    } else {
      deadlineText = "Comment window closed — decision pending";
    }
    var t = parseDay(w.comment_deadline);

    var h = el("h3", { text: p.name }, [
      p.more ? el("span", { className: "more", text: "+ " + p.more + " more item" + (p.more > 1 ? "s" : "") }) : null
    ]);

    var dl = el("p", { className: "deadline" + (urgent ? " urgent" : "") }, [
      deadlineText,
      t !== null && open ? el("span", { className: "date", text: "Closes " + niceDate(t) }) : null
    ]);

    var dollars = money(w.amount_usd);
    function fact(label, value, cls, wide) {
      return el("div", wide ? { className: "wide" } : null, [el("dt", { text: label }), el("dd", { text: value, className: cls || "" })]);
    }
    var facts = el("dl", { className: "facts" }, [
      fact("Buyer", soften(w.buyer) || "Not listed", "", true),
      fact("Federal agency", w.agency || "Not listed"),
      fact("Project's federal funding", dollars || "Not listed", dollars ? "money" : "")
    ]);

    var actions = el("div", { className: "actions" });
    if (w.comment_link) {
      actions.appendChild(el("a", {
        className: "btn " + (open ? "btn-ink" : "btn-line"),
        href: w.comment_link, target: "_blank", rel: "noopener noreferrer",
        text: open ? "Comment to the agency" : "Read the waiver"
      }));
    }
    var subj = "I make: " + p.name + " (waiver " + (w.id || "unknown") + ")";
    var body = "I make this product.\n\nCompany:\nWhat you make:\nYour email:\n\n---\nWaiver: " + (w.title || "") +
      "\nBuyer: " + (w.buyer || "") + "\nAgency: " + (w.agency || "") + "\nWaiver id: " + (w.id || "") + "\n";
    actions.appendChild(el("a", { className: "btn btn-line", href: mailto(subj, body), text: "I make this" }));

    return el("article", { className: "card" }, [h, dl, facts, actions]);
  }

  function render(data) {
    var waivers = Array.isArray(data && data.waivers) ? data.waivers : [];
    // Recompute open/closed from today's date, not the date the file was made.
    var open = [], pending = [];
    waivers.forEach(function (w) {
      var left = daysLeft(w);
      (left !== null && left >= 0 ? open : pending).push(w);
    });
    open.sort(function (a, b) { return daysLeft(a) - daysLeft(b); });
    pending.sort(function (a, b) { return (b.comment_deadline || "").localeCompare(a.comment_deadline || ""); });

    var openList = document.getElementById("open-list");
    var openSub = document.getElementById("open-sub");
    openList.textContent = "";
    if (open.length) {
      openSub.textContent = open.length === 1
        ? "1 waiver you can still comment on."
        : open.length + " waivers you can still comment on. Soonest deadline first.";
      open.forEach(function (w) { openList.appendChild(card(w, true)); });
    } else {
      openSub.textContent = "Nothing is open for comment today.";
      openList.appendChild(el("p", { className: "empty", text: "Get alerts and we will email you the day a new one opens." }));
    }

    var pList = document.getElementById("pending-list");
    var toggle = document.getElementById("pending-toggle");
    if (pending.length) {
      document.getElementById("pending-h").hidden = false;
      document.getElementById("pending-sub").hidden = false;
      var shown = false;
      var draw = function () {
        pList.textContent = "";
        (shown ? pending : pending.slice(0, PENDING_PREVIEW)).forEach(function (w) { pList.appendChild(card(w, false)); });
        toggle.textContent = shown ? "Show fewer" : "Show all " + pending.length + " pending";
        toggle.setAttribute("aria-expanded", String(shown));
      };
      toggle.hidden = pending.length <= PENDING_PREVIEW;
      toggle.onclick = function () {
        shown = !shown; draw();
        if (!shown) document.getElementById("pending-h").scrollIntoView();
      };
      draw();
    }

    var g = parseDay(data && data.generated);
    if (g !== null) document.getElementById("gen-date").textContent = niceDate(g);
    if (data && typeof data.source === "string" && /^https:\/\//.test(data.source)) {
      document.getElementById("source-link").href = data.source;
    }
  }

  function init() {
    ["alerts-btn", "alerts-btn-2"].forEach(function (id) {
      var b = document.getElementById(id);
      if (b) b.href = mailto("Send me Waiver Watch alerts", ALERT_BODY);
    });
    var c = document.getElementById("contact-link");
    c.href = "mailto:" + EMAIL; c.textContent = EMAIL;

    fetch("data/waivers.json", { cache: "no-cache" })
      .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
      .then(render)
      .catch(function () {
        document.getElementById("open-sub").textContent = "";
        var list = document.getElementById("open-list");
        list.textContent = "";
        list.appendChild(el("p", { className: "error", text: "The list did not load. Reload the page, or get alerts by email instead." }));
      });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
