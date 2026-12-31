"use strict";
const $ = (id) => document.getElementById(id);
let evidence,
  current,
  selected = [0, 1],
  stage = 0,
  timer;
const motion = matchMedia("(prefers-reduced-motion: reduce)");
let loadEpoch = 0;
function ready() {
  return Boolean(evidence && current && !$("desk").hidden);
}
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
  $("play").textContent = motion.matches
    ? stage === 2
      ? "Restart explanation"
      : "Next explanation step"
    : "Play explanation";
}
function showStage() {
  drawStages();
  $("stage-title").textContent = stages[stage][0];
  $("stage-text").textContent = stages[stage][1];
  document
    .querySelectorAll("#stage-nodes circle")
    .forEach((node, i) => node.classList.toggle("active", i === stage));
  $("previous").disabled = stage === 0;
  $("next").disabled = stage === 2;
}
$("previous").onclick = () => {
  if (!ready()) return;
  stage = Math.max(0, stage - 1);
  showStage();
  stop();
};
$("next").onclick = () => {
  if (!ready()) return;
  stage = Math.min(2, stage + 1);
  showStage();
  stop();
};
$("play").onclick = () => {
  if (!ready()) return;
  if (timer) {
    stop();
    return;
  }
  if (motion.matches) {
    stage = (stage + 1) % 3;
    showStage();
    stop();
    return;
  }
  stage = 0;
  showStage();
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
function drawStages() {
  const svg = $("stages");
  const width = svg.getBoundingClientRect().width;
  if (!width) return;
  const vertical = width < 480;
  svg.setAttribute("viewBox", `0 0 ${width} ${vertical ? 245 : 145}`);
  const group = $("stage-nodes");
  group.replaceChildren();
  const centers = [0, 1, 2].map((i) =>
    vertical ? [35, 40 + i * 80] : [(width * (i + 0.5)) / 3, 48],
  );
  const [start, end] = [centers[0], centers[2]];
  group.append(
    node("path", {
      d: `M${start.join(" ")}L${end.join(" ")}`,
      stroke: "#a18e7f",
      "stroke-width": 2,
      fill: "none",
    }),
  );
  centers.forEach(([x, y], i) => {
    group.append(
      node("circle", {
        cx: x,
        cy: y,
        r: 28,
        class: i === stage ? "active" : "",
      }),
    );
    group.append(
      node(
        "text",
        {
          x,
          y: y + 6,
          "text-anchor": "middle",
          "font-size": 20,
          fill: "#f8f3e9",
        },
        String(i + 1),
      ),
    );
    group.append(
      node(
        "text",
        {
          x: vertical ? 80 : x,
          y: vertical ? y + 5 : 110,
          "text-anchor": vertical ? "start" : "middle",
          "font-size": 14,
          fill: "#453f38",
        },
        ["Loss mask", "Returned slope", "Matched mask"][i],
      ),
    );
  });
}
new ResizeObserver(() => {
  if (ready()) {
    render();
    drawStages();
  }
}).observe(document.querySelector(".measurement"));
motion.addEventListener("change", stop);
$("note").addEventListener("focus", stop);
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
  const focusedCell = $("matrix").contains(document.activeElement)
    ? document.activeElement.getAttribute("aria-label")
    : null;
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
        cell.setAttribute(
          "aria-label",
          `${i + 1}→${j + 1}. Inspect edge ${i + 1} to ${j + 1}`,
        );
        cell.setAttribute(
          "aria-pressed",
          String(selected[0] === i && selected[1] === j),
        );
        cell.style.background = `rgba(140,41,62,${0.04 + (0.32 * error) / max})`;
        cell.onclick = () => {
          if (!ready()) return;
          stop();
          selected = [i, j];
          render();
          $("matrix")
            .querySelector(
              `[aria-label="${i + 1}→${j + 1}. Inspect edge ${i + 1} to ${j + 1}"]`,
            )
            .focus();
        };
      }
      $("matrix").append(cell);
    }
  if (focusedCell) {
    const retained = [...$("matrix").querySelectorAll("button")].find(
      (b) => b.getAttribute("aria-label") === focusedCell,
    );
    retained?.focus({ preventScroll: true });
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
  const width = $("chart").getBoundingClientRect().width;
  $("chart").setAttribute("viewBox", `0 0 ${width} 330`);
  const x = (v) => 55 + ((v + extent) / (2 * extent)) * (width - 110);
  $("plot").replaceChildren();
  for (const tick of [-extent, 0, extent]) {
    $("plot").append(
      node("line", {
        x1: x(tick),
        x2: x(tick),
        y1: 55,
        y2: 285,
        stroke: tick === 0 ? "#9c8c78" : "#d1c5b5",
        "stroke-dasharray": tick === 0 ? "0" : "3 5",
      }),
    );
    $("plot").append(
      node(
        "text",
        { x: x(tick), y: 318, "text-anchor": "middle", class: "tick" },
        tick.toPrecision(3),
      ),
    );
  }
  values.forEach((v, i) => {
    const y = 90 + i * 85;
    $("plot").append(
      node("text", { x: 0, y: y - 20, "font-size": 14 }, labels[i]),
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
$("controls").onchange = () => {
  if (!ready()) return;
  stop();
  render();
};
$("controls").onsubmit = (event) => event.preventDefault();
function download(name, text, type) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
$("download").onclick = () => {
  if (!ready()) return;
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
};
$("csv").onclick = () => {
  if (!ready()) return;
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
    "Device storage is unavailable. JSON downloads include your note.";
}
$("note").oninput = () => {
  try {
    localStorage.setItem("slope-check-note", $("note").value);
    $("note-status").textContent = "Saved on this device.";
  } catch {
    $("note-status").textContent =
      "Could not save locally. Keep this tab open, or download JSON to keep your note.";
  }
};
async function load(retrying = false) {
  const retry = $("retry");
  if (retry.getAttribute("aria-disabled") === "true") return;
  if (retrying) retry.setAttribute("aria-disabled", "true");
  const epoch = ++loadEpoch;
  stop();
  evidence = undefined;
  current = undefined;
  $("download").disabled = $("csv").disabled = true;
  if (!retrying) retry.hidden = true;
  $("load").hidden = false;
  $("load").textContent = "Loading and verifying saved evidence…";
  $("desk").hidden = true;
  try {
    const [response, pinResponse] = await Promise.all([
      fetch("audit.json", { cache: "no-store" }),
      fetch("data-pin.json", { cache: "no-store" }),
    ]);
    if (!response.ok || !pinResponse.ok)
      throw Error("Evidence file could not be loaded.");
    const bytes = await response.arrayBuffer(),
      pin = await pinResponse.json();
    if (
      pin.sha256 !==
      "d1c42085d9c5af41a80d6707230e0b8391cc3f55b04317140f7af73998bea1f7"
    )
      throw Error("Unexpected saved evidence pin.");
    const hash = Array.from(
      new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)),
    )
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
    if (hash !== pin.sha256) throw Error("Evidence checksum did not match.");
    if (epoch !== loadEpoch) return;
    evidence = JSON.parse(new TextDecoder().decode(bytes));
    if (evidence.rows.length !== 360)
      throw Error("The saved audit is incomplete.");
    $("desk").hidden = false;
    render();
    showStage();
    $("load").hidden = true;
    $("download").disabled = $("csv").disabled = false;
    if (document.activeElement === retry) $("dimension").focus({ preventScroll: true });
    retry.hidden = true;
  } catch (error) {
    if (epoch !== loadEpoch) return;
    evidence = undefined;
    current = undefined;
    $("desk").hidden = true;
    $("download").disabled = $("csv").disabled = true;
    $("load").textContent =
      `${error.message} The explorer is unavailable until verified evidence loads.`;
    $("retry").hidden = false;
  } finally {
    retry.removeAttribute("aria-disabled");
  }
}
$("retry").onclick = () => load(true);
showStage();
load();
