// SheetMetal Agent page object. The page's own buttons and the assistant's
// website_* tools (site-actions.js) call the same App.page methods, so both
// share one set of calculation rules. Pure, read-only estimates.
// Loaded by index.html as a module; site-actions.js and bridge/bridge-actions.js
// import this same URL, so there is one page object per origin.
const DENSITIES = {
  steel: 7850,
  "carbon steel": 7850,
  "mild steel": 7850,
  galvanized: 7850,
  stainless: 7900,
  "stainless steel": 7900,
  aluminum: 2700,
  aluminium: 2700,
  copper: 8960,
  brass: 8500,
};

function pos(value, field) {
  const n = Number(value);
  if (!Number.isFinite(n) || 0 >= n) throw new Error(field + " must be a positive number");
  return n;
}

function opt(value, fallback) {
  if (value === undefined || value === null || value === "") return fallback;
  const n = Number(value);
  if (!Number.isFinite(n) || 0 > n) throw new Error("value must be zero or positive");
  return n;
}

function round(x, d) {
  const f = Math.pow(10, d);
  return Math.round(x * f) / f;
}

function materialKey(value) {
  const key = String(value || "").trim().toLowerCase();
  if (key === "stainless steel") return "stainless";
  if (key === "aluminium") return "aluminum";
  return key;
}

function refuse(error) {
  return { ok: false, reason: error.message };
}

export class App {
  static MATERIALS = ["steel", "stainless", "aluminum", "copper", "brass"];

  static page = {
    // Read the calculator form's current values (browser only; {} elsewhere,
    // so the same module loads in Node tests and in the action bridge frame).
    readForm() {
      if (typeof document === "undefined") return {};
      const ids = [
        "material", "thickness_mm", "length_mm", "width_mm", "qty", "kerf_mm",
        "bend_allowance_mm", "sheet_length_mm", "sheet_width_mm", "edge_mm",
        "problem", "part", "process",
      ];
      const numeric = new Set([
        "thickness_mm", "length_mm", "width_mm", "qty", "kerf_mm",
        "bend_allowance_mm", "sheet_length_mm", "sheet_width_mm", "edge_mm",
      ]);
      const form = {};
      for (const id of ids) {
        const el = document.getElementById(id);
        if (!el) continue;
        const raw = el.value;
        const n = Number(raw);
        form[id] = numeric.has(id) && raw !== "" && Number.isFinite(n) ? n : raw;
      }
      return form;
    },

    // The read action's result: form values plus the densities the estimator uses.
    getState() {
      return {
        form: App.page.readForm(),
        materials: App.MATERIALS.map((name) => ({
          name,
          density_kg_m3: DENSITIES[name],
        })),
        note: "Estimates only. Confirm alloy, grain direction, bend deduction and machine limits before any production quote.",
      };
    },

    // Blank size and weight for one part design. Explicit arguments win;
    // anything left out falls back to the page form's current value.
    estimateBlank(args) {
      try {
        const input = args || {};
        const form = App.page.readForm();
        const pick = (key, fallback) => (input[key] !== undefined && input[key] !== "" ? input[key] : (form[key] !== undefined && form[key] !== "" ? form[key] : fallback));
        const material = materialKey(pick("material", "stainless"));
        const density = DENSITIES[material];
        if (!density) {
          return { ok: false, reason: "unknown material: " + material + " (use steel, stainless, aluminum, copper or brass)", field: "material" };
        }
        const t = pos(pick("thickness_mm"), "thickness_mm");
        const l = pos(pick("length_mm"), "length_mm");
        const w = pos(pick("width_mm"), "width_mm");
        const qty = Math.max(1, Math.round(pos(pick("qty", 1), "qty")));
        const kerf = opt(pick("kerf_mm"), 3);
        const bend = opt(pick("bend_allowance_mm"), 0);
        const blankL = l + kerf + bend;
        const blankW = w + kerf;
        const areaOne = (blankL * blankW) / 1e6;
        const massOne = areaOne * (t / 1000) * density;
        return {
          ok: true,
          action: "estimate_blank",
          material,
          thickness_mm: t,
          qty,
          blank_length_mm: round(blankL, 1),
          blank_width_mm: round(blankW, 1),
          assumptions: { kerf_mm: kerf, bend_allowance_mm: bend, density_kg_m3: density },
          area_m2_per_part: round(areaOne, 4),
          weight_kg_per_part: round(massOne, 3),
          total_weight_kg: round(massOne * qty, 3),
          note: "Estimate only. Confirm alloy temper, grain direction, bend deduction and machine limits before any production quote.",
        };
      } catch (error) {
        return refuse(error);
      }
    },

    // Shelf layout for identical rectangular parts on one sheet size.
    planNestingShelf(args) {
      try {
        const input = args || {};
        const form = App.page.readForm();
        const pick = (key, fallback) => (input[key] !== undefined && input[key] !== "" ? input[key] : (form[key] !== undefined && form[key] !== "" ? form[key] : fallback));
        const sl = pos(pick("sheet_length_mm"), "sheet_length_mm");
        const sw = pos(pick("sheet_width_mm"), "sheet_width_mm");
        const pl = pos(pick("part_length_mm", form.length_mm), "part_length_mm");
        const pw = pos(pick("part_width_mm", form.width_mm), "part_width_mm");
        const qty = Math.max(1, Math.round(pos(pick("qty", 1), "qty")));
        const kerf = opt(pick("kerf_mm"), 3);
        const edge = opt(pick("edge_mm"), 5);
        const usableL = sl - 2 * edge;
        const usableW = sw - 2 * edge;
        if (0 >= usableL || 0 >= usableW) {
          return { ok: false, reason: "edge margin leaves no usable sheet area", field: "edge_mm" };
        }
        const cols = Math.floor((usableL + kerf) / (pl + kerf));
        const rows = Math.floor((usableW + kerf) / (pw + kerf));
        const perSheet = cols * rows;
        if (1 > perSheet) {
          return { ok: false, reason: "part does not fit on the sheet even once", field: "part_length_mm" };
        }
        const sheets = Math.ceil(qty / perSheet);
        const usedArea = pl * pw * Math.min(qty, perSheet);
        return {
          ok: true,
          action: "plan_nesting_shelf",
          qty,
          layout: { cols_per_row: cols, rows, parts_per_sheet: perSheet },
          sheets_needed: sheets,
          utilization_percent_first_sheet: round((100 * usedArea) / (usableL * usableW), 1),
          assumptions: { kerf_mm: kerf, edge_mm: edge, method: "shelf rows, parts not rotated" },
          note: "Shelf layout for identical rectangles. A real nesting optimizer can improve utilization and must respect grain, remnant and part-in-part rules.",
        };
      } catch (error) {
        return refuse(error);
      }
    },

    // Draft D1-D8 plan. Claims no root cause: D4 needs measured evidence.
    draft8dPlan(args) {
      try {
        const input = args || {};
        const form = App.page.readForm();
        const problem = String(input.problem || form.problem || "").trim();
        if (!problem) return { ok: false, reason: "problem is required", field: "problem" };
        const part = String(input.part || form.part || "not stated").trim() || "not stated";
        const process = String(input.process || form.process || "not stated").trim() || "not stated";
        const step = (d, title, prompt) => ({ step: d, title, prompt });
        return {
          ok: true,
          action: "draft_8d_plan",
          problem,
          part,
          process,
          plan: [
            step("D1", "Team", "Name the owner and one member each from production, quality and the process where the problem was found (" + process + ")."),
            step("D2", "Problem description", "Restate the problem with measurable facts: what failed, on which part (" + part + "), how many, and how it was detected. Attach photos or measurements."),
            step("D3", "Containment", "What is quarantined or sorted right now, since when, and how will shipped parts be checked?"),
            step("D4", "Root cause analysis", "List candidate causes and the evidence that proves or rules out each one. Do not pick a cause without evidence."),
            step("D5", "Corrective action", "For the proven cause only: the change, the owner and the date."),
            step("D6", "Verification", "How many parts or lots will be checked, with what measurement, before the action is called effective?"),
            step("D7", "Prevention", "Where else could the same cause occur, and what standard, fixture or check changes prevent it?"),
            step("D8", "Closure", "Confirm D5-D7 evidence is filed, then close with the team named in D1."),
          ],
          note: "Draft plan only. No root cause is stated here; D4 must be filled with measured evidence.",
        };
      } catch (error) {
        return refuse(error);
      }
    },
  };
}

