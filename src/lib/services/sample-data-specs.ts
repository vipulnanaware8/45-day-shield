/** Fictional Pune suppliers and invoice specs behind the one-click demo data. */

import type { EnterpriseType, MsmeCategory } from "@/lib/domain/types";

export interface SampleSupplier {
  name: string;
  code: string;
  category: MsmeCategory;
  type: EnterpriseType;
  udyamNo?: string;
  /** Days before `asOf` the supplier registered on Udyam. */
  registeredDaysAgo?: number;
}

/** Fictional suppliers around the Pune industrial belt (any resemblance is coincidental). */
export const SUPPLIERS: readonly SampleSupplier[] = [
  {
    name: "Shree Ganesh Precision Works",
    code: "SGPW",
    category: "MICRO",
    type: "MANUFACTURER",
    udyamNo: "UDYAM-MH-26-0104521",
  },
  {
    name: "Bhosari Tool & Die Works",
    code: "BTDW",
    category: "SMALL",
    type: "MANUFACTURER",
    udyamNo: "UDYAM-MH-26-0219874",
  },
  {
    name: "Chakan Auto Castings",
    code: "CAC",
    category: "SMALL",
    type: "MANUFACTURER",
    udyamNo: "UDYAM-MH-26-0337410",
  },
  {
    name: "Sai Industrial Coatings",
    code: "SIC",
    category: "MICRO",
    type: "SERVICE",
    udyamNo: "UDYAM-MH-26-0450093",
  },
  {
    name: "Pimpri Corrugated Packaging",
    code: "PCP",
    category: "MICRO",
    type: "MANUFACTURER",
    udyamNo: "UDYAM-MH-26-0561238",
  },
  {
    name: "Talegaon Electrical Contractors",
    code: "TEC",
    category: "SMALL",
    type: "SERVICE",
    udyamNo: "UDYAM-MH-26-0672301",
  },
  {
    name: "Hinjewadi CAD Services LLP",
    code: "HCS",
    category: "MICRO",
    type: "SERVICE",
    udyamNo: "UDYAM-MH-26-0783345",
  },
  {
    name: "Deccan Steel Traders",
    code: "DST",
    category: "MICRO",
    type: "TRADER",
    udyamNo: "UDYAM-MH-26-0894456",
  },
  {
    name: "Maharashtra Forgings Ltd",
    code: "MFL",
    category: "MEDIUM",
    type: "MANUFACTURER",
    udyamNo: "UDYAM-MH-26-0905567",
  },
  { name: "Kothrud Freight Carriers", code: "KFC", category: "NONE", type: "SERVICE" },
  {
    name: "Ranjangaon Rubber Moulders",
    code: "RRM",
    category: "SMALL",
    type: "MANUFACTURER",
    udyamNo: "UDYAM-MH-26-1016678",
    registeredDaysAgo: 20,
  },
  { name: "Nashik Phata Fabricators", code: "NPF", category: "MICRO", type: "MANUFACTURER" },
];

/** [supplier index, invoice days ago, amount ₹, credit days (null = no written agreement), payment [days ago, fraction] | null] */
export type Spec = [number, number, number, number | null, [number, number] | null];

export const SPECS: readonly Spec[] = [
  // Overdue — deduction at risk
  [0, 70, 485_000, 45, null],
  [0, 52, 212_000, 45, null],
  [1, 95, 1_240_000, 45, null],
  [1, 40, 368_000, null, null],
  [2, 61, 890_000, 30, null],
  [2, 20, 156_000, null, null],
  [3, 48, 94_500, 45, null],
  [4, 33, 78_000, 30, null],
  [5, 80, 615_000, 45, [10, 0.4]],
  [6, 50, 142_000, 45, null],
  // Old items around the previous financial year-end
  [1, 290, 540_000, 45, null],
  [4, 420, 450_000, 45, null], // previous FY, never paid — deduction already lost
  [2, 260, 330_000, 45, [5, 1]],
  // Due within a week
  [0, 40, 265_000, 45, null],
  [3, 10, 58_000, null, null],
  [4, 25, 132_000, 30, null],
  [5, 40, 410_000, 45, null],
  [6, 39, 99_000, 45, null],
  [2, 24, 720_000, 30, null],
  // Open
  [0, 12, 198_000, 45, null],
  [1, 15, 860_000, 45, null],
  [3, 2, 46_000, null, null],
  [4, 5, 87_000, 30, null],
  [5, 18, 255_000, 45, null],
  [6, 8, 120_000, 45, null],
  [10, 6, 310_000, 45, null],
  // Paid on time
  [0, 100, 300_000, 45, [60, 1]],
  [1, 130, 780_000, 45, [90, 1]],
  [3, 60, 64_000, null, [48, 1]],
  [4, 75, 91_000, 30, [50, 1]],
  [5, 120, 520_000, 45, [76, 1]],
  [6, 90, 150_000, 45, [50, 1]],
  [2, 110, 410_000, 30, [85, 1]],
  // Paid late
  [0, 150, 260_000, 45, [80, 1]],
  [2, 140, 640_000, 30, [70, 1]],
  [3, 100, 72_000, null, [60, 1]],
  // Not covered by 43B(h)
  [7, 80, 950_000, 30, null],
  [7, 30, 420_000, 30, null],
  [8, 90, 1_850_000, 60, null],
  [8, 20, 760_000, 60, null],
  [9, 60, 85_000, null, null],
  [10, 45, 275_000, 45, null],
  [11, 70, 190_000, 45, null],
];

export const INFLOW_PLAN: ReadonlyArray<[number, number, string]> = [
  [9, 1_200_000, "Receipt — Tier-1 OEM (Chakan)"],
  [21, 2_500_000, "Receipt — Export order LC"],
  [35, 1_800_000, "Receipt — Aftermarket distributors"],
  [50, 3_000_000, "Receipt — Tier-1 OEM (Ranjangaon)"],
];
