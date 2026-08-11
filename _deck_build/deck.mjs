import fs from "node:fs/promises";
import path from "node:path";
import { Presentation, PresentationFile } from "@oai/artifact-tool";

const OUT_DIR = "C:/Users/Stirling/.codex/visualizations/2026/08/01/019fbbe0-56d8-7811-9dbc-d315a055a76c/wds-deck-build/output";
const FINAL_PPTX = `${OUT_DIR}/forgetfuldrinker-wds-executive-deck.pptx`;

const W = 1280;
const H = 720;
const M = 52;
const INK = "#111111";
const MUTED = "#5F6368";
const PANEL = "#F1F1F1";
const PANEL_2 = "#FAFAFA";
const RULE = "#B9BCC2";
const AMBER = "#B5652A";
const AMBER_LIGHT = "#F2E2D4";
const WHITE = "#FFFFFF";

function addShape(slide, name, geometry, position, fill = "none", line = { style: "solid", fill: "none", width: 0 }, radius) {
  return slide.shapes.add({ geometry, name, position, fill, line, ...(radius ? { borderRadius: radius } : {}) });
}

function addText(slide, name, text, position, opts = {}) {
  const box = addShape(slide, name, "textbox", position, opts.fill ?? "none", opts.line ?? { style: "solid", fill: "none", width: 0 }, opts.radius);
  box.text = text;
  box.text.style = {
    fontSize: opts.fontSize ?? 22,
    bold: opts.bold ?? false,
    color: opts.color ?? INK,
    alignment: opts.alignment ?? "left",
    verticalAlignment: opts.verticalAlignment ?? "top",
    autoFit: opts.autoFit ?? "shrinkText",
    ...(opts.typeface ? { typeface: opts.typeface } : {}),
  };
  return box;
}

function addRule(slide, name, x, y, width, color = RULE, weight = 1) {
  return addShape(slide, name, "line", { left: x, top: y, width, height: 0 }, "none", { style: "solid", fill: color, width: weight });
}

function addTitle(slide, title, kicker, page) {
  if (kicker) addText(slide, `kicker-${page}`, kicker.toUpperCase(), { left: M, top: 31, width: 320, height: 28 }, { fontSize: 16, bold: true, color: AMBER });
  addText(slide, `title-${page}`, title, { left: M, top: 62, width: 1176, height: 76 }, { fontSize: 48, bold: true, autoFit: "shrinkText" });
}

function addFooter(slide, page) {
  addRule(slide, `footer-rule-${page}`, M, 666, 1176, "#D9D9D9", 1);
  addText(slide, `footer-label-${page}`, "forgetfuldrinker · WDS design case study", { left: M, top: 674, width: 540, height: 20 }, { fontSize: 13, color: MUTED });
  addText(slide, `footer-page-${page}`, String(page).padStart(2, "0"), { left: 1180, top: 674, width: 48, height: 20 }, { fontSize: 13, color: MUTED, alignment: "right" });
}

function notes(slide, body, sources) {
  slide.speakerNotes.textFrame.setText(`${body}\n\n[Sources]\n${sources.map((s) => `- ${s}`).join("\n")}\n[/Sources]`);
  slide.speakerNotes.setVisible(true);
}

function addPhoneFrame(slide, name, x, y, w, h, ascii, fontSize = 15.5) {
  addShape(slide, `${name}-panel`, "roundRect", { left: x, top: y, width: w, height: h }, PANEL_2, { style: "solid", fill: "#D8D8D8", width: 1 }, 18);
  addText(slide, `${name}-ascii`, ascii, { left: x + 18, top: y + 16, width: w - 36, height: h - 32 }, { fontSize, typeface: "Consolas", color: INK, autoFit: "shrinkText" });
}

function addDecision(slide, name, x, y, num, title, body, width = 480) {
  addText(slide, `${name}-num`, String(num).padStart(2, "0"), { left: x, top: y, width: 42, height: 30 }, { fontSize: 18, bold: true, color: AMBER });
  addText(slide, `${name}-title`, title, { left: x + 48, top: y - 2, width: width - 48, height: 34 }, { fontSize: 27, bold: true });
  addText(slide, `${name}-body`, body, { left: x + 48, top: y + 34, width: width - 48, height: 70 }, { fontSize: 19, color: MUTED });
}

function slide1(p) {
  const s = p.slides.add();
  s.background.fill = WHITE;
  addText(s, "cover-kicker", "WHITEPORT DESIGN STUDIO · EXECUTIVE CASE STUDY", { left: 42, top: 42, width: 700, height: 32 }, { fontSize: 18, bold: true, color: AMBER });
  addText(s, "cover-title", "Designing a memory\nthat survives the pour", { left: 42, top: 180, width: 1000, height: 255 }, { fontSize: 82, bold: true, autoFit: "shrinkText" });
  addText(s, "cover-subtitle", "How four WDS phases turned forgetfuldrinker into a coherent, development-ready experience", { left: 42, top: 515, width: 710, height: 92 }, { fontSize: 30, color: MUTED });
  addText(s, "cover-date", "Product design overview · August 2026", { left: 42, top: 648, width: 500, height: 28 }, { fontSize: 16, color: MUTED });
  addShape(s, "cover-accent", "rect", { left: 1115, top: 0, width: 165, height: 720 }, AMBER, { style: "solid", fill: AMBER, width: 0 });
  addText(s, "cover-mark", "WDS\n01—04", { left: 1140, top: 563, width: 110, height: 82 }, { fontSize: 28, bold: true, color: WHITE, alignment: "right" });
  notes(s, "Open with the product tension: tasting experiences accumulate faster than memory. The case study is about how WDS protected a disciplined product thesis all the way into buildable interaction contracts.", [
    "/home/stirling/coding/015/design-artifacts/A-Product-Brief/01-product-brief.md",
    "/home/stirling/coding/015/.agents/skills/wds-1-project-brief/workflow.md",
    "/home/stirling/coding/015/.agents/skills/wds-4-ux-design/workflow.md",
  ]);
}

