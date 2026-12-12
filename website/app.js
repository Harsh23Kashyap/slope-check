"use strict";
const $ = (id) => document.getElementById(id);
let evidence,
  current,
  selected = [0, 1],
  stage = 0,
  timer;
const stages = [
  [
    "1. Cut an incoming column",
    "For an intervention on node j, the loss uses W with column j set to zero. Changing a coefficient in that column cannot change that regime’s loss.",
  ],
  [
    "2. Check the returned slope",
    "The pinned code returns a gradient contribution from that same column. The numerical derivative of the loss does not include it. This is the contribution being tested.",
  ],
  [
    "3. Apply the same mask",
    "The candidate masks each gradient contribution as the loss does. The objective, observations and variance estimate stay unchanged. This repairs the tested derivative, without establishing better graph recovery.",
  ],
];
const fmt = (value) => Number(value).toPrecision(8);
for (let n = 0; n < 20; n++)
  $("seed").add(new Option(String(n + 1), String(n)));
function stop() {
  clearInterval(timer);
  timer = undefined;
  $("play").textContent = "Play explanation";
}
function showStage() {
  $("stage-title").textContent = stages[stage][0];
  $("stage-text").textContent = stages[stage][1];
  document
    .querySelectorAll("#stage-nodes circle")
    .forEach((node, i) => node.classList.toggle("active", i === stage));
  $("previous").disabled = stage === 0;
  $("next").disabled = stage === 2;
}
$("previous").onclick = () => {
  stop();
  stage = Math.max(0, stage - 1);
  showStage();
};
$("next").onclick = () => {
  stop();
  stage = Math.min(2, stage + 1);
  showStage();
};
$("play").onclick = () => {
  if (timer) {
    stop();
    return;
  }
  stage = 0;
  showStage();
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
    stage = 1;
    showStage();
    return;
  }
  $("play").textContent = "Pause explanation";
  timer = setInterval(() => {
    stage++;
    showStage();
    if (stage === 2) stop();
  }, 2200);
};
document.addEventListener("visibilitychange", () => {
  if (document.hidden) stop();
});
const observer = new IntersectionObserver((entries) => {
  if (!entries[0].isIntersecting) stop();
});
observer.observe(document.querySelector(".explain"));
function node(tag, attrs, text) {
  const el = document.createElementNS("http://www.w3.org/2000/svg", tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  if (text !== undefined) el.textContent = text;
  return el;
}
function render() {
  if (!evidence) return;
  const p = Number($("dimension").value),
    seed = Number($("seed").value),
    point = $("point").value,
    obs = $("control").value === "true";
  current = evidence.rows.find(
    (r) =>
      r.p === p && r.seed === seed && r.point === point && r.obs_only === obs,
  );
  if (selected.some((i) => i >= p)) selected = [0, 1];
  const step = $("step").value;
  const errors = current.coordinates.map((c) =>
    Math.abs(c.native - c.finite_difference[step]),
  );
  const max = Math.max(...errors, 1e-5);
  $("matrix").replaceChildren();
  $("matrix").style.gridTemplateColumns = `repeat(${p},1fr)`;
  for (let i = 0; i < p; i++)
    for (let j = 0; j < p; j++) {
      const cell = document.createElement(i === j ? "span" : "button");
      if (i === j) {
        cell.className = "diag";
        cell.textContent = "—";
      } else {
        const c = current.coordinates.find((c) => c.i === i && c.j === j);
        const error = Math.abs(c.native - c.finite_difference[step]);
        cell.type = "button";
        cell.textContent = `${i + 1}→${j + 1}`;
        cell.setAttribute("aria-label", `Inspect edge ${i + 1} to ${j + 1}`);
        cell.setAttribute(
          "aria-pressed",
          String(selected[0] === i && selected[1] === j),
        );
        cell.style.background = `rgba(140,41,62,${0.04 + (0.32 * error) / max})`;
        cell.onclick = () => {
          selected = [i, j];
          render();
          $("matrix")
            .querySelector(`[aria-label="Inspect edge ${i + 1} to ${j + 1}"]`)
            .focus();
        };
      }
      $("matrix").append(cell);
    }
  const c = current.coordinates.find(
    (c) => c.i === selected[0] && c.j === selected[1],
  );
  const fd = c.finite_difference[step];
  $("selected").textContent = `Selected: ${c.i + 1} → ${c.j + 1}`;
  $("verdict").textContent =
    Math.abs(c.native - fd) > 1e-5
      ? "Released slope differs > 0.00001"
      : "Released slope within tolerance";
  const values = [c.native, c.candidate, fd],
    labels = ["Released", "Masked candidate", "Numerical reference"],
    colors = ["#8c293e", "#20584a", "#453f38"];
  const extent = Math.max(...values.map(Math.abs), 0.05) * 1.25;
  const x = (v) => 160 + ((v + extent) / (2 * extent)) * 470;
  $("plot").replaceChildren();
  for (const tick of [-extent, 0, extent]) {
    $("plot").append(
      node("line", {
        x1: x(tick),
        x2: x(tick),
        y1: 20,
        y2: 195,
        stroke: tick === 0 ? "#9c8c78" : "#d1c5b5",
        "stroke-dasharray": tick === 0 ? "0" : "3 5",
      }),
    );
    $("plot").append(
      node(
        "text",
        { x: x(tick), y: 222, "text-anchor": "middle", class: "tick" },
        tick.toPrecision(3),
      ),
    );
  }
  values.forEach((v, i) => {
    const y = 45 + i * 65;
    $("plot").append(
      node("text", { x: 0, y: y + 5, "font-size": 14 }, labels[i]),
    );
    $("plot").append(
      node("line", {
        x1: x(0),
        x2: x(v),
        y1: y,
        y2: y,
        stroke: colors[i],
        "stroke-width": 3,
      }),
    );
    $("plot").append(
      node("circle", { cx: x(v), cy: y, r: 7, fill: colors[i] }),
    );
  });
  $("chartDesc").textContent = labels
    .map((l, i) => `${l}: ${fmt(values[i])}`)
    .join(". ");
  $("numbers").replaceChildren();
  values.forEach((v, i) => {
    const d = document.createElement("div"),
      dt = document.createElement("dt"),
      dd = document.createElement("dd");
    dt.textContent = labels[i];
    dd.textContent = fmt(v);
    d.append(dt, dd);
    $("numbers").append(d);
  });
  $("rows").replaceChildren();
  for (const row of current.coordinates) {
    const tr = document.createElement("tr");
    for (const value of [
      `${row.i + 1} → ${row.j + 1}`,
      fmt(row.native),
      fmt(row.candidate),
      fmt(row.finite_difference[step]),
      fmt(Math.abs(row.native - row.finite_difference[step])),
    ]) {
      const td = document.createElement("td");
      td.textContent = value;
      tr.append(td);
    }
    $("rows").append(tr);
  }
}
$("controls").onchange = render;
function download(name, text, type) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
$("download").onclick = () =>
  download(
    `slope-check-p${current.p}-draw${current.seed + 1}.json`,
    JSON.stringify(
      {
        source_revision: evidence.source_revision,
        selection: current,
        coordinate: selected,
        finite_difference_step: $("step").value,
        review_note: $("note").value,
      },
      null,
      2,
    ),
    "application/json",
  );
$("csv").onclick = () => {
  const step = $("step").value;
  const rows = [
    [
      "source",
      "destination",
      "released_slope",
      "masked_slope",
      "numerical_slope",
      "step",
    ],
    ...current.coordinates.map((c) => [
      c.i + 1,
      c.j + 1,
      c.native,
      c.candidate,
      c.finite_difference[step],
      step,
    ]),
  ];
  download(
    "slope-check-coordinates.csv",
    rows.map((r) => r.join(",")).join("\n") + "\n",
    "text/csv",
  );
};
try {
  $("note").value = localStorage.getItem("slope-check-note") || "";
} catch {
  $("note-status").textContent =
    "Device storage is unavailable. Downloads still include your note.";
}
$("note").oninput = () => {
  try {
    localStorage.setItem("slope-check-note", $("note").value);
    $("note-status").textContent = "Saved on this device.";
  } catch {
    $("note-status").textContent =
      "Could not save locally. Download to keep this note.";
  }
};
async function load() {
  $("retry").hidden = true;
  $("load").hidden = false;
  $("load").textContent = "Loading and verifying saved evidence…";
  $("desk").hidden = true;
  try {
    const [response, pinResponse] = await Promise.all([
      fetch("audit.json"),
      fetch("data-pin.json"),
    ]);
    if (!response.ok || !pinResponse.ok)
      throw Error("Evidence file could not be loaded.");
    const bytes = await response.arrayBuffer(),
      pin = await pinResponse.json();
    const hash = Array.from(
      new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)),
    )
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
    if (hash !== pin.sha256) throw Error("Evidence checksum did not match.");
    evidence = JSON.parse(new TextDecoder().decode(bytes));
    if (evidence.rows.length !== 360)
      throw Error("The saved audit is incomplete.");
    render();
    $("load").hidden = true;
    $("desk").hidden = false;
  } catch (error) {
    $("load").textContent =
      `${error.message} The explorer is unavailable until verified evidence loads.`;
    $("retry").hidden = false;
  }
}
$("retry").onclick = load;
showStage();
load();
