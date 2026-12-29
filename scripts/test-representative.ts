import assert from "node:assert/strict";
import regulation from "../data/regulation.json" with { type: "json" };
import { representativeStatus, type RepresentativeContext } from "../src/lib/representative.ts";

const rule = regulation.arSuspension;
const base: RepresentativeContext = {
  establishment: "LV",
  destination: "DE",
  qualifyingRole: true,
  annualMarketKg: "999",
  baseline: true,
};
const date = "2026-12-29";
const cases = [
  ["999 kg in DE", {}, date, "suspended"],
  ["999.999 kg", { annualMarketKg: "999.999" }, date, "suspended"],
  ["decimal comma", { annualMarketKg: "999,5" }, date, "suspended"],
  ["exactly 1,000 kg in DE", { annualMarketKg: "1000" }, date, "required"],
  ["above 1,000 kg", { annualMarketKg: "1001" }, date, "required"],
  ["non-EU established in DE", { establishment: "outside-eu" }, date, "required"],
  [
    "non-EU, unconfirmed national rules",
    { establishment: "outside-eu", destination: "FR" },
    date,
    "conditional",
  ],
  ["unknown establishment", { establishment: "" }, date, "conditional"],
  ["unknown volume", { annualMarketKg: "" }, date, "conditional"],
  ["invalid volume", { annualMarketKg: "-1" }, date, "conditional"],
  ["incomplete volume", { annualMarketKg: "1." }, date, "conditional"],
  ["unconfirmed role", { qualifyingRole: false }, date, "conditional"],
  ["domestic destination", { destination: "LV" }, date, "domestic"],
  [
    "other destination below threshold",
    { destination: "FR", annualMarketKg: "800" },
    date,
    "suspended",
  ],
  [
    "other destination at threshold; national micro relief unverified",
    { destination: "FR", annualMarketKg: "1000" },
    date,
    "conditional",
  ],
  ["day before entry into force", {}, "2026-12-25", "required"],
  ["entry into force", {}, "2026-12-26", "suspended"],
  ["last day of suspension", {}, "2031-12-31", "suspended"],
  ["end of suspension", {}, "2032-01-01", "required"],
] as const;
for (const [name, patch, asOf, expected] of cases) {
  assert.equal(representativeStatus(rule, { ...base, ...patch }, asOf), expected, name);
  console.log(`✓ ${name}`);
}
// Check per-market evaluation does not pool volumes or infer missing market data.
assert.equal(representativeStatus(rule, { ...base, annualMarketKg: "999" }, date), "suspended");
assert.equal(
  representativeStatus(rule, { ...base, destination: "FR", annualMarketKg: "" }, date),
  "conditional",
);
console.log(
  `✓ ${cases.length} boundary/date/eligibility scenarios + independent destination totals`,
);