function slide2(p) {
  const s = p.slides.add();
  addTitle(s, "Four phases progressively removed ambiguity", "The WDS method", 2);
  addText(s, "phase-sub", "Each phase creates a decision boundary for the next—strategy before psychology, psychology before journeys, journeys before screens.", { left: M, top: 136, width: 1080, height: 56 }, { fontSize: 23, color: MUTED });

  const xs = [58, 357, 656, 955];
  for (let i = 0; i < 3; i++) addShape(s, `phase-connector-${i}`, "line", { left: xs[i] + 240, top: 318, width: 60, height: 0 }, "none", { style: "solid", fill: AMBER, width: 3 });
  const phases = [
    ["01", "Product brief", "Define the job, scope, success and platform constraints.", "2 core briefs"],
    ["02", "Trigger map", "Connect goals to wants, fears and feature impact.", "3 personas · 10 features"],
    ["03", "UX scenarios", "Turn psychology into sunshine paths with full page coverage.", "5 scenarios · 7 views"],
    ["04", "UX design", "Specify structure, states, interactions and reusable patterns.", "7 specs · 7 wireframes"],
  ];
  phases.forEach((ph, i) => {
    addShape(s, `phase-panel-${i}`, "rect", { left: xs[i], top: 218, width: 266, height: 340 }, i === 3 ? AMBER_LIGHT : PANEL, { style: "solid", fill: i === 3 ? AMBER : "#D4D4D4", width: i === 3 ? 2 : 1 });
    addText(s, `phase-no-${i}`, ph[0], { left: xs[i] + 22, top: 240, width: 58, height: 42 }, { fontSize: 24, bold: true, color: AMBER });
    addText(s, `phase-name-${i}`, ph[1], { left: xs[i] + 22, top: 296, width: 220, height: 72 }, { fontSize: 29, bold: true });
    addText(s, `phase-body-${i}`, ph[2], { left: xs[i] + 22, top: 380, width: 220, height: 108 }, { fontSize: 19, color: MUTED });
    addText(s, `phase-output-${i}`, ph[3].toUpperCase(), { left: xs[i] + 22, top: 510, width: 220, height: 24 }, { fontSize: 15, bold: true, color: i === 3 ? AMBER : INK });
  });
  addFooter(s, 2);
  notes(s, "Explain WDS as a sequence of narrowing decisions, not a documentation factory. The artifact counts are the concrete output of this project and make the handoff auditable.", [
    "/home/stirling/coding/015/.agents/skills/wds-1-project-brief/workflow.md",
    "/home/stirling/coding/015/.agents/skills/wds-2-trigger-mapping/workflow.md",
    "/home/stirling/coding/015/.agents/skills/wds-3-scenarios/workflow.md",
    "/home/stirling/coding/015/.agents/skills/wds-4-ux-design/workflow.md",
    "/home/stirling/coding/015/design-artifacts/C-UX-Scenarios/00-ux-scenarios.md",
  ]);
}

