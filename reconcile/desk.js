const $ = (id) => document.getElementById(id),
  money = (n) => "€" + (n / 100).toFixed(2);
function parse(s, invoice) {
  const fields = (
      invoice ? "id,date,vendor,amount" : "date,vendor,amount"
    ).split(","),
    lines = s.trim().split(/\r?\n/),
    sep = lines.shift().trim().toLowerCase();
  const delim = sep.includes(";") ? ";" : ",";
  if (sep !== fields.join(delim) || !lines.length || lines.length > 500)
    throw Error("Check headers and use 1–500 rows per file.");
  const ids = new Set();
  return lines.map((line, i) => {
    let a = [],
      v = "",
      quote = false;
    for (let j = 0; j < line.length; j++) {
      let c = line[j];
      if (c === '"') {
        if (quote && line[j + 1] === '"') {
          v += c;
          j++;
        } else quote = !quote;
      } else if (!quote && c === delim) {
        a.push(v.trim());
        v = "";
      } else v += c;
    }
    a.push(v.trim());
    const o = Object.fromEntries(fields.map((k, j) => [k, a[j]]));
    if (
      quote ||
      a.length !== fields.length ||
      a.some((t) => !t || t.length > 120) ||
      !/^\d{4}-\d\d-\d\d$/.test(o.date) ||
      !isFinite(Date.parse(o.date)) ||
      new Date(o.date).toISOString().slice(0, 10) !== o.date ||
      !/^\d{1,10}([.,]\d{1,2})?$/.test(o.amount) ||
      ids.has(o.id)
    )
      throw Error("Invalid row or duplicate invoice ID on line " + (i + 2));
    if (invoice) ids.add(o.id);
    o.amount = Math.round(Number(o.amount.replace(",", ".")) * 100);
    if (o.amount <= 0) throw Error("Only positive payments are supported.");
    return o;
  });
}
let pay, bills, filter;
function start(p, b, title) {
  pay = p;
  bills = b;
  filter = "All";
  $("source").textContent = title;
  const uses = new Map();
  for (const r of p) {
    r.opts = b
      .filter((t) => t.amount === r.amount)
      .map((t) => {
        let days = (Date.parse(r.date) - Date.parse(t.date)) / 86400000;
        let same = r.vendor.toLowerCase() === t.vendor.toLowerCase(),
          recent = days >= 0 && days <= 31;
        let score = 50 + 35 * same + 15 * recent;
        if (score === 100) uses.set(t.id, (uses.get(t.id) || 0) + 1);
        return {
          t,
          score,
          why: ["Amount", same ? "vendor" : "", recent ? "date" : ""]
            .filter(Boolean)
            .join(" + "),
        };
      })
      .sort((x, y) => y.score - x.score);
  }
  for (let r of p) {
    let best = r.opts[0];
    r.choice = !best
      ? "missing"
      : best.score === 100 &&
          r.opts[1]?.score !== 100 &&
          uses.get(best.t.id) === 1
        ? best.t.id
        : "review";
  }
  draw();
}
const state = (r) =>
  r.choice === "review"
    ? "Review"
    : r.choice === "missing"
      ? "Missing"
      : "Matched";
