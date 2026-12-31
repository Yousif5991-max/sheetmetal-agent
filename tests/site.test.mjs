// Tests for SheetMetal Agent's page object, registered actions and mount.
// Run: node --test "tests/*.test.mjs"
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { App } from "../script.js";
import { registerActions } from "../site-actions.js";
import { registerActions as bridgeRegister } from "../bridge/bridge-actions.js";
import { AssistantMount } from "../site.js";

function collect(register) {
  const defs = [];
  register({ register: (def) => defs.push(def) });
  return defs;
}

const pageDefs = collect(registerActions);
const byName = Object.fromEntries(pageDefs.map((d) => [d.name, d]));

test("page registers the four read actions", () => {
  assert.deepEqual(
    pageDefs.map((d) => d.name),
    ["get_sheetmetal_state", "estimate_blank", "plan_nesting_shelf", "draft_8d_plan"],
  );
  for (const def of pageDefs) assert.equal(def.effect, "read");
});

test("estimate_blank includes kerf and weights the blank", () => {
  const r = byName.estimate_blank.execute({
    material: "stainless", thickness_mm: 1.5, length_mm: 480, width_mm: 320, qty: 10, kerf_mm: 3,
  });
  assert.equal(r.ok, true);
  assert.equal(r.blank_length_mm, 483);
  assert.equal(r.blank_width_mm, 323);
  assert.ok(Math.abs(r.weight_kg_per_part - 1.849) < 0.01, "weight " + r.weight_kg_per_part);
  assert.ok(r.total_weight_kg > 18);
});

test("estimate_blank refuses an unknown material instead of guessing", () => {
  const r = byName.estimate_blank.execute({
    material: "unobtanium", thickness_mm: 1.5, length_mm: 480, width_mm: 320,
  });
  assert.equal(r.ok, false);
  assert.equal(r.field, "material");
});

test("estimate_blank refuses a missing dimension", () => {
  const r = App.page.estimateBlank({ material: "steel", thickness_mm: 2 });
  assert.equal(r.ok, false);
});

test("plan_nesting_shelf lays out shelf rows", () => {
  const r = byName.plan_nesting_shelf.execute({
    sheet_length_mm: 2000, sheet_width_mm: 1000, part_length_mm: 483, part_width_mm: 323,
    qty: 10, kerf_mm: 3, edge_mm: 5,
  });
  assert.equal(r.ok, true);
  assert.equal(r.layout.parts_per_sheet, 12);
  assert.equal(r.sheets_needed, 1);
  assert.ok(r.utilization_percent_first_sheet > 75);
});

test("plan_nesting_shelf refuses a part that cannot fit", () => {
  const r = App.page.planNestingShelf({
    sheet_length_mm: 100, sheet_width_mm: 100, part_length_mm: 480, part_width_mm: 320,
  });
  assert.equal(r.ok, false);
});

test("draft_8d_plan gives D1-D8 and claims no root cause", () => {
  const r = byName.draft_8d_plan.execute({
    problem: "Laser-cut panels arrive with burrs on one long edge.",
    process: "laser cutting",
  });
  assert.equal(r.ok, true);
  assert.equal(r.plan.length, 8);
  assert.match(r.plan[3].title, /Root cause/);
  assert.match(r.note, /No root cause is stated/);
});

test("draft_8d_plan refuses an empty problem", () => {
  assert.equal(App.page.draft8dPlan({}).ok, false);
});

test("bridge shares the same read actions with any caller origin", () => {
  const defs = collect(bridgeRegister);
  assert.deepEqual(defs.map((d) => d.name), pageDefs.map((d) => d.name));
  for (const def of defs) {
    assert.equal(def.effect, "read");
    assert.equal(def.availability, "bridge");
    assert.deepEqual(def.callerOrigins, ["*"]);
  }
  const r = defs.find((d) => d.name === "estimate_blank").execute({
    material: "steel", thickness_mm: 2, length_mm: 100, width_mm: 50, qty: 4,
  });
  assert.equal(r.ok, true);
  assert.equal(r.blank_length_mm, 103);
});

test("manifest, network and registered actions agree", () => {
  const manifest = JSON.parse(readFileSync(new URL("../agent-manifest.json", import.meta.url), "utf8"));
  const net = manifest.networks[0];
  assert.equal(net.name, "sheetmetal_quote_network");
  assert.ok(existsSync(new URL("../" + net.hocon.replace(/^\.\//, ""), import.meta.url)));
  const network = JSON.parse(readFileSync(new URL("../sheetmetal_quote_network.network.json", import.meta.url), "utf8"));
  const names = network.tools.map((t) => t.name);
  assert.ok(names.includes(net.front_man), "front agent in network");
  for (const specialist of ["quote_estimator", "nesting_planner", "quality_8d_agent"]) {
    assert.ok(names.includes(specialist), specialist + " in network");
  }
  assert.deepEqual(manifest.actions.agentTools, pageDefs.map((d) => d.name));
  const front = network.tools.find((t) => t.name === net.front_man);
  assert.deepEqual(front.tools, ["quote_estimator", "nesting_planner", "quality_8d_agent"]);
});

test("mount greeting is real and no action needs our own confirmation dialog", () => {
  assert.ok(AssistantMount.GREETING.length > 40);
  assert.doesNotMatch(AssistantMount.GREETING, /TODO/);
  assert.deepEqual(AssistantMount.DIALOGS, {});
  assert.deepEqual(AssistantMount.reviewDetails("estimate_blank", {}), {});
});