function slide3(p) {
  const s = p.slides.add();
  addTitle(s, "The product strategy is one disciplined loop", "Strategic spine", 3);
  addText(s, "flywheel-sub", "Capture is the engine; recall and palate are the payoff; useful shares create the ripple.", { left: M, top: 136, width: 1030, height: 44 }, { fontSize: 24, color: MUTED });

  const cols = [52, 455, 858];
  for (let i = 0; i < 2; i++) addShape(s, `fly-connector-${i}`, "line", { left: cols[i] + 330, top: 357, width: 74, height: 0 }, "none", { style: "solid", fill: AMBER, width: 3 });
  const items = [
    ["ENGINE", "Log the pour", "Under 60 seconds. One-handed. Tap-and-slide. No account wall.", "Creates the record"],
    ["PAYOFF", "Remember and learn", "Find a past dram in seconds. See a palate derived from real history.", "Makes the record valuable"],
    ["RIPPLE", "Share something useful", "A complete friend artifact or a specific AI prompt—outside the app.", "Lets value travel"],
  ];
  items.forEach((it, i) => {
    addText(s, `fly-label-${i}`, it[0], { left: cols[i], top: 208, width: 160, height: 26 }, { fontSize: 16, bold: true, color: AMBER });
    addShape(s, `fly-panel-${i}`, "roundRect", { left: cols[i], top: 250, width: 350, height: 280 }, PANEL, { style: "solid", fill: "#D5D5D5", width: 1 }, 16);
    addText(s, `fly-title-${i}`, it[1], { left: cols[i] + 28, top: 288, width: 294, height: 70 }, { fontSize: 34, bold: true });
    addText(s, `fly-body-${i}`, it[2], { left: cols[i] + 28, top: 372, width: 294, height: 88 }, { fontSize: 21, color: MUTED });
    addRule(s, `fly-rule-${i}`, cols[i] + 28, 474, 294, "#CBCBCB", 1);
    addText(s, `fly-impact-${i}`, it[3], { left: cols[i] + 28, top: 490, width: 294, height: 30 }, { fontSize: 17, bold: true });
  });
  addText(s, "fly-guardrail", "The refusal list is part of the loop: no paywall, social graph, telemetry, backend or engagement mechanics in v1.", { left: 218, top: 580, width: 844, height: 48 }, { fontSize: 21, bold: true, alignment: "center" });
  addFooter(s, 3);
  notes(s, "This is the core product logic. If the capture moment fails, nothing downstream exists. The strategic consequence is that logging speed has priority over richer input, and the product's refusals protect the loop from bloat.", [
    "/home/stirling/coding/015/design-artifacts/B-Trigger-Map/01-business-goals.md",
    "/home/stirling/coding/015/design-artifacts/B-Trigger-Map/06-key-insights.md",
    "/home/stirling/coding/015/design-artifacts/A-Product-Brief/02-platform-requirements.md",
  ]);
}

function slide4(p) {
  const s = p.slides.add();
  addTitle(s, "Three personas expose different failure modes", "Trigger mapping", 4);
  addText(s, "persona-sub", "WDS combines positive pulls with negative forces—the fears that can kill adoption even when the feature set is right.", { left: M, top: 136, width: 1110, height: 50 }, { fontSize: 23, color: MUTED });
  const xs = [52, 452, 852];
  const personas = [
    ["DREW · PRIMARY", "Developing enthusiast", "Wants", "Capture between sips; learn his palate", "Fears", "Friction and jargon kill the habit"],
    ["COLE · STRESS TEST", "Experienced collector", "Wants", "A searchable record he can trust", "Fears", "Great drams—and the record itself—disappear"],
    ["FRIDA · RECIPIENT", "Friend who never installs", "Wants", "A recommendation she can act on", "Fears", "Vague shares, install pressure and growth bait"],
  ];
  personas.forEach((a, i) => {
    addShape(s, `persona-${i}`, "rect", { left: xs[i], top: 218, width: 354, height: 375 }, PANEL, { style: "solid", fill: "#D8D8D8", width: 1 });
    addText(s, `persona-tag-${i}`, a[0], { left: xs[i] + 24, top: 242, width: 305, height: 24 }, { fontSize: 15, bold: true, color: AMBER });
    addText(s, `persona-name-${i}`, a[1], { left: xs[i] + 24, top: 286, width: 305, height: 68 }, { fontSize: 31, bold: true });
    addRule(s, `persona-r1-${i}`, xs[i] + 24, 372, 305, "#C9C9C9", 1);
    addText(s, `persona-want-l-${i}`, a[2].toUpperCase(), { left: xs[i] + 24, top: 392, width: 90, height: 23 }, { fontSize: 14, bold: true, color: AMBER });
    addText(s, `persona-want-${i}`, a[3], { left: xs[i] + 24, top: 424, width: 305, height: 58 }, { fontSize: 20 });
    addText(s, `persona-fear-l-${i}`, a[4].toUpperCase(), { left: xs[i] + 24, top: 500, width: 90, height: 23 }, { fontSize: 14, bold: true, color: AMBER });
    addText(s, `persona-fear-${i}`, a[5], { left: xs[i] + 24, top: 532, width: 305, height: 52 }, { fontSize: 19, color: MUTED });
  });
  addFooter(s, 4);
  notes(s, "The key move was to design for three kinds of trust: Drew's trust that the interaction will stay out of the way, Cole's trust that the archive will remain true, and Frida's trust that a share is useful without becoming acquisition bait.", [
    "/home/stirling/coding/015/design-artifacts/B-Trigger-Map/00-trigger-map.md",
    "/home/stirling/coding/015/design-artifacts/B-Trigger-Map/02-drew-the-developing-enthusiast.md",
    "/home/stirling/coding/015/design-artifacts/B-Trigger-Map/03-cole-the-collector.md",
    "/home/stirling/coding/015/design-artifacts/B-Trigger-Map/04-frida-the-friend.md",
  ]);
}