function draw() {
  $("stats").replaceChildren();
  $("rows").replaceChildren();
  for (let key of ["All", "Matched", "Review", "Missing"]) {
    let btn = document.createElement("button"),
      num = document.createElement("strong");
    num.textContent = pay.filter(
      (r) => key === "All" || state(r) === key,
    ).length;
    btn.append(num, key);
    btn.className = filter === key ? "active" : "";
    btn.onclick = () => {
      filter = key;
      draw();
    };
    $("stats").append(btn);
  }
  for (let r of pay) {
    if (filter !== "All" && state(r) !== filter) continue;
    let tr = $("rows").insertRow(),
      cell = tr.insertCell(),
      sub = document.createElement("small");
    sub.textContent = r.date;
    cell.append(r.vendor, sub);
    tr.insertCell().textContent = money(r.amount);
    let s = document.createElement("select");
    s.setAttribute("aria-label", r.vendor + " " + r.date);
    s.add(new Option("Review", "review"));
    s.add(new Option("Missing", "missing"));
    for (let { t, score } of r.opts) {
      let opt = new Option(
        t.id + " · " + t.vendor + " · " + t.date + " (" + score + ")",
        t.id,
      );
      opt.disabled = pay.some((x) => x !== r && x.choice === t.id);
      s.add(opt);
    }
    s.value = r.choice;
    s.onchange = () => {
      r.choice = s.value;
      draw();
    };
    tr.insertCell().append(s);
    let m = r.opts.find((x) => x.t.id === r.choice);
    tr.insertCell().textContent = m
      ? m.score + "/100 · " + m.why
      : r.choice === "missing"
        ? "Request document"
        : r.opts.length + " candidate(s)";
  }
  $("count").textContent =
    pay.length +
    " payments · " +
    bills.length +
    " invoices · " +
    (bills.length - pay.filter((r) => state(r) === "Matched").length) +
    " unused";
  draft();
}
function draft() {
  let lines = pay
    .filter((r) => state(r) === "Missing")
    .map((r) => r.date + " — " + r.vendor + " — " + money(r.amount))
    .join("\n");
  $("letter").value = !lines
    ? ""
    : $("lang").selectedIndex
      ? "Hello,\n\nCould you please provide the invoices for these payments via your usual secure channel?\n\n" +
        lines +
        "\n\nThank you."
      : "Bom dia,\n\nPoderia enviar-nos as faturas relativas aos seguintes pagamentos através do canal seguro habitual?\n\n" +
        lines +
        "\n\nAgradecemos a colaboração.";
  $("copy").textContent = "Copy draft";
  $("copy").disabled = !lines;
}
$("lang").onchange = draft;
$("copy").onclick = async () => {
  try {
    await navigator.clipboard.writeText($("letter").value);
    $("copy").textContent = "Copied";
  } catch {
    $("letter").select();
    $("copy").textContent = "Press Ctrl+C";
  }
};
$("save").onclick = () => {
  const csv = [
    ["date", "vendor", "amount", "status", "invoice_id", "score"],
    ...pay.map((r) => [
      r.date,
      r.vendor,
      (r.amount / 100).toFixed(2),
      state(r),
      state(r) === "Matched" ? r.choice : "",
      r.opts.find((x) => x.t.id === r.choice)?.score ?? "",
    ]),
  ]
    .map((row) =>
      row
        .map(
          (x) =>
            '"' +
            (/^[=+@-]/.test(x) ? "'" : "") +
            String(x).replaceAll('"', '""') +
            '"',
        )
        .join(","),
    )
    .join("\r\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob(["\ufeff", csv], { type: "text/csv" }));
  a.download = "reconciliation.csv";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
};
$("run").onclick = async () => {
  try {
    let [p, b] = await Promise.all(
      ["bank", "inv"].map(async (k, i) => {
        let f = $(k).files[0];
        if (!f || f.size > 500000)
          throw Error("Choose both files, up to 500 KB each.");
        return parse(await f.text(), i);
      }),
    );
    if (b.some((t) => ["missing", "review"].includes(t.id)))
      throw Error("Reserved ID: missing or review");
    start(p, b, "Imported files");
    $("err").textContent = "";
  } catch (e) {
    $("err").textContent = e.message + " Current results unchanged.";
  }
};
$("reset").onclick = () => {
  $("bank").value = $("inv").value = $("err").textContent = "";
  start(
    parse(
      "date,vendor,amount\n2026-11-11,Estrela,920\n2026-11-13,Porto Print,65.90\n2026-11-14,Luz Studio,300\n2026-11-18,Terra,125.60",
    ),
    parse(
      "id,date,vendor,amount\nFT-81,2026-11-02,Estrela,920\nFT-82,2026-11-06,Porto Print,65.90\nFT-83,2026-11-07,Porto Print,65.90\nFT-84,2026-11-11,Terra,125.60",
      true,
    ),
    "Sample · November 2026",
  );
};
$("reset").onclick();
