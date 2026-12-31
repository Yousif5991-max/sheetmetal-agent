// Registers this website's operations with the agent runtime.
// agent-manifest.json loads this module through "actions.module". Only the names in
// "actions.agentTools" become model tools, called website_<name>.
//
// Each action wraps a method on App.page (script.js), the same object the page's
// own buttons call, so the assistant and the manual UI share one set of rules.
// All four actions only read and compute; nothing is written or sent anywhere.
// Operations refuse bad input by returning {ok: false, reason, field}.
import { App } from "./script.js";

class SiteActions {
  static registerActions(actions) {
    actions.register(SiteActions.readStateAction());
    actions.register(SiteActions.estimateBlankAction());
    actions.register(SiteActions.planNestingAction());
    actions.register(SiteActions.draft8dAction());
  }

  static readStateAction() {
    return {
      name: "get_sheetmetal_state",
      description: "Read the calculator form's current values on this page (material, thickness, part dimensions, quantity, kerf, bend allowance, sheet size, edge margin, and the quality problem text) and the material densities the estimator uses. Call it when the visitor has not given a value the other actions need: the visitor can also change the form between turns, so read it again in each turn that needs it.",
      effect: "read",
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      execute: SiteActions.readState,
    };
  }

  static readState() {
    return App.page.getState();
  }

  static estimateBlankAction() {
    return {
      name: "estimate_blank",
      description: "Estimate the flat blank size and weight for one sheet-metal part design: blank length/width including kerf and bend allowance, area and weight per part, and total weight for the quantity. Call it when the visitor asks for a blank size, flat pattern size or part weight. Leave a field out to use the page form's current value (read it first with website_get_sheetmetal_state). Returns ok false with a reason for an unknown material or a missing/non-positive dimension; an estimate only, never a firm production quote.",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: {
          material: { type: "string", enum: ["steel", "stainless", "aluminum", "copper", "brass"], description: "Material name. Omit to use the form's material." },
          thickness_mm: { type: "number", minimum: 0, description: "Sheet thickness in millimetres." },
          length_mm: { type: "number", minimum: 0, description: "Finished part length in millimetres, before kerf and bend allowance." },
          width_mm: { type: "number", minimum: 0, description: "Finished part width in millimetres, before kerf." },
          qty: { type: "integer", minimum: 1, description: "How many parts. Defaults to 1 when neither the visitor nor the form gives one." },
          kerf_mm: { type: "number", minimum: 0, description: "Cutting kerf in millimetres. Defaults to 3 mm." },
          bend_allowance_mm: { type: "number", minimum: 0, description: "Extra bend allowance in millimetres. Defaults to 0." },
        },
      },
      execute: SiteActions.estimateBlank,
    };
  }

  static estimateBlank(args) {
    return App.page.estimateBlank(args || {});
  }

  static planNestingAction() {
    return {
      name: "plan_nesting_shelf",
      description: "Plan a simple shelf-row layout of identical rectangular parts on a rectangular sheet: parts per sheet, sheets needed for the quantity, and first-sheet utilization. Call it when the visitor asks how many parts fit on a sheet or how many sheets a quantity needs. Leave a field out to use the page form's current value (read it first with website_get_sheetmetal_state). Parts are not rotated and mixed shapes or part-in-part nesting are not supported; returns ok false with a reason when a part cannot fit even once.",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: {
          sheet_length_mm: { type: "number", minimum: 0, description: "Sheet length in millimetres." },
          sheet_width_mm: { type: "number", minimum: 0, description: "Sheet width in millimetres." },
          part_length_mm: { type: "number", minimum: 0, description: "Part length in millimetres. Omit to use the form's part length." },
          part_width_mm: { type: "number", minimum: 0, description: "Part width in millimetres. Omit to use the form's part width." },
          qty: { type: "integer", minimum: 1, description: "How many parts in total. Defaults to 1 when neither the visitor nor the form gives one." },
          kerf_mm: { type: "number", minimum: 0, description: "Spacing between parts in millimetres. Defaults to 3 mm." },
          edge_mm: { type: "number", minimum: 0, description: "Unusable margin on every sheet edge in millimetres. Defaults to 5 mm." },
        },
      },
      execute: SiteActions.planNesting,
    };
  }

  static planNesting(args) {
    return App.page.planNestingShelf(args || {});
  }

  static draft8dAction() {
    return {
      name: "draft_8d_plan",
      description: "Draft an 8D quality problem-solving plan (steps D1-D8) for a defect or quality problem the visitor describes, such as burrs, scratches or wrong dimensions. Call it when the visitor asks for an 8D, CAPA or root-cause plan. The draft states no root cause: step D4 needs the visitor's measured evidence. Returns ok false when no problem text is given or on the form.",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["problem"],
        properties: {
          problem: { type: "string", minLength: 1, maxLength: 1000, description: "The quality problem in the visitor's words, with any measurements they gave." },
          part: { type: "string", maxLength: 200, description: "The part name or number, when the visitor gave one." },
          process: { type: "string", maxLength: 200, description: "The process where the problem was found, such as laser cutting, when the visitor gave one." },
        },
      },
      execute: SiteActions.draft8d,
    };
  }

  static draft8d(args) {
    return App.page.draft8dPlan(args || {});
  }
}

// The runtime calls the module's registerActions export.
export const registerActions = SiteActions.registerActions;