function slide5(p) {
  const s = p.slides.add();
  addTitle(s, "Psychology concentrated design effort", "Feature impact", 5);
  addText(s, "impact-sub", "Scores measure impact on confirmed driving forces—not build order. The 8-point cluster is one connected product loop.", { left: M, top: 136, width: 1100, height: 48 }, { fontSize: 22, color: MUTED });
  s.charts.add("bar", {
    position: { left: 35, top: 195, width: 715, height: 430 },
    categories: ["Share to friends", "Explicit verdict", "Flavor capture", "Personal catalog", "Your palate", "Share to AI", "No account wall"],
    series: [{ name: "Impact score", values: [11, 9, 8, 8, 8, 8, 6], fill: AMBER }],
    barOptions: { direction: "bar", grouping: "clustered", gapWidth: 48 },
    hasLegend: false,
    xAxis: { visible: false, min: 0, max: 12, majorGridlines: null },
    yAxis: { visible: true, textStyle: { fill: INK, fontSize: 16 }, line: { style: "solid", fill: RULE, width: 1 } },
    dataLabels: { showValue: true, position: "outEnd", textStyle: { fill: INK, fontSize: 16, bold: true } },
    chartFill: WHITE,
    chartLine: { style: "solid", fill: WHITE, width: 0 },
    plotAreaFill: { type: "none" },
    plotAreaLine: { style: "solid", fill: WHITE, width: 0 },
  });
  addShape(s, "impact-rail", "rect", { left: 795, top: 218, width: 420, height: 350 }, PANEL, { style: "solid", fill: "#D8D8D8", width: 1 });
  addText(s, "impact-rail-title", "What the ranking changed", { left: 825, top: 250, width: 360, height: 42 }, { fontSize: 29, bold: true });
  addText(s, "impact-1", "01  Share became a designed surface—not an export button.", { left: 825, top: 320, width: 350, height: 68 }, { fontSize: 21 });
  addText(s, "impact-2", "02  Verdict became mandatory and effortless because it powers recall and credibility.", { left: 825, top: 402, width: 350, height: 82 }, { fontSize: 21 });
  addText(s, "impact-3", "03  Capture → catalog → palate → share was treated as one loop.", { left: 825, top: 505, width: 350, height: 60 }, { fontSize: 21 });
  addFooter(s, 5);
  notes(s, "The surprising top score is friend sharing because it is the only feature that serves all three personas. The explicit verdict is the small, load-bearing decision: it ends the log, organizes recall, and gives a share its credibility.", [
    "/home/stirling/coding/015/design-artifacts/B-Trigger-Map/05-feature-impact-analysis.md",
  ]);
}

function slide6(p) {
  const s = p.slides.add();
  addTitle(s, "Five scenarios cover every v1 experience", "Scenario design", 6);
  addText(s, "scenario-sub", "Phase 3 designs experiences, not isolated screens: each path begins with a person, a trigger and a success condition.", { left: M, top: 136, width: 1100, height: 48 }, { fontSize: 22, color: MUTED });
  const table = s.tables.add({
    rows: 6,
    columns: 4,
    left: 52,
    top: 210,
    width: 1176,
    height: 365,
    columnWidths: [355, 230, 405, 186],
    values: [
      ["SCENARIO", "PERSON", "MOMENT THAT MUST WORK", "PRIORITY"],
      ["Drew logs the pour", "Drew", "Capture a complete entry mid-conversation", "P1"],
      ["Cole proves the record", "Cole", "Retrieve, confirm and correct a months-old dram", "P1"],
      ["Drew meets his palate", "Drew", "Recognize a pattern derived from real history", "P2"],
      ["Drew shares; Frida acts", "Drew → Frida", "Send something complete and actionable", "P2"],
      ["Cole protects the record", "Cole", "Back up and restore without surrendering control", "P3"],
    ],
  });
  table.borders.assign({ style: "solid", fill: "#D6D6D6", width: 1 });
  table.cells.block({ row: 0, column: 0, rowCount: 1, columnCount: 4 }).assign({ fill: INK, textStyle: { color: WHITE, fontSize: 15, bold: true }, margins: { left: 14, right: 10, top: 10, bottom: 8 } });
  table.cells.block({ row: 1, column: 0, rowCount: 5, columnCount: 4 }).assign({ textStyle: { color: INK, fontSize: 18 }, margins: { left: 14, right: 10, top: 9, bottom: 8 } });
  table.cells.block({ row: 1, column: 3, rowCount: 5, columnCount: 1 }).assign({ fill: AMBER_LIGHT, textStyle: { color: AMBER, fontSize: 18, bold: true }, margins: { left: 14, right: 10, top: 9, bottom: 8 } });
  addText(s, "scenario-proof", "Coverage proof: 5 scenarios · 7 views · 7/7 assigned · no repetition", { left: 52, top: 600, width: 760, height: 34 }, { fontSize: 20, bold: true, color: AMBER });
  addFooter(s, 6);
  notes(s, "Scenario coverage prevented screen-first design. The three-view Cole journey is deliberately the most demanding: it tests retrieval at depth, confidence in the result, and the ability to keep the record true.", [
    "/home/stirling/coding/015/design-artifacts/C-UX-Scenarios/00-ux-scenarios.md",
    "/home/stirling/coding/015/design-artifacts/C-UX-Scenarios/01-drew-logs-the-pour/01-drew-logs-the-pour.md",
    "/home/stirling/coding/015/design-artifacts/C-UX-Scenarios/02-cole-proves-the-record/02-cole-proves-the-record.md",
    "/home/stirling/coding/015/design-artifacts/C-UX-Scenarios/03-drew-meets-his-palate/03-drew-meets-his-palate.md",
    "/home/stirling/coding/015/design-artifacts/C-UX-Scenarios/04-drew-shares-frida-acts/04-drew-shares-frida-acts.md",
    "/home/stirling/coding/015/design-artifacts/C-UX-Scenarios/05-cole-protects-the-record/05-cole-protects-the-record.md",
  ]);
}

