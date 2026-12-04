(function () {
  "use strict";

  var TAX = 36.0;
  var TAX_NORTH_CUT = 9.6;
  var VAT = 0.25;
  var DEBOUNCE_MS = 150;
  var form = document.getElementById("calc");
  var statusEl = document.getElementById("status");
  var resultsEl = document.getElementById("results");
  var timer = 0;

  function num(id) {
    var el = document.getElementById(id);
    var raw = String(el.value || "").replace(/\s/g, "").replace(",", ".");
    var v = parseFloat(raw);
    return isFinite(v) && v >= 0 && raw !== "" ? v : 0;
  }

  function money(kr) {
    return kr.toLocaleString("sv-SE", { minimumFractionDigits: 0, maximumFractionDigits: 0 }) + " kr";
  }

  function money2(kr) {
    return kr.toLocaleString("sv-SE", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " kr";
  }

  function ore(v) {
    return v.toLocaleString("sv-SE", { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + " öre/kWh";
  }

  function deal(prefix, kwh, taxOre) {
    var price = num(prefix + "-price");
    var markup = num(prefix + "-markup");
    var fee = num(prefix + "-fee");
    var energyKr = ((price + markup) * kwh) / 100;
    var feeKr = fee * 12;
    var taxKr = (taxOre * kwh) / 100;
    var gridVar = num("grid-var");
    var gridFix = num("grid-fix");
    var gridKr = (gridVar * kwh) / 100 + gridFix * 12;
    var subtotal = energyKr + feeKr + taxKr + gridKr;
    var vatKr = subtotal * VAT;
    var total = subtotal + vatKr;
    return {
      filled: price > 0 || markup > 0 || fee > 0,
      energyKr: energyKr,
      feeKr: feeKr,
      taxKr: taxKr,
      gridKr: gridKr,
      vatKr: vatKr,
      total: total,
      perMonth: total / 12,
      effective: kwh > 0 ? (total * 100) / kwh : 0
    };
  }

  function row(label, value, emph) {
    return "<tr" + (emph ? ' class="emph"' : "") + "><th>" + label + "</th><td>" + value + "</td></tr>";
  }

  function card(title, d, kwh, win) {
    var html = '<article class="card' + (win ? " win" : "") + '">';
    html += "<h3>" + title + (win ? " · lägre kostnad" : "") + "</h3>";
    html += '<p class="total">' + money(d.total) + "/år</p>";
    html += '<p class="sub">' + money2(d.perMonth) + "/mån · " + ore(d.effective) + " inkl. moms</p>";
    html += '<table class="rows">';
    html += row("Elhandel, elpris och påslag", money2(d.energyKr), false);
    html += row("Månadsavgift elhandel", money2(d.feeKr), false);
    html += row("Energiskatt", money2(d.taxKr), false);
    html += row("Nätavgift", money2(d.gridKr), false);
    html += row("Moms 25 %", money2(d.vatKr), false);
    html += row("Totalt inkl. moms", money(d.total), true);
    html += "</table></article>";
    return html;
  }

  function render() {
    var kwh = num("kwh");
    var taxOre = document.getElementById("north").checked ? TAX - TAX_NORTH_CUT : TAX;
    var a = deal("a", kwh, taxOre);
    var b = deal("b", kwh, taxOre);
    if (kwh <= 0) {
      statusEl.textContent = "Ange en årsförbrukning för att räkna ut kostnaden.";
      resultsEl.textContent = "";
      return;
    }
    var parts = [];
    if (a.filled) parts.push({ name: "Avtal A", d: a });
    if (b.filled) parts.push({ name: "Avtal B", d: b });
    if (!parts.length) {
      statusEl.textContent = "Fyll i minst ett avtalspris för att se årskostnaden.";
      resultsEl.textContent = "";
      return;
    }
    var msg = kwh.toLocaleString("sv-SE") + " kWh/år · energiskatt " + taxOre.toLocaleString("sv-SE", { minimumFractionDigits: 1 }) + " öre/kWh exkl. moms.";
    var win = "";
    if (parts.length === 2) {
      var diff = Math.abs(a.total - b.total);
      if (diff < 1) {
        msg += " Avtalen landar på ungefär samma årskostnad.";
      } else if (a.total < b.total) {
        win = "A";
        msg += " Avtal A blir " + money(diff) + " billigare per år.";
      } else {
        win = "B";
        msg += " Avtal B blir " + money(diff) + " billigare per år.";
      }
    }
    statusEl.textContent = msg;
    var html = "";
    if (a.filled) html += card("Avtal A", a, kwh, win === "A");
    if (b.filled) html += card("Avtal B", b, kwh, win === "B");
    resultsEl.innerHTML = html;
  }

  function schedule() {
    if (timer) clearTimeout(timer);
    timer = setTimeout(function () {
      timer = 0;
      render();
    }, DEBOUNCE_MS);
  }

  form.addEventListener("input", schedule);
  form.addEventListener("change", schedule);
  form.addEventListener("submit", function (ev) {
    ev.preventDefault();
    if (timer) {
      clearTimeout(timer);
      timer = 0;
    }
    render();
  });

  form.querySelectorAll(".chip").forEach(function (btn) {
    btn.addEventListener("click", function () {
      document.getElementById("kwh").value = btn.getAttribute("data-kwh");
      form.querySelectorAll(".chip").forEach(function (c) {
        c.classList.toggle("is-on", c === btn);
      });
      schedule();
    });
  });

  render();
})();
