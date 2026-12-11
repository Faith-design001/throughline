export type ItemLifecycle = "production" | "prototype" | "phase_out" | "obsolete";
export type ItemType = "assembly" | "detail" | "purchased" | "raw";
export type RevisionState = "released" | "superseded" | "in_review" | "draft";

export interface ItemAttribute {
  label: string;
  value: string;
  mono?: boolean;
}

export interface BomLine {
  code: string;
  name: string;
  qty: number;
  uom: string;
  ref: string;
  source: "Make" | "Buy" | "Process";
}

export interface ItemRevisionEntry {
  rev: string;
  state: RevisionState;
  date: string;
  authorId: string;
  note: string;
}

export interface WhereUsedLine {
  code: string;
  name: string;
  qty: number;
  ref: string;
}

export interface ItemDocument {
  name: string;
  kind: "drawing" | "spec" | "procedure" | "certificate";
  revision?: string;
  date: string;
}

export interface Item {
  code: string;
  name: string;
  description: string;
  type: ItemType;
  itemClass: string;
  revision: string;
  lifecycle: ItemLifecycle;
  makeBuy: "Make" | "Buy";
  product: string;
  productCode: string;
  ownerId: string;
  unit: string;
  site: string;
  material?: string;
  mass?: string;
  finish?: string;
  drawing?: string;
  attributes: ItemAttribute[];
  bom: BomLine[];
  whereUsed: WhereUsedLine[];
  revisions: ItemRevisionEntry[];
  documents: ItemDocument[];
  note?: string;
}

export const ITEM_TYPE_LABEL: Record<ItemType, string> = {
  assembly: "Assembly",
  detail: "Mechanical detail",
  purchased: "Purchased standard",
  raw: "Raw material",
};

export const LIFECYCLE_LABEL: Record<ItemLifecycle, string> = {
  production: "In production",
  prototype: "Prototype",
  phase_out: "Phase-out",
  obsolete: "Obsolete",
};

export const REVISION_STATE_LABEL: Record<RevisionState, string> = {
  released: "Released",
  superseded: "Superseded",
  in_review: "In review",
  draft: "Draft",
};