function slide7(p) {
  const s = p.slides.add();
  addTitle(s, "The verdict became the save gesture", "Standout decision · capture", 7);
  addText(s, "log-sub", "The harshest context—one-handed, low light, mid-conversation—forced a tap-first flow with no required typing.", { left: M, top: 136, width: 1100, height: 48 }, { fontSize: 22, color: MUTED });
  const ascii = `┌──────────────────────────────┐\n│ ✕          New Entry         │\n├──────────────────────────────┤\n│ What kind of spirit?         │\n│ (Scotch) (Bourbon) (Rum)     │\n│ Distillery or brand       ⌄  │\n│                              │\n│ Where's it from?             │\n│ (Islay) (Speyside) (+)       │\n│                              │\n│ What do you taste?           │\n│ [Smoke] [Vanilla] (Citrus)   │\n│                              │\n│ Sweet ├────●────┤ Dry        │\n│ Light ├─────●───┤ Full       │\n│                              │\n├──────────────────────────────┤\n│ Disliked  Fine  Liked  Loved │\n└──────────────────────────────┘`;
  addPhoneFrame(s, "log-phone", 62, 208, 490, 420, ascii, 17);
  addDecision(s, "log-d1", 620, 224, 1, "Type leads", "One tap narrows the distillery list and loads a valid origin set.", 565);
  addDecision(s, "log-d2", 620, 328, 2, "Everything is optional", "A sparse entry can still be saved and enriched later; typing never gates capture.", 565);
  addDecision(s, "log-d3", 620, 432, 3, "Sliders begin unset", "Defaults would contaminate honest palate data. Skipped never masquerades as neutral.", 565);
  addDecision(s, "log-d4", 620, 536, 4, "Verdict closes the loop", "Disliked · Fine · Liked · Loved—one gesture records opinion, saves and exits.", 565);
  addFooter(s, 7);
  notes(s, "This decision is a good example of WDS tracing a design element back to multiple forces. The verdict resolves blind re-buying, powers filtering, communicates recommendation strength, and removes a separate save step.", [
    "/home/stirling/coding/015/design-artifacts/C-UX-Scenarios/01-drew-logs-the-pour/1.1-log-flow/Sketches/1.1-log-flow-ascii-v1.md",
    "/home/stirling/coding/015/design-artifacts/C-UX-Scenarios/01-drew-logs-the-pour/1.1-log-flow/1.1-log-flow.md",
    "/home/stirling/coding/015/design-artifacts/D-Design-System/components/interactive/verdict-selector.md",
  ]);
}

function slide8(p) {
  const s = p.slides.add();
  addTitle(s, "Recall is a trust loop—not a search screen", "Standout decision · retrieval", 8);
  addText(s, "recall-sub", "Cole's scenario links findability, confidence and maintainability. Each view has one job and a clean handoff.", { left: M, top: 136, width: 1110, height: 48 }, { fontSize: 22, color: MUTED });
  const xs = [52, 452, 852];
  for (let i = 0; i < 2; i++) addShape(s, `rec-connector-${i}`, "line", { left: xs[i] + 350, top: 374, width: 50, height: 0 }, "none", { style: "solid", fill: AMBER, width: 3 });
  const panels = [
    ["01 · FIND", "CATALOG", `Your Record              ⚙\nSearch name, origin…\nAll  Disliked  Fine  Liked  Loved\n\nArdbeg Wee Beastie      Loved\nScotch · Islay · 30 Jul\n\nHampden 8yo             Liked\nRum · Jamaica · 12 Jul`],
    ["02 · CONFIRM", "ENTRY DETAIL", `              Loved\n\n      Ardbeg Wee Beastie\n       Scotch · Islay\n\nWHAT I TASTED\n[Smoke] [Vanilla]\n\nMY NOTES\n“Briny bonfire…”\n\n       Share     Edit`],
    ["03 · KEEP TRUE", "EDIT ENTRY", `VERDICT\nDisliked Fine Liked Loved\n\nNAME\nArdbeg Wee Beastie\n\nTYPE / ORIGIN\nScotch · Islay\n\nMY NOTES\nBriny bonfire…\n\n              Save`],
  ];
  panels.forEach((a, i) => {
    addText(s, `rec-step-${i}`, a[0], { left: xs[i], top: 205, width: 250, height: 25 }, { fontSize: 15, bold: true, color: AMBER });
    addText(s, `rec-title-${i}`, a[1], { left: xs[i], top: 242, width: 350, height: 40 }, { fontSize: 27, bold: true });
    addPhoneFrame(s, `rec-phone-${i}`, xs[i], 300, 350, 300, a[2], 15);
  });
  addText(s, "recall-takeaway", "A correctable record is a trustworthy record: Save returns to the re-rendered detail, and that corrected entry rises by recent activity.", { left: 166, top: 614, width: 948, height: 42 }, { fontSize: 20, bold: true, alignment: "center" });
  addFooter(s, 8);
  notes(s, "The design separates three cognitive jobs: narrow the set, confirm the memory, and surgically correct it. Sparse details omit empty sections in read mode; edit mode shows every field because absence is editable there.", [
    "/home/stirling/coding/015/design-artifacts/C-UX-Scenarios/02-cole-proves-the-record/2.1-home-catalog/Sketches/2.1-home-catalog-ascii-v1.md",
    "/home/stirling/coding/015/design-artifacts/C-UX-Scenarios/02-cole-proves-the-record/2.2-entry-detail/Sketches/2.2-entry-detail-ascii-v1.md",
    "/home/stirling/coding/015/design-artifacts/C-UX-Scenarios/02-cole-proves-the-record/2.3-edit-entry/Sketches/2.3-edit-entry-ascii-v1.md",
  ]);
}

