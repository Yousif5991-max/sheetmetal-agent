// The actions this site shares with other agent sites, through its action bridge.
// bridge/agent-manifest.json loads this module in the bridge frame, which has no
// calculator page. The actions are pure computations over the caller's arguments
// (plus their stated defaults), so they run the same here as on the page. They
// return only what the public page computes from public inputs, so every origin
// may call them. The action names match site-actions.js, so the network's
// instructions fit both.
import { App } from "../script.js";

class BridgeActions {
  static CALLERS = ["*"];

  static registerActions(actions) {
    actions.register(BridgeActions.readStateAction());
    actions.register(BridgeActions.estimateBlankAction());
    actions.register(BridgeActions.planNestingAction());
    actions.register(BridgeActions.draft8dAction());
  }

  static readStateAction() {
    return {
      name: "get_sheetmetal_state",
      description: "Read the material densities the estimator uses and the estimator defaults. This site's bridge frame has no calculator form, so form values are empty here; callers should pass explicit numbers to the other actions. Changes nothing.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.CALLERS,
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      execute: () => App.page.getState(),
    };
  }

  static estimateBlankAction() {
    return {
      name: "estimate_blank",
      description: "Estimate flat blank size and weight for one part design from explicit values: blank length/width including kerf and bend allowance, area and weight per part, total weight for the quantity. Returns ok false with a reason for an unknown material or missing/non-positive dimension. An estimate only, never a firm production quote.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.CALLERS,
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["material", "thickness_mm", "length_mm", "width_mm"],
        properties: {
          material: { type: "string", enum: ["steel", "stainless", "aluminum", "copper", "brass"] },
          thickness_mm: { type: "number", minimum: 0 },
          length_mm: { type: "number", minimum: 0 },
          width_mm: { type: "number", minimum: 0 },
          qty: { type: "integer", minimum: 1 },
          kerf_mm: { type: "number", minimum: 0 },
          bend_allowance_mm: { type: "number", minimum: 0 },
        },
      },
      execute: (args) => App.page.estimateBlank(args || {}),
    };
  }

  static planNestingAction() {
    return {
      name: "plan_nesting_shelf",
      description: "Plan a shelf-row layout of identical rectangular parts on a rectangular sheet from explicit values: parts per sheet, sheets needed, first-sheet utilization. Parts are not rotated. Returns ok false with a reason when a part cannot fit even once.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.CALLERS,
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["sheet_length_mm", "sheet_width_mm", "part_length_mm", "part_width_mm"],
        properties: {
          sheet_length_mm: { type: "number", minimum: 0 },
          sheet_width_mm: { type: "number", minimum: 0 },
          part_length_mm: { type: "number", minimum: 0 },
          part_width_mm: { type: "number", minimum: 0 },
          qty: { type: "integer", minimum: 1 },
          kerf_mm: { type: "number", minimum: 0 },
          edge_mm: { type: "number", minimum: 0 },
        },
      },
      execute: (args) => App.page.planNestingShelf(args || {}),
    };
  }

  static draft8dAction() {
    return {
      name: "draft_8d_plan",
      description: "Draft an 8D quality plan (D1-D8) from an explicit problem description. The draft states no root cause; step D4 needs measured evidence.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.CALLERS,
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["problem"],
        properties: {
          problem: { type: "string", minLength: 1, maxLength: 1000 },
          part: { type: "string", maxLength: 200 },
          process: { type: "string", maxLength: 200 },
        },
      },
      execute: (args) => App.page.draft8dPlan(args || {}),
    };
  }
}

export const registerActions = BridgeActions.registerActions;