// Wire the page's own buttons to the same App.page methods (browser only).
function wirePage() {
  const output = document.getElementById("output");
  const summary = document.getElementById("summary");
  if (!output || !summary) return;
  function show(result, label) {
    output.textContent = JSON.stringify(result, null, 2);
    if (!result.ok) {
      summary.textContent = label + " refused: " + result.reason;
    } else if (result.action === "estimate_blank") {
      summary.textContent = "Blank " + result.blank_length_mm + " x " + result.blank_width_mm + " mm, " + result.weight_kg_per_part + " kg/part (" + result.total_weight_kg + " kg for " + result.qty + ").";
    } else if (result.action === "plan_nesting_shelf") {
      summary.textContent = result.layout.parts_per_sheet + " parts/sheet, " + result.sheets_needed + " sheet(s) for " + result.qty + " parts, " + result.utilization_percent_first_sheet + "% utilized.";
    } else {
      summary.textContent = "Draft D1-D8 plan ready below - fill D4 with measured evidence, no root cause is claimed.";
    }
  }
  const bindings = [
    ["estimateBtn", () => App.page.estimateBlank(App.page.readForm()), "Quote estimator"],
    ["nestingBtn", () => App.page.planNestingShelf(App.page.readForm()), "Nesting planner"],
    ["qualityBtn", () => App.page.draft8dPlan(App.page.readForm()), "8D agent"],
  ];
  for (const [id, run, label] of bindings) {
    const btn = document.getElementById(id);
    if (btn) btn.addEventListener("click", () => show(run(), label));
  }
}

if (typeof document !== "undefined") {
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", wirePage);
  } else {
    wirePage();
  }
}