function slide9(p) {
  const s = p.slides.add();
  addTitle(s, "The palate view earns the right to make claims", "Standout decision · insight", 9);
  addText(s, "pal-sub", "A wrong profile is worse than none, so the design distinguishes observations, emerging signals and evidence-backed patterns.", { left: M, top: 136, width: 1120, height: 48 }, { fontSize: 22, color: MUTED });
  const ascii = `Your Palate\n\nFrom your 12 pours:\n\n“You keep loving smoke—\n usually with vanilla close behind.”\n\nWHAT YOU KEEP REACHING FOR\nSmoke — 5 of 8 Loved        →\nVanilla — 4 of 8 Loved      →\nApple & Pear — 3 of 12      →\n\nYOUR LEANINGS\nScotch · Islay leads — 4    →\n\nHOW YOU DRINK\nYou lean punchy over smooth`;
  addPhoneFrame(s, "pal-phone", 62, 208, 500, 418, ascii, 18);
  addText(s, "pal-rule-title", "Three levels of honesty", { left: 630, top: 220, width: 500, height: 42 }, { fontSize: 31, bold: true });
  addShape(s, "pal-line", "line", { left: 666, top: 330, width: 0, height: 220 }, "none", { style: "solid", fill: RULE, width: 3 });
  const rules = [
    ["1–2 pours", "OBSERVATIONS", "Counts only. One calm invitation to log another pour."],
    ["3–9 pours", "EARLY SIGNAL", "A pattern appears only with three supporting entries."],
    ["10+ pours", "FULL VIEW", "Ranked claims, inline evidence and source entries one tap away."],
  ];
  rules.forEach((a, i) => {
    const y = 292 + i * 108;
    addShape(s, `pal-dot-${i}`, "ellipse", { left: 655, top: y + 10, width: 23, height: 23 }, i === 2 ? AMBER : WHITE, { style: "solid", fill: i === 2 ? AMBER : RULE, width: 2 });
    addText(s, `pal-count-${i}`, a[0], { left: 705, top: y, width: 130, height: 28 }, { fontSize: 17, bold: true, color: AMBER });
    addText(s, `pal-level-${i}`, a[1], { left: 845, top: y, width: 220, height: 28 }, { fontSize: 18, bold: true });
    addText(s, `pal-body-${i}`, a[2], { left: 705, top: y + 38, width: 470, height: 50 }, { fontSize: 19, color: MUTED });
  });
  addFooter(s, 9);
  notes(s, "The page is deliberately a letter, not a dashboard. It makes plain-language claims, shows provenance inline, and allows the user to drill into the entries behind each claim. Sections disappear when their evidence floor is not met.", [
    "/home/stirling/coding/015/design-artifacts/C-UX-Scenarios/03-drew-meets-his-palate/3.1-your-palate/Sketches/3.1-your-palate-ascii-v1.md",
    "/home/stirling/coding/015/design-artifacts/C-UX-Scenarios/03-drew-meets-his-palate/3.1-your-palate/3.1-your-palate.md",
  ]);
}