export const ITEMS: Item[] = [
  {
    code: "RX4-2200",
    name: "RX-4 Rotary Actuator",
    description:
      "Top-level rotary actuator assembly. Configured to order with bracket, end cap, and label variants.",
    type: "assembly",
    itemClass: "Top-level assembly",
    revision: "F",
    lifecycle: "production",
    makeBuy: "Make",
    product: "RX-4 Rotary Actuator",
    productCode: "RX4-2200",
    ownerId: "u_maya",
    unit: "EA",
    site: "CMH",
    mass: "2.84 kg",
    drawing: "RX4-2200",
    attributes: [
      { label: "Rated torque", value: "42 N·m", mono: true },
      { label: "Max pressure", value: "210 bar", mono: true },
      { label: "Ingress rating", value: "IP67" },
      { label: "Serial prefix", value: "RX4", mono: true },
      { label: "Stock on hand", value: "86 EA", mono: true },
      { label: "Standard cost", value: "$412.80", mono: true },
    ],
    bom: [
      { code: "HSG-3302", name: "Housing, machined", qty: 1, uom: "EA", ref: "10", source: "Make" },
      { code: "CAP-2210", name: "End cap assembly", qty: 2, uom: "EA", ref: "20 / 30", source: "Make" },
      { code: "BRK-2041", name: "Mounting bracket", qty: 2, uom: "EA", ref: "40 / 50", source: "Make" },
      { code: "PLT-2205", name: "Motor mounting plate", qty: 1, uom: "EA", ref: "60", source: "Make" },
      { code: "BRG-5520", name: "Spindle bearing, 6205-2RS", qty: 2, uom: "EA", ref: "70 / 80", source: "Buy" },
      { code: "SEAL-1188", name: "Shaft seal, 20 × 32 × 7", qty: 1, uom: "EA", ref: "90", source: "Buy" },
      { code: "LBL-2201", name: "Nameplate label", qty: 1, uom: "EA", ref: "100", source: "Buy" },
      { code: "FST-0410", name: "Socket head cap screw, M6 × 20", qty: 8, uom: "EA", ref: "110", source: "Buy" },
      { code: "FST-0412", name: "Dowel pin, 6 × 16", qty: 4, uom: "EA", ref: "120", source: "Buy" },
      { code: "LUB-0021", name: "Bearing grease, 12 g", qty: 1, uom: "EA", ref: "130", source: "Buy" },
    ],
    whereUsed: [],
    revisions: [
      { rev: "A", state: "superseded", date: "2023-04-18", authorId: "u_maya", note: "Initial production release." },
      { rev: "B", state: "superseded", date: "2023-11-02", authorId: "u_maya", note: "Manifold interface revised for KX program commonality." },
      { rev: "C", state: "superseded", date: "2024-06-14", authorId: "u_maya", note: "End cap fastener torque table corrected." },
      { rev: "D", state: "superseded", date: "2025-01-20", authorId: "u_maya", note: "Bearing retention change; BRG-5520 rev B introduced." },
      { rev: "E", state: "superseded", date: "2025-09-08", authorId: "u_maya", note: "Nameplate serial format extended." },
      { rev: "F", state: "released", date: "2026-03-17", authorId: "u_maya", note: "Current released configuration." },
    ],
    documents: [
      { name: "RX4-2200-assembly-drawing.pdf", kind: "drawing", revision: "F", date: "2026-03-17" },
      { name: "AW-1142-assembly-instruction.pdf", kind: "procedure", revision: "C", date: "2026-04-02" },
      { name: "RX4-2200-configuration-spec.pdf", kind: "spec", revision: "F", date: "2026-03-17" },
    ],
  },
  {
    code: "KX9-4100",
    name: "KX-9 Valve Body",
    description:
      "Top-level valve body assembly for the KX-9 platform. Includes manifold, seal set, and identification label.",
    type: "assembly",
    itemClass: "Top-level assembly",
    revision: "D",
    lifecycle: "production",
    makeBuy: "Make",
    product: "KX-9 Valve Body",
    productCode: "KX9-4100",
    ownerId: "u_maya",
    unit: "EA",
    site: "MTY",
    mass: "4.12 kg",
    drawing: "KX9-4100",
    attributes: [
      { label: "Rated pressure", value: "350 bar", mono: true },
      { label: "Port standard", value: "SAE J1926" },
      { label: "Serial prefix", value: "KX9", mono: true },
      { label: "Stock on hand", value: "41 EA", mono: true },
      { label: "Standard cost", value: "$688.40", mono: true },
      { label: "Build site", value: "MTY" },
    ],
    bom: [
      { code: "HSG-4110", name: "Valve body housing", qty: 1, uom: "EA", ref: "10", source: "Make" },
      { code: "MAN-1180", name: "Hydraulic manifold", qty: 1, uom: "EA", ref: "20", source: "Make" },
      { code: "SEAL-1188", name: "Shaft seal, 20 × 32 × 7", qty: 2, uom: "EA", ref: "30 / 40", source: "Buy" },
      { code: "BRG-5520", name: "Spindle bearing, 6205-2RS", qty: 1, uom: "EA", ref: "50", source: "Buy" },
      { code: "FST-0410", name: "Socket head cap screw, M6 × 20", qty: 6, uom: "EA", ref: "60", source: "Buy" },
      { code: "LBL-2201", name: "Nameplate label", qty: 1, uom: "EA", ref: "70", source: "Buy" },
    ],
    whereUsed: [],
    revisions: [
      { rev: "A", state: "superseded", date: "2023-08-07", authorId: "u_maya", note: "Initial production release." },
      { rev: "B", state: "superseded", date: "2024-03-25", authorId: "u_maya", note: "Manifold mounting pattern revised." },
      { rev: "C", state: "superseded", date: "2025-02-10", authorId: "u_maya", note: "Seal set changed to FKM compound." },
      { rev: "D", state: "released", date: "2025-12-01", authorId: "u_maya", note: "Current released configuration." },
    ],
    documents: [
      { name: "KX9-4100-assembly-drawing.pdf", kind: "drawing", revision: "D", date: "2025-12-01" },
      { name: "LT-44-leak-test-spec.pdf", kind: "spec", revision: "B", date: "2025-06-19" },
      { name: "KX9-4100-inspection-plan.pdf", kind: "procedure", revision: "D", date: "2025-12-04" },
    ],
  },
  {
    code: "BRK-2041",
    name: "Mounting bracket",
    description:
      "Cast and machined bracket that carries the actuator mounting interface. Two per RX-4 assembly.",
    type: "detail",
    itemClass: "Mechanical detail",
    revision: "C",
    lifecycle: "production",
    makeBuy: "Make",
    product: "RX-4 Rotary Actuator",
    productCode: "RX4-2200",
    ownerId: "u_daniel",
    unit: "EA",
    site: "CMH",
    material: "6061-T6",
    mass: "0.184 kg",
    finish: "Anodize, Type II, black",
    drawing: "BRK-2041",
    attributes: [
      { label: "Section thickness", value: "5.0 mm", mono: true },
      { label: "Tolerance", value: "±0.05 mm", mono: true },
      { label: "Surface finish", value: "Ra 1.6 µm", mono: true },
      { label: "Hole pattern", value: "2 × Ø6.6 THRU", mono: true },
      { label: "Stock on hand", value: "412 EA", mono: true },
      { label: "Reorder point", value: "150 EA", mono: true },
    ],
    bom: [
      { code: "RAW-6061-08", name: "6061-T6 plate, 8 mm", qty: 0.21, uom: "kg", ref: "stock", source: "Buy" },
      { code: "FIN-AN-BLK", name: "Anodize, Type II, black", qty: 1, uom: "process", ref: "op 40", source: "Process" },
    ],
    whereUsed: [{ code: "RX4-2200", name: "RX-4 Rotary Actuator", qty: 2, ref: "40 / 50" }],
    revisions: [
      { rev: "A", state: "superseded", date: "2023-05-02", authorId: "u_daniel", note: "Initial release, 5 mm section." },
      { rev: "B", state: "superseded", date: "2024-02-19", authorId: "u_daniel", note: "Hole pattern revised for M6 fasteners." },
      { rev: "C", state: "released", date: "2025-06-30", authorId: "u_daniel", note: "Current released baseline; 5 mm section, cast part number unchanged." },
      { rev: "D", state: "in_review", date: "2026-12-02", authorId: "u_daniel", note: "7 mm section proposed by EC-2418. Not released." },
    ],
    documents: [
      { name: "BRK-2041-drawing.pdf", kind: "drawing", revision: "C", date: "2025-06-30" },
      { name: "FEA-fatigue-report.pdf", kind: "spec", revision: "2", date: "2026-12-01" },
      { name: "6061-T6-material-cert.pdf", kind: "certificate", revision: "C", date: "2025-07-08" },
    ],
    note: "Rev D is proposed by EC-2418 and remains in review until release.",
  },
  {
    code: "MAN-1180",
    name: "Hydraulic manifold",
    description:
      "Machined manifold distributing pressure to the valve body ports. Port P2 is thread-milled in a single setup.",
    type: "detail",
    itemClass: "Mechanical detail",
    revision: "B",
    lifecycle: "production",
    makeBuy: "Make",
    product: "KX-9 Valve Body",
    productCode: "KX9-4100",
    ownerId: "u_daniel",
    unit: "EA",
    site: "MTY",
    material: "6082-T6",
    mass: "0.92 kg",
    finish: "Chromate conversion, MIL-DTL-5541 Type II",
    drawing: "MAN-1180",
    attributes: [
      { label: "Port P2 thread", value: "M22 × 1.5", mono: true },
      { label: "Test pressure", value: "420 bar", mono: true },
      { label: "Tolerance", value: "±0.08 mm", mono: true },
      { label: "Surface finish", value: "Ra 3.2 µm", mono: true },
      { label: "Stock on hand", value: "128 EA", mono: true },
      { label: "Reorder point", value: "60 EA", mono: true },
    ],
    bom: [
      { code: "RAW-6082-12", name: "6082-T6 bar, Ø60 mm", qty: 1.05, uom: "kg", ref: "stock", source: "Buy" },
      { code: "FIN-CHR-CH", name: "Chromate conversion coating", qty: 1, uom: "process", ref: "op 30", source: "Process" },
    ],
    whereUsed: [{ code: "KX9-4100", name: "KX-9 Valve Body", qty: 1, ref: "20" }],
    revisions: [
      { rev: "A", state: "superseded", date: "2023-09-12", authorId: "u_daniel", note: "Initial release." },
      { rev: "B", state: "released", date: "2025-04-08", authorId: "u_daniel", note: "Current released baseline; P2 thread M22 × 1.5." },
      { rev: "C", state: "in_review", date: "2026-11-18", authorId: "u_daniel", note: "M24 × 1.5 port proposed by EC-2417. Awaiting release." },
    ],
    documents: [
      { name: "MAN-1180-drawing.pdf", kind: "drawing", revision: "B", date: "2025-04-08" },
      { name: "CNC-1180-program.pdf", kind: "procedure", revision: "B", date: "2025-04-11" },
      { name: "LT-44-leak-test-spec.pdf", kind: "spec", revision: "B", date: "2025-06-19" },
    ],
    note: "Rev C is proposed by EC-2417 and is blocked from release pending site readiness.",
  },
  {
    code: "BRG-5520",
    name: "Spindle bearing, 6205-2RS",
    description:
      "Sealed deep-groove spindle bearing. Dual-source item; current released source is SKF, with NSK under qualification.",
    type: "purchased",
    itemClass: "Purchased standard",
    revision: "B",
    lifecycle: "production",
    makeBuy: "Buy",
    product: "RX-4 Rotary Actuator",
    productCode: "RX4-2200",
    ownerId: "u_hannah",
    unit: "EA",
    site: "CMH",
    material: "Bearing steel, 100Cr6",
    mass: "0.128 kg",
    drawing: "SKF 6205-2RS",
    attributes: [
      { label: "Bore × OD × width", value: "25 × 52 × 15 mm", mono: true },
      { label: "Clearance", value: "C3", mono: true },
      { label: "Approved source", value: "SKF" },
      { label: "Second source", value: "NSK, in qualification" },
      { label: "Stock on hand", value: "1,240 EA", mono: true },
      { label: "Lead time", value: "22 weeks", mono: true },
    ],
    bom: [],
    whereUsed: [
      { code: "RX4-2200", name: "RX-4 Rotary Actuator", qty: 2, ref: "70 / 80" },
      { code: "KX9-4100", name: "KX-9 Valve Body", qty: 1, ref: "50" },
    ],
    revisions: [
      { rev: "A", state: "superseded", date: "2022-10-04", authorId: "u_hannah", note: "Initial release, SKF single source." },
      { rev: "B", state: "released", date: "2024-07-22", authorId: "u_hannah", note: "Current released baseline; C3 clearance specified." },
      { rev: "C", state: "in_review", date: "2026-12-01", authorId: "u_hannah", note: "NSK added as approved second source by EC-2416. Impact validation open." },
    ],
    documents: [
      { name: "SKF-6205-2RS-datasheet.pdf", kind: "spec", revision: "B", date: "2024-07-22" },
      { name: "IQ-77-incoming-inspection.pdf", kind: "procedure", revision: "A", date: "2024-08-06" },
      { name: "PPAP-NSK-6205.pdf", kind: "certificate", revision: "draft", date: "2026-12-01" },
    ],
  },
  {
    code: "HSG-3302",
    name: "Housing, machined",
    description:
      "Machined actuator housing. Powder coat specification is being consolidated to RAL 7016 matte.",
    type: "detail",
    itemClass: "Mechanical detail",
    revision: "F",
    lifecycle: "production",
    makeBuy: "Make",
    product: "RX-4 Rotary Actuator",
    productCode: "RX4-2200",
    ownerId: "u_priya",
    unit: "EA",
    site: "CMH",
    material: "6061-T6",
    mass: "0.76 kg",
    finish: "Powder coat, RAL 7016 matte",
    drawing: "HSG-3302",
    attributes: [
      { label: "Bore diameter", value: "Ø42 H7", mono: true },
      { label: "Gloss target", value: "4–8 GU @ 60°", mono: true },
      { label: "Coating thickness", value: "60–90 µm", mono: true },
      { label: "Surface finish", value: "Ra 1.6 µm", mono: true },
      { label: "Stock on hand", value: "204 EA", mono: true },
      { label: "Reorder point", value: "80 EA", mono: true },
    ],
    bom: [
      { code: "RAW-6061-08", name: "6061-T6 plate, 8 mm", qty: 0.82, uom: "kg", ref: "stock", source: "Buy" },
      { code: "FIN-PC-7016", name: "Powder coat, RAL 7016 matte", qty: 1, uom: "process", ref: "op 50", source: "Process" },
    ],
    whereUsed: [{ code: "RX4-2200", name: "RX-4 Rotary Actuator", qty: 1, ref: "10" }],
    revisions: [
      { rev: "A", state: "superseded", date: "2022-06-15", authorId: "u_priya", note: "Initial release." },
      { rev: "B", state: "superseded", date: "2023-01-30", authorId: "u_priya", note: "Bearing seat diameter adjusted." },
      { rev: "C", state: "superseded", date: "2023-09-14", authorId: "u_priya", note: "Cast boss added for motor plate." },
      { rev: "D", state: "superseded", date: "2024-05-06", authorId: "u_priya", note: "Cooling fin geometry revised." },
      { rev: "E", state: "superseded", date: "2025-02-21", authorId: "u_priya", note: "Gloss tolerance opened to ±8 GU." },
      { rev: "F", state: "released", date: "2025-10-13", authorId: "u_priya", note: "Current released baseline." },
      { rev: "G", state: "in_review", date: "2026-12-04", authorId: "u_priya", note: "Single RAL 7016 matte spec at ±4 GU proposed by EC-2415. Awaiting release." },
    ],
    documents: [
      { name: "HSG-3302-drawing.pdf", kind: "drawing", revision: "F", date: "2025-10-13" },
      { name: "CIS-12-cosmetic-standard.pdf", kind: "spec", revision: "B", date: "2025-03-10" },
      { name: "Powder-coat-process-sheet.pdf", kind: "procedure", revision: "F", date: "2025-10-20" },
    ],
    note: "Rev G is cosmetic only and is proposed by EC-2415.",
  },
  {
    code: "HSG-4110",
    name: "Valve body housing",
    description:
      "Five-axis machined valve body housing. Material change from 6061-T6 to 7075-T6 is under assessment.",
    type: "detail",
    itemClass: "Mechanical detail",
    revision: "A",
    lifecycle: "production",
    makeBuy: "Make",
    product: "KX-9 Valve Body",
    productCode: "KX9-4100",
    ownerId: "u_daniel",
    unit: "EA",
    site: "MTY",
    material: "6061-T6",
    mass: "1.38 kg",
    finish: "Hard anodize, MIL-A-8625 Type III",
    drawing: "HSG-4110",
    attributes: [
      { label: "Pressure rating", value: "350 bar", mono: true },
      { label: "Wall thickness", value: "6.5 mm min", mono: true },
      { label: "Tolerance", value: "±0.05 mm", mono: true },
      { label: "Anodize thickness", value: "25–50 µm", mono: true },
      { label: "Stock on hand", value: "58 EA", mono: true },
      { label: "Reorder point", value: "30 EA", mono: true },
    ],
    bom: [
      { code: "RAW-6061-08", name: "6061-T6 plate, 8 mm", qty: 1.52, uom: "kg", ref: "stock", source: "Buy" },
      { code: "FIN-AN-HARD", name: "Hard anodize, Type III", qty: 1, uom: "process", ref: "op 45", source: "Process" },
    ],
    whereUsed: [{ code: "KX9-4100", name: "KX-9 Valve Body", qty: 1, ref: "10" }],
    revisions: [
      { rev: "A", state: "released", date: "2025-03-18", authorId: "u_daniel", note: "Current released baseline; 6061-T6." },
      { rev: "B", state: "in_review", date: "2026-11-25", authorId: "u_daniel", note: "7075-T6 material upgrade proposed by EC-2414. Impact assessment open." },
    ],
    documents: [
      { name: "HSG-4110-drawing.pdf", kind: "drawing", revision: "A", date: "2025-03-18" },
      { name: "AN-9-anodize-spec.pdf", kind: "spec", revision: "A", date: "2025-03-18" },
      { name: "CNC-HSG-4110-program.pdf", kind: "procedure", revision: "A", date: "2025-03-21" },
    ],
    note: "Rev B is not released. Material and supplier qualification are unresolved.",
  },
  {
    code: "CAP-2210",
    name: "End cap assembly",
    description:
      "Sealed end cap subassembly. Current revision includes the corrected 22 Nm fastener torque callout.",
    type: "assembly",
    itemClass: "Subassembly",
    revision: "E",
    lifecycle: "production",
    makeBuy: "Make",
    product: "RX-4 Rotary Actuator",
    productCode: "RX4-2200",
    ownerId: "u_daniel",
    unit: "EA",
    site: "CMH",
    material: "6061-T6",
    mass: "0.29 kg",
    finish: "Anodize, Type II, clear",
    drawing: "CAP-2210",
    attributes: [
      { label: "Fastener torque", value: "22 N·m", mono: true },
      { label: "Seal durometer", value: "70A", mono: true },
      { label: "Leak test", value: "6 bar, 60 s", mono: true },
      { label: "Stock on hand", value: "172 EA", mono: true },
      { label: "Reorder point", value: "80 EA", mono: true },
      { label: "Standard cost", value: "$38.20", mono: true },
    ],
    bom: [
      { code: "SEAL-1188", name: "Shaft seal, 20 × 32 × 7", qty: 1, uom: "EA", ref: "10", source: "Buy" },
      { code: "FST-0410", name: "Socket head cap screw, M6 × 20", qty: 4, uom: "EA", ref: "20", source: "Buy" },
    ],
    whereUsed: [{ code: "RX4-2200", name: "RX-4 Rotary Actuator", qty: 2, ref: "20 / 30" }],
    revisions: [
      { rev: "A", state: "superseded", date: "2022-11-08", authorId: "u_daniel", note: "Initial release." },
      { rev: "B", state: "superseded", date: "2023-06-19", authorId: "u_daniel", note: "Seal groove revised." },
      { rev: "C", state: "superseded", date: "2024-04-02", authorId: "u_daniel", note: "Fastener length corrected." },
      { rev: "D", state: "superseded", date: "2025-07-14", authorId: "u_daniel", note: "Anodize note added." },
      { rev: "E", state: "released", date: "2026-10-20", authorId: "u_daniel", note: "Torque callout corrected by EC-2409. Change closed." },
    ],
    documents: [
      { name: "CAP-2210-drawing.pdf", kind: "drawing", revision: "E", date: "2026-10-20" },
      { name: "AW-1102-assembly-instruction.pdf", kind: "procedure", revision: "E", date: "2026-10-22" },
      { name: "JA-77-joint-analysis.pdf", kind: "spec", revision: "1", date: "2026-09-30" },
    ],
  },
  {
    code: "LBL-2201",
    name: "Nameplate label",
    description:
      "Laser-printed nameplate label with regulatory marks and serial QR code. Rev F adds UKCA marking.",
    type: "purchased",
    itemClass: "Purchased standard",
    revision: "F",
    lifecycle: "production",
    makeBuy: "Buy",
    product: "RX-4 Rotary Actuator",
    productCode: "RX4-2200",
    ownerId: "u_daniel",
    unit: "EA",
    site: "CMH",
    material: "Polyester, 0.15 mm",
    mass: "0.002 kg",
    finish: "Matte laminate",
    drawing: "LBL-2201",
    attributes: [
      { label: "Label size", value: "80 × 40 mm", mono: true },
      { label: "Adhesive", value: "3M 467MP" },
      { label: "Marking", value: "CE, UKCA, WEEE" },
      { label: "Serial format", value: "RX4-YYWW-NNNN", mono: true },
      { label: "Stock on hand", value: "2,000 EA", mono: true },
      { label: "Lead time", value: "3 weeks", mono: true },
    ],
    bom: [],
    whereUsed: [
      { code: "RX4-2200", name: "RX-4 Rotary Actuator", qty: 1, ref: "100" },
      { code: "KX9-4100", name: "KX-9 Valve Body", qty: 1, ref: "70" },
    ],
    revisions: [
      { rev: "A", state: "superseded", date: "2022-04-11", authorId: "u_daniel", note: "Initial release." },
      { rev: "B", state: "superseded", date: "2023-03-07", authorId: "u_daniel", note: "CE mark position updated." },
      { rev: "C", state: "superseded", date: "2024-01-15", authorId: "u_daniel", note: "WEEE symbol added." },
      { rev: "D", state: "superseded", date: "2024-11-04", authorId: "u_daniel", note: "Serial field widened." },
      { rev: "E", state: "superseded", date: "2025-08-19", authorId: "u_daniel", note: "Adhesive changed to 3M 467MP." },
      { rev: "F", state: "released", date: "2026-12-03", authorId: "u_daniel", note: "UKCA marking and serial QR added by EC-2412. Effective 15 Dec." },
    ],
    documents: [
      { name: "LBL-2201-revF.pdf", kind: "drawing", revision: "F", date: "2026-12-03" },
      { name: "Label-print-template.pdf", kind: "spec", revision: "F", date: "2026-12-03" },
    ],
    note: "2,000 pre-printed rev E labels remain in stock and become obsolete at rev F.",
  },
  {
    code: "PLT-2205",
    name: "Motor mounting plate",
    description:
      "Machined plate locating the drive motor. A cost-reduction redesign was rejected and remains the current released geometry.",
    type: "detail",
    itemClass: "Mechanical detail",
    revision: "B",
    lifecycle: "production",
    makeBuy: "Make",
    product: "RX-4 Rotary Actuator",
    productCode: "RX4-2200",
    ownerId: "u_daniel",
    unit: "EA",
    site: "MTY",
    material: "6061-T6",
    mass: "0.16 kg",
    finish: "Anodize, Type II, clear",
    drawing: "PLT-2205",
    attributes: [
      { label: "Plate thickness", value: "6.0 mm", mono: true },
      { label: "Flatness", value: "0.10 mm", mono: true },
      { label: "Motor bolt pattern", value: "NEMA 34", mono: true },
      { label: "Stock on hand", value: "96 EA", mono: true },
      { label: "Reorder point", value: "50 EA", mono: true },
      { label: "Standard cost", value: "$24.10", mono: true },
    ],
    bom: [
      { code: "RAW-6061-06", name: "6061-T6 plate, 6 mm", qty: 0.16, uom: "kg", ref: "stock", source: "Buy" },
      { code: "FIN-AN-CL", name: "Anodize, Type II, clear", qty: 1, uom: "process", ref: "op 30", source: "Process" },
    ],
    whereUsed: [{ code: "RX4-2200", name: "RX-4 Rotary Actuator", qty: 1, ref: "60" }],
    revisions: [
      { rev: "A", state: "superseded", date: "2023-02-14", authorId: "u_daniel", note: "Initial release." },
      { rev: "B", state: "released", date: "2025-05-27", authorId: "u_daniel", note: "Current released baseline." },
    ],
    documents: [
      { name: "PLT-2205-drawing.pdf", kind: "drawing", revision: "B", date: "2025-05-27" },
      { name: "PLT-2205-cost-study.pdf", kind: "spec", revision: "1", date: "2026-10-14" },
    ],
    note: "Redesign proposed by EC-2407 was rejected. No revision change was released.",
  },
  {
    code: "SEAL-1188",
    name: "Shaft seal, 20 × 32 × 7",
    description:
      "FKM rotary shaft seal used on the actuator output and valve body shaft. Durometer increase is in draft.",
    type: "purchased",
    itemClass: "Purchased standard",
    revision: "A",
    lifecycle: "production",
    makeBuy: "Buy",
    product: "RX-4 Rotary Actuator",
    productCode: "RX4-2200",
    ownerId: "u_daniel",
    unit: "EA",
    site: "CMH",
    material: "FKM, 70 Shore A",
    mass: "0.006 kg",
    finish: "None",
    drawing: "SEAL-1188",
    attributes: [
      { label: "Shaft diameter", value: "20 mm", mono: true },
      { label: "Housing bore", value: "32 mm", mono: true },
      { label: "Width", value: "7 mm", mono: true },
      { label: "Durometer", value: "70 Shore A", mono: true },
      { label: "Stock on hand", value: "3,480 EA", mono: true },
      { label: "Lead time", value: "6 weeks", mono: true },
    ],
    bom: [],
    whereUsed: [
      { code: "RX4-2200", name: "RX-4 Rotary Actuator", qty: 1, ref: "90" },
      { code: "KX9-4100", name: "KX-9 Valve Body", qty: 2, ref: "30 / 40" },
      { code: "CAP-2210", name: "End cap assembly", qty: 1, ref: "10" },
    ],
    revisions: [
      { rev: "A", state: "released", date: "2024-08-12", authorId: "u_daniel", note: "Current released baseline; 70 Shore A FKM." },
      { rev: "B", state: "draft", date: "2026-12-07", authorId: "u_daniel", note: "80 Shore A proposal in EC-2419. Impact assessment not started." },
    ],
    documents: [
      { name: "SEAL-1188-datasheet.pdf", kind: "spec", revision: "A", date: "2024-08-12" },
      { name: "FKM-compatibility-report.pdf", kind: "spec", revision: "1", date: "2026-12-06" },
    ],
  },
  {
    code: "FST-0410",
    name: "Socket head cap screw, M6 × 20",
    description:
      "ISO 4762 socket head cap screw, property class 12.9, zinc-nickel coated. Common fastener across both platforms.",
    type: "purchased",
    itemClass: "Purchased standard",
    revision: "A",
    lifecycle: "production",
    makeBuy: "Buy",
    product: "Common",
    productCode: "COM-0001",
    ownerId: "u_hannah",
    unit: "EA",
    site: "MTY",
    material: "Alloy steel, class 12.9",
    mass: "0.008 kg",
    finish: "Zinc-nickel",
    drawing: "ISO 4762",
    attributes: [
      { label: "Thread", value: "M6 × 1.0", mono: true },
      { label: "Length", value: "20 mm", mono: true },
      { label: "Property class", value: "12.9", mono: true },
      { label: "Supplier", value: "Bossard" },
      { label: "Stock on hand", value: "18,600 EA", mono: true },
      { label: "Lead time", value: "2 weeks", mono: true },
    ],
    bom: [],
    whereUsed: [
      { code: "RX4-2200", name: "RX-4 Rotary Actuator", qty: 8, ref: "110" },
      { code: "KX9-4100", name: "KX-9 Valve Body", qty: 6, ref: "60" },
      { code: "CAP-2210", name: "End cap assembly", qty: 4, ref: "20" },
    ],
    revisions: [
      { rev: "A", state: "released", date: "2021-09-30", authorId: "u_hannah", note: "Standard fastener release." },
    ],
    documents: [
      { name: "ISO-4762-spec.pdf", kind: "spec", revision: "A", date: "2021-09-30" },
      { name: "Bossard-PPAP.pdf", kind: "certificate", revision: "A", date: "2021-10-12" },
    ],
  },
  {
    code: "FST-0412",
    name: "Dowel pin, 6 × 16",
    description:
      "ISO 8734 hardened dowel pin used to locate the motor plate and end caps.",
    type: "purchased",
    itemClass: "Purchased standard",
    revision: "A",
    lifecycle: "production",
    makeBuy: "Buy",
    product: "Common",
    productCode: "COM-0001",
    ownerId: "u_hannah",
    unit: "EA",
    site: "MTY",
    material: "Hardened steel",
    mass: "0.004 kg",
    finish: "Ground",
    drawing: "ISO 8734",
    attributes: [
      { label: "Diameter", value: "6 mm", mono: true },
      { label: "Length", value: "16 mm", mono: true },
      { label: "Tolerance", value: "m6", mono: true },
      { label: "Supplier", value: "Bossard" },
      { label: "Stock on hand", value: "9,200 EA", mono: true },
      { label: "Lead time", value: "2 weeks", mono: true },
    ],
    bom: [],
    whereUsed: [{ code: "RX4-2200", name: "RX-4 Rotary Actuator", qty: 4, ref: "120" }],
    revisions: [
      { rev: "A", state: "released", date: "2022-01-17", authorId: "u_hannah", note: "Standard dowel release." },
    ],
    documents: [
      { name: "ISO-8734-spec.pdf", kind: "spec", revision: "A", date: "2022-01-17" },
    ],
  },
  {
    code: "RAW-6061-08",
    name: "6061-T6 plate, 8 mm",
    description:
      "Aluminium plate stock used for brackets and housings. Certificate of conformity required per lot.",
    type: "raw",
    itemClass: "Raw material",
    revision: "A",
    lifecycle: "production",
    makeBuy: "Buy",
    product: "Common",
    productCode: "COM-0001",
    ownerId: "u_hannah",
    unit: "kg",
    site: "CMH",
    material: "6061-T6",
    finish: "Mill finish",
    drawing: "ASTM B209",
    attributes: [
      { label: "Thickness", value: "8.0 mm", mono: true },
      { label: "Temper", value: "T6", mono: true },
      { label: "Standard", value: "ASTM B209" },
      { label: "Supplier", value: "Hydro Extrusion" },
      { label: "Stock on hand", value: "1,840 kg", mono: true },
      { label: "Heat lot", value: "H26-1184", mono: true },
    ],
    bom: [],
    whereUsed: [
      { code: "BRK-2041", name: "Mounting bracket", qty: 0.21, ref: "stock" },
      { code: "HSG-3302", name: "Housing, machined", qty: 0.82, ref: "stock" },
      { code: "HSG-4110", name: "Valve body housing", qty: 1.52, ref: "stock" },
    ],
    revisions: [
      { rev: "A", state: "released", date: "2021-03-04", authorId: "u_hannah", note: "Approved material specification and mill source." },
    ],
    documents: [
      { name: "ASTM-B209-spec.pdf", kind: "spec", revision: "A", date: "2021-03-04" },
      { name: "Hydro-lot-H26-1184-cert.pdf", kind: "certificate", revision: "A", date: "2026-11-20" },
    ],
  },
];

export function getItem(code: string | undefined): Item | undefined {
  return ITEMS.find((i) => i.code === code);
}

export function itemByCode(): Map<string, Item> {
  return new Map(ITEMS.map((i) => [i.code, i]));
}
