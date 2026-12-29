/** Article 45(3) only; never use this to waive registration, PRO or reporting. */
export interface RepresentativeSuspension {
  effectiveFrom: string;
  untilExclusive: string;
  annualMarketKgExclusive: number;
  sourceUrl: string;
  checkedAt: string;
}

export type RepresentativeStatus = "domestic" | "suspended" | "required" | "conditional";
export interface RepresentativeContext {
  /** EU establishment country code, "outside-eu", or empty if unknown. */
  establishment: string;
  destination: string;
  /** User confirmed the relevant producer role and direct end-user supply. */
  qualifyingRole: boolean;
  /** Total packaging on this destination market over a calendar year. */
  annualMarketKg: string;
  /** General national requirement, not an exemption decision. */
  baseline: boolean | null;
}

export function representativeStatus(
  rule: RepresentativeSuspension,
  context: RepresentativeContext,
  asOf: string,
): RepresentativeStatus {
  const { establishment, destination, qualifyingRole, annualMarketKg, baseline } = context;
  if (establishment === destination) return "domestic";
  if (!establishment || !qualifyingRole) return "conditional";
  // Non-EU producers do not benefit from this measure. Germany explicitly
  // confirms the obligation; other destinations require national verification.
  if (establishment === "outside-eu") {
    return destination === "DE" && baseline === true ? "required" : "conditional";
  }
  if (asOf < rule.effectiveFrom || asOf >= rule.untilExclusive) {
    return baseline === true ? "required" : "conditional";
  }
  // An empty, incomplete or invalid number is unknown, never zero.
  const value = annualMarketKg.trim().replace(",", ".");
  if (!/^\d+(?:\.\d+)?$/.test(value)) return "conditional";
  const kg = Number(value);
  if (!Number.isFinite(kg)) return "conditional";
  if (kg < rule.annualMarketKgExclusive) return "suspended";
  // The act permits further national microenterprise relief. Germany's current
  // regulator guidance confirms the standard boundary; elsewhere verify locally.
  return destination === "DE" && baseline === true ? "required" : "conditional";
}