function slide10(p) {
  const s = p.slides.add();
  addTitle(s, "The preview is the promise", "Standout decision · sharing", 10);
  addText(s, "share-sub", "Sharing is the product's only growth surface, so WDS designed the payload with the same rigor as an in-app screen.", { left: M, top: 136, width: 1100, height: 48 }, { fontSize: 22, color: MUTED });
  addShape(s, "share-preview", "roundRect", { left: 58, top: 214, width: 590, height: 386 }, PANEL, { style: "solid", fill: "#D5D5D5", width: 1 }, 18);
  addText(s, "share-label", "EXACTLY WHAT SENDS", { left: 88, top: 242, width: 250, height: 24 }, { fontSize: 15, bold: true, color: AMBER });
  addShape(s, "share-bubble", "roundRect", { left: 88, top: 286, width: 530, height: 245 }, WHITE, { style: "solid", fill: "#C9C9C9", width: 1 }, 14);
  addText(s, "share-payload", "I loved this Islay single malt:\n\nLagavulin 16\n\nSmoke and vanilla—punchy over smooth.", { left: 116, top: 315, width: 475, height: 190 }, { fontSize: 25 });
  addText(s, "share-edit", "EDIT", { left: 505, top: 552, width: 90, height: 22 }, { fontSize: 15, bold: true, color: MUTED, alignment: "right" });
  addText(s, "share-target-title", "Three equal targets", { left: 720, top: 218, width: 450, height: 42 }, { fontSize: 31, bold: true });
  const targets = [
    ["Tell a friend", "Category → identity → verdict → flavor. Plain text, no link, no install."],
    ["Ask AI · find similar", "A specific discovery prompt assembled from the actual entry."],
    ["Ask AI · buy this bottle", "A purchase prompt that requests real stock and rejects bait pricing."],
  ];
  targets.forEach((a, i) => {
    const y = 296 + i * 102;
    addShape(s, `share-radio-${i}`, "ellipse", { left: 724, top: y + 6, width: 20, height: 20 }, i === 0 ? AMBER : WHITE, { style: "solid", fill: i === 0 ? AMBER : RULE, width: 2 });
    addText(s, `share-t-${i}`, a[0], { left: 766, top: y, width: 420, height: 30 }, { fontSize: 23, bold: true });
    addText(s, `share-b-${i}`, a[1], { left: 766, top: y + 38, width: 420, height: 54 }, { fontSize: 18, color: MUTED });
  });
  addText(s, "share-principle", "Two taps, no composing. What Drew sees is byte-for-byte what Frida receives.", { left: 718, top: 595, width: 480, height: 42 }, { fontSize: 20, bold: true, color: AMBER });
  addFooter(s, 10);
  notes(s, "The product does not host a feed or recommendation backend. It composes a useful object and hands it to the operating system. This keeps sharing channel-agnostic and preserves the zero-install recipient experience.", [
    "/home/stirling/coding/015/design-artifacts/C-UX-Scenarios/04-drew-shares-frida-acts/4.1-share-out-flow/Sketches/4.1-share-out-flow-ascii-v1.md",
    "/home/stirling/coding/015/design-artifacts/C-UX-Scenarios/04-drew-shares-frida-acts/4.1-share-out-flow/4.1-share-out-flow.md",
  ]);
}

function slide11(p) {
  const s = p.slides.add();
  addTitle(s, "Trust is visible in what the product refuses", "Standout decision · durability", 11);
  addText(s, "trust-sub", "Privacy, offline behavior and backup are not secondary requirements—they shape the interaction model and the promise the product can make.", { left: M, top: 136, width: 1130, height: 48 }, { fontSize: 22, color: MUTED });
  addText(s, "trust-statement", "Local by default.\nUseful without permission.", { left: 58, top: 228, width: 520, height: 140 }, { fontSize: 50, bold: true });
  addText(s, "trust-list", "• No account or onboarding gate\n• No backend or network loading states\n• No analytics, tracking or consent theater\n• No app-owned cloud credentials\n• No social graph, paywall or engagement mechanics", { left: 58, top: 410, width: 530, height: 190 }, { fontSize: 22, color: MUTED });
  const ascii = `Settings / Data\n\nAUTOMATIC BACKUP\n✓ Backed up\nLast backup: Today, 21:14\nFolder: your chosen folder\n\nChange folder\n────────────────────\nEXPORT / RESTORE\nExport a copy now\nRestore from backup\n────────────────────\nABOUT\nThis app collects no data.`;
  addPhoneFrame(s, "trust-phone", 690, 208, 510, 410, ascii, 19);
  addText(s, "trust-caption", "Protection status answers “am I safe?” in one glance; restore validates before touching the current record.", { left: 704, top: 628, width: 485, height: 28 }, { fontSize: 17, bold: true, color: AMBER, alignment: "center" });
  addFooter(s, 11);
  notes(s, "Backup is designed as a trust surface: discoverable without nagging, user-controlled through operating-system pickers, and explicit about status. Restore failure is non-destructive and says so. Core use remains fully offline.", [
    "/home/stirling/coding/015/design-artifacts/A-Product-Brief/02-platform-requirements.md",
    "/home/stirling/coding/015/design-artifacts/C-UX-Scenarios/05-cole-protects-the-record/5.1-settings-data/Sketches/5.1-settings-data-ascii-v1.md",
    "/home/stirling/coding/015/design-artifacts/C-UX-Scenarios/05-cole-protects-the-record/5.1-settings-data/5.1-settings-data.md",
  ]);
}

function slide12(p) {
  const s = p.slides.add();
  addTitle(s, "The system emerged from real reuse", "Design system and readiness", 12);
  addText(s, "ds-sub", "WDS extracts components on repeat use. The result is a small system of implementation contracts—not an aspirational library.", { left: M, top: 136, width: 1110, height: 48 }, { fontSize: 22, color: MUTED });
  const metrics = [["10", "reusable components"], ["9 + 9", "spacing + type tokens"], ["122", "specified page objects"], ["7 / 7", "specifications passed"]];
  metrics.forEach((a, i) => {
    const x = 52 + i * 299;
    addText(s, `ds-stat-${i}`, a[0], { left: x, top: 220, width: 255, height: 88 }, { fontSize: 62, bold: true, color: i === 3 ? AMBER : INK });
    addText(s, `ds-label-${i}`, a[1].toUpperCase(), { left: x, top: 310, width: 255, height: 40 }, { fontSize: 15, bold: true, color: MUTED });
  });
  addRule(s, "ds-mid-rule", 52, 377, 1176, "#D2D2D2", 1);
  const xs = [52, 425, 798];
  for (let i = 0; i < 2; i++) addShape(s, `ds-connector-${i}`, "line", { left: xs[i] + 310, top: 502, width: 63, height: 0 }, "none", { style: "solid", fill: AMBER, width: 3 });
  const stages = [
    ["FIRST USE", "Page-specific object", "A chip group, slider or header solves one concrete scenario."],
    ["SECOND USE", "Pattern is extracted", "Modes and rules are generalized only when another page proves reuse."],
    ["HANDOFF", "Shared contract", "Capture, read and edit behave consistently across pages and states."],
  ];
  stages.forEach((a, i) => {
    addText(s, `ds-tag-${i}`, a[0], { left: xs[i], top: 416, width: 130, height: 24 }, { fontSize: 15, bold: true, color: AMBER });
    addText(s, `ds-title-${i}`, a[1], { left: xs[i], top: 454, width: 310, height: 52 }, { fontSize: 29, bold: true });
    addText(s, `ds-body-${i}`, a[2], { left: xs[i], top: 528, width: 310, height: 78 }, { fontSize: 19, color: MUTED });
  });
  addFooter(s, 12);
  notes(s, "The strongest example is the chip-group and slider families. They were first used for capture, then gained read and edit modes as the scenario set demanded them. This reduces design drift and gives Phase 5 explicit behavior contracts.", [
    "/home/stirling/coding/015/design-artifacts/D-Design-System/00-design-system.md",
    "/home/stirling/coding/015/design-artifacts/D-Design-System/components/interactive/chip-group.md",
    "/home/stirling/coding/015/design-artifacts/D-Design-System/components/interactive/slider.md",
    "/home/stirling/coding/015/design-artifacts/_progress/validation-report.md",
  ]);
}

function slide13(p) {
  const s = p.slides.add();
  addText(s, "close-kicker", "THE EXECUTIVE TAKEAWAY", { left: 42, top: 42, width: 420, height: 30 }, { fontSize: 18, bold: true, color: AMBER });
  addText(s, "close-title", "WDS made the product's\ndiscipline visible", { left: 42, top: 165, width: 1030, height: 210 }, { fontSize: 78, bold: true });
  addText(s, "close-body", "The design is ready to build because each decision traces back to a goal, a human force and a scenario—not because every screen has been decorated.", { left: 42, top: 435, width: 830, height: 105 }, { fontSize: 29, color: MUTED });
  addText(s, "close-rules", "FAST CAPTURE  ·  HONEST DERIVATION  ·  TRUSTED RECALL  ·  USEFUL SHARING  ·  USER CONTROL", { left: 42, top: 605, width: 1120, height: 34 }, { fontSize: 17, bold: true, color: AMBER });
  addText(s, "close-next", "Next: prototype the seven views and test the engine under real bar conditions.", { left: 42, top: 652, width: 760, height: 28 }, { fontSize: 17, color: MUTED });
  addShape(s, "close-accent", "rect", { left: 1128, top: 0, width: 152, height: 720 }, AMBER, { style: "solid", fill: AMBER, width: 0 });
  notes(s, "Close by reframing readiness. The output is not a finished visual brand; exact colors and production artwork remain a later visual-design concern. What is complete is the decision architecture: experience spine, page contracts, states, accessibility requirements and reusable patterns.", [
    "/home/stirling/coding/015/design-artifacts/_progress/validation-report.md",
    "/home/stirling/coding/015/design-artifacts/C-UX-Scenarios/00-ux-scenarios.md",
    "/home/stirling/coding/015/design-artifacts/D-Design-System/00-design-system.md",
  ]);
}

async function writeBlob(filePath, blob) {
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  await fs.writeFile(filePath, new Uint8Array(await blob.arrayBuffer()));
}

async function main() {
  await fs.mkdir(OUT_DIR, { recursive: true });
  const p = Presentation.create({ slideSize: { width: W, height: H } });
  [slide1, slide2, slide3, slide4, slide5, slide6, slide7, slide8, slide9, slide10, slide11, slide12, slide13].forEach((fn) => fn(p));

  for (const [i, slide] of p.slides.items.entries()) {
    const num = String(i + 1).padStart(2, "0");
    await writeBlob(`${OUT_DIR}/slide-${num}.png`, await p.export({ slide, format: "png", scale: 1 }));
    const layout = await slide.export({ format: "layout" });
    await fs.writeFile(`${OUT_DIR}/slide-${num}.layout.json`, await layout.text(), "utf8");
  }
  await writeBlob(`${OUT_DIR}/deck-montage.webp`, await p.export({ format: "webp", montage: true, scale: 1 }));
  const inspect = await p.inspect({ kind: "slide,textbox,shape,chart,table,notes", maxChars: 40000 });
  await fs.writeFile(`${OUT_DIR}/deck-inspect.ndjson`, inspect.ndjson, "utf8");
  const pptx = await PresentationFile.exportPptx(p);
  await pptx.save(FINAL_PPTX);
  console.log(FINAL_PPTX);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
