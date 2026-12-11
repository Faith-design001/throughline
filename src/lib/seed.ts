import type {
  Approval,
  Change,
  ChangeDocument,
  ChangeEvent,
  ChangeEventType,
  DemoState,
  Department,
  Evidence,
  Impact,
  ImplementationTask,
  Notification,
  Organization,
  Priority,
  User,
} from "./types";

const DAY = 86_400_000;
const now = Date.now();

const daysFromNow = (days: number, hour = 16): string => {
  const d = new Date(now + days * DAY);
  d.setHours(hour, 0, 0, 0);
  return d.toISOString();
};

const daysAgo = (days: number, hour = 10): string =>
  daysFromNow(-days, hour);

const dateFromNow = (days: number): string =>
  daysFromNow(days).slice(0, 10);

const hoursAgo = (hours: number): string =>
  new Date(now - hours * 3_600_000).toISOString();

export const departments: Department[] = [
  {
    id: "dept_eng",
    name: "Engineering",
    short: "ENG",
    leadId: "u_daniel",
    tone: "#6d5ce0",
  },
  {
    id: "dept_mfg",
    name: "Manufacturing Engineering",
    short: "MFG",
    leadId: "u_priya",
    tone: "#0d8f7a",
  },
  {
    id: "dept_quality",
    name: "Quality",
    short: "QLT",
    leadId: "u_tomas",
    tone: "#8b5cf6",
  },
  {
    id: "dept_proc",
    name: "Procurement",
    short: "PRC",
    leadId: "u_hannah",
    tone: "#b06a24",
  },
  {
    id: "dept_prod",
    name: "Production",
    short: "PRD",
    leadId: "u_marcus",
    tone: "#0e7490",
  },
  {
    id: "dept_supplier",
    name: "Supplier Quality",
    short: "SUP",
    leadId: "u_sana",
    tone: "#8a6a1f",
  },
];

export const users: User[] = [
  {
    id: "u_maya",
    name: "Maya Okafor",
    email: "maya.okafor@kestreldynamics.com",
    title: "Engineering Change Manager",
    role: "change_manager",
    departmentId: "dept_eng",
    initials: "MO",
    tone: "#b06a24",
  },
  {
    id: "u_daniel",
    name: "Daniel Reyes",
    email: "daniel.reyes@kestreldynamics.com",
    title: "Senior Design Engineer",
    role: "engineer",
    departmentId: "dept_eng",
    initials: "DR",
    tone: "#6d5ce0",
  },
  {
    id: "u_priya",
    name: "Priya Nair",
    email: "priya.nair@kestreldynamics.com",
    title: "Manufacturing Engineer",
    role: "manufacturing",
    departmentId: "dept_mfg",
    initials: "PN",
    tone: "#0d8f7a",
  },
  {
    id: "u_tomas",
    name: "Tomás Ferreira",
    email: "tomas.ferreira@kestreldynamics.com",
    title: "Quality Engineer",
    role: "quality",
    departmentId: "dept_quality",
    initials: "TF",
    tone: "#8b5cf6",
  },
  {
    id: "u_hannah",
    name: "Hannah Weiss",
    email: "hannah.weiss@kestreldynamics.com",
    title: "Procurement Specialist",
    role: "procurement",
    departmentId: "dept_proc",
    initials: "HW",
    tone: "#b06a24",
  },
  {
    id: "u_marcus",
    name: "Marcus Bell",
    email: "marcus.bell@kestreldynamics.com",
    title: "Production Manager",
    role: "production",
    departmentId: "dept_prod",
    initials: "MB",
    tone: "#0e7490",
  },
  {
    id: "u_sana",
    name: "Sana Iqbal",
    email: "sana.iqbal@kestreldynamics.com",
    title: "Supplier Quality Manager",
    role: "quality",
    departmentId: "dept_supplier",
    initials: "SI",
    tone: "#8a6a1f",
  },
  {
    id: "u_jordan",
    name: "Jordan Pike",
    email: "jordan.pike@kestreldynamics.com",
    title: "Workspace Administrator",
    role: "admin",
    departmentId: "dept_eng",
    initials: "JP",
    tone: "#4b5563",
  },
];

const org: Organization = {
  id: "org_kestrel",
  name: "Kestrel Dynamics",
  descriptor: "Precision actuation",
  sites: [
    {
      id: "site_cmh",
      name: "Columbus",
      code: "CMH",
      country: "United States",
    },
    {
      id: "site_mty",
      name: "Monterrey",
      code: "MTY",
      country: "Mexico",
    },
    {
      id: "site_brq",
      name: "Brno",
      code: "BRQ",
      country: "Czechia",
    },
  ],
  policy: {
    requireDepartmentSignoff: true,
    requireEvidence: true,
    overdueBlocksRelease: true,
    allowExceptions: true,
    requireImpactValidation: true,
  },
};

let idCounter = 0;
const nid = (prefix: string) => `${prefix}-${1000 + ++idCounter}`;

interface ImpactInput {
  no: number;
  category: Impact["category"];
  itemName: string;
  description: string;
  source: string;
  status: Impact["status"];
  departmentId: Impact["departmentId"];
  reviewerId?: string;
  requiresAction?: boolean;
  rationale?: string;
  origin?: Impact["origin"];
  confidence?: Impact["confidence"];
  referencedDocument?: string;
}

const mkImpact = (code: string, i: ImpactInput): Impact => ({
  id: `IMP-${code.replace("EC-", "")}${String(i.no).padStart(2, "0")}`,
  category: i.category,
  itemName: i.itemName,
  description: i.description,
  source: i.source,
  status: i.status,
  departmentId: i.departmentId,
  reviewerId: i.reviewerId,
  requiresAction: i.requiresAction ?? true,
  rationale: i.rationale,
  origin: i.origin ?? "manual",
  confidence: i.confidence,
  referencedDocument: i.referencedDocument,
});

interface EvidenceInput {
  name: string;
  kind: Evidence["kind"];
  uploadedById: string;
  hoursAgo: number;
  sizeLabel?: string;
  revision?: string;
}

const mkEvidence = (items: EvidenceInput[]): Evidence[] =>
  items.map((e) => ({
    id: nid("EVD"),
    name: e.name,
    kind: e.kind,
    uploadedById: e.uploadedById,
    uploadedAt: hoursAgo(e.hoursAgo),
    sizeLabel: e.sizeLabel ?? "1.2 MB",
    revision: e.revision,
  }));

interface TaskInput {
  id: string;
  impactId: string;
  title: string;
  description: string;
  departmentId: ImplementationTask["departmentId"];
  assigneeId?: string;
  reviewerId?: string;
  priority?: Priority;
  dueInDays: number;
  status: ImplementationTask["status"];
  evidenceRequired?: boolean;
  evidence?: EvidenceInput[];
  completionNotes?: string;
  reviewNote?: string;
  createdDaysAgo?: number;
  updatedHoursAgo?: number;
}

const mkTask = (
  changeId: string,
  t: TaskInput,
): ImplementationTask => {
  const daysAgoCreated = t.createdDaysAgo ?? 6;
  const updatedAt =
    t.updatedHoursAgo != null
      ? hoursAgo(t.updatedHoursAgo)
      : daysAgo(daysAgoCreated, 12);
  return {
    id: t.id,
    changeId,
    impactId: t.impactId,
    title: t.title,
    description: t.description,
    departmentId: t.departmentId,
    assigneeId: t.assigneeId,
    reviewerId: t.reviewerId ?? "u_maya",
    priority: t.priority ?? "medium",
    dueDate: dateFromNow(t.dueInDays),
    status: t.status,
    evidenceRequired: t.evidenceRequired ?? true,
    evidence: mkEvidence(t.evidence ?? []),
    completionNotes: t.completionNotes,
    reviewNote: t.reviewNote,
    createdAt: daysAgo(daysAgoCreated, 9),
    updatedAt,
    submittedAt:
      t.status === "submitted" || t.status === "approved"
        ? hoursAgo(Math.min(20, t.updatedHoursAgo ?? 20))
        : undefined,
    approvedAt:
      t.status === "approved"
        ? hoursAgo(Math.min(18, t.updatedHoursAgo ?? 18))
        : undefined,
  };
};

interface ApprovalInput {
  id: string;
  type: Approval["type"];
  departmentId?: Approval["departmentId"];
  status: Approval["status"];
  actorId: string;
  requestedById?: string;
  requestedDaysAgo?: number;
  decidedDaysAgo?: number;
  note?: string;
}

const mkApproval = (changeId: string, a: ApprovalInput): Approval => ({
  id: a.id,
  changeId,
  type: a.type,
  departmentId: a.departmentId,
  status: a.status,
  actorId: a.actorId,
  requestedById: a.requestedById ?? "u_maya",
  requestedAt: daysAgo(a.requestedDaysAgo ?? 4),
  decidedAt:
    a.status === "pending" ? undefined : daysAgo(a.decidedDaysAgo ?? 2),
  note: a.note,
});

interface DocumentInput {
  name: string;
  kind: ChangeDocument["kind"];
  uploadedById: string;
  daysAgo: number;
  sizeLabel?: string;
  revision?: string;
  externalRef?: string;
}

const mkDocs = (items: DocumentInput[]): ChangeDocument[] =>
  items.map((d) => ({
    id: nid("DOC"),
    name: d.name,
    kind: d.kind,
    revision: d.revision,
    uploadedById: d.uploadedById,
    uploadedAt: daysAgo(d.daysAgo),
    sizeLabel: d.sizeLabel ?? "2.4 MB",
    externalRef: d.externalRef,
  }));

interface EventInput {
  type: ChangeEventType;
  actorId: string;
  summary: string;
  detail?: string;
  hoursAgo: number;
}

const mkEvents = (changeId: string, list: EventInput[]): ChangeEvent[] =>
  [...list]
    .sort((a, b) => b.hoursAgo - a.hoursAgo)
    .map((e) => ({
      id: nid("EVT"),
      changeId,
      type: e.type,
      actorId: e.actorId,
      at: hoursAgo(e.hoursAgo),
      summary: e.summary,
      detail: e.detail,
    }));

const impacts2418: Impact[] = [
  mkImpact("EC-2418", {
    no: 1,
    category: "manufacturing",
    itemName: "Assembly work instruction AW-1142",
    description:
      "Torque values and fixture offsets assume a 5 mm bracket. The 7 mm section raises stack height by 2 mm and changes clamp access.",
    source: "BOM diff · BRK-2041 rev C → D",
    status: "confirmed",
    departmentId: "dept_mfg",
    reviewerId: "u_priya",
    referencedDocument: "AW-1142",
  }),
  mkImpact("EC-2418", {
    no: 2,
    category: "manufacturing",
    itemName: "Weld fixture FXT-22",
    description:
      "Locating pocket is cut to nominal 5.0 mm. A 7 mm bracket will not seat without a pocket revision.",
    source: "Tooling register · FXT-22",
    status: "confirmed",
    departmentId: "dept_mfg",
    reviewerId: "u_priya",
    referencedDocument: "FXT-22",
  }),
  mkImpact("EC-2418", {
    no: 3,
    category: "quality",
    itemName: "Dimensional inspection plan QIP-208",
    description:
      "Bracket thickness callout, tolerance band, and CMM program require revision before first-article approval.",
    source: "Control plan · QIP-208",
    status: "confirmed",
    departmentId: "dept_quality",
    reviewerId: "u_tomas",
    referencedDocument: "QIP-208",
  }),
  mkImpact("EC-2418", {
    no: 4,
    category: "procurement",
    itemName: "Cast bracket supplier drawing SD-88",
    description:
      "Supplier must confirm 7 mm tooling availability and issue a revised drawing before the next replenishment.",
    source: "Supplier record · Apex Castings",
    status: "confirmed",
    departmentId: "dept_proc",
    reviewerId: "u_hannah",
  }),
  mkImpact("EC-2418", {
    no: 5,
    category: "production",
    itemName: "Open work orders WO-8841, WO-8846",
    description:
      "Twelve open work orders reference rev C bracket stock. Sequencing must be reviewed before rev D release.",
    source: "MES export · 06 Dec",
    status: "confirmed",
    departmentId: "dept_prod",
    reviewerId: "u_marcus",
  }),
  mkImpact("EC-2418", {
    no: 6,
    category: "suppliers",
    itemName: "Apex Castings PPAP file",
    description:
      "Dimensional PPAP report is tied to rev C. Supplier quality must resubmit dimensional results for rev D.",
    source: "Supplier PPAP · PPAP-88-C",
    status: "confirmed",
    departmentId: "dept_supplier",
    reviewerId: "u_sana",
  }),
  mkImpact("EC-2418", {
    no: 7,
    category: "materials",
    itemName: "Material specification 6061-T6",
    description:
      "Thickness change adds 6.4% weight. No grade or finish change; review only, no downstream action required.",
    source: "Engineering note - EC-2418",
    status: "confirmed",
    departmentId: "dept_eng",
    reviewerId: "u_daniel",
    requiresAction: false,
  }),
  mkImpact("EC-2418", {
    no: 8,
    category: "production",
    itemName: "Aftermarket kit stock",
    description:
      "Service kits using the rev C bracket are not affected by this change.",
    source: "Service BOM review",
    status: "rejected",
    departmentId: "dept_prod",
    reviewerId: "u_marcus",
    rationale: "Service kits are built from a separate bracket part number.",
  }),
];

const tasks2418: ImplementationTask[] = [
  mkTask("EC-2418", {
    id: "ACT-3101",
    impactId: "IMP-241801",
    title: "Update assembly work instruction AW-1142",
    description:
      "Revise torque sequence and fixture offsets for the 7 mm bracket. Add a note on clamp access and re-issue as rev D.",
    departmentId: "dept_mfg",
    assigneeId: "u_priya",
    priority: "high",
    dueInDays: 3,
    status: "in_progress",
    createdDaysAgo: 7,
    updatedHoursAgo: 9,
    evidence: [
      {
        name: "AW-1142-draft-revD.pdf",
        kind: "procedure",
        uploadedById: "u_priya",
        hoursAgo: 9,
        revision: "D",
      },
    ],
    completionNotes:
      "Draft updated. Pending line-side validation with the cell lead on Thursday.",
  }),
  mkTask("EC-2418", {
    id: "ACT-3102",
    impactId: "IMP-241803",
    title: "Revise CMM program and inspection plan QIP-208",
    description:
      "Update thickness callout to 7.0 ±0.1 mm, adjust CMM datum strategy, and re-run capability study on 30 pieces.",
    departmentId: "dept_quality",
    assigneeId: "u_tomas",
    reviewerId: "u_maya",
    priority: "critical",
    dueInDays: -2,
    status: "submitted",
    createdDaysAgo: 7,
    updatedHoursAgo: 26,
    evidence: [
      {
        name: "QIP-208-rev4.pdf",
        kind: "inspection",
        uploadedById: "u_tomas",
        hoursAgo: 28,
        revision: "4",
      },
      {
        name: "capability-study-revD.xlsx",
        kind: "note",
        uploadedById: "u_tomas",
        hoursAgo: 26,
      },
    ],
    completionNotes:
      "CMM program validated; Ppk 1.41 across 30 pieces. Submitted for change manager review.",
  }),
  mkTask("EC-2418", {
    id: "ACT-3103",
    impactId: "IMP-241804",
    title: "Confirm 7 mm tooling with Apex Castings",
    description:
      "Obtain written confirmation of tooling availability and lead time for rev D, and update the supplier drawing reference in the ERP.",
    departmentId: "dept_proc",
    assigneeId: "u_hannah",
    priority: "high",
    dueInDays: 4,
    status: "in_progress",
    createdDaysAgo: 6,
    updatedHoursAgo: 30,
    completionNotes: "Supplier acknowledged the RFQ on 04 Dec. Awaiting tooling sign-off.",
  }),
  mkTask("EC-2418", {
    id: "ACT-3104",
    impactId: "IMP-241805",
    title: "Review sequencing for open work orders",
    description:
      "Assess WO-8841 and WO-8846 for rev C consumption. Confirm build-out plan and flag any orders that must be held.",
    departmentId: "dept_prod",
    assigneeId: "u_marcus",
    priority: "medium",
    dueInDays: 1,
    status: "not_started",
    createdDaysAgo: 6,
    updatedHoursAgo: 40,
  }),
  mkTask("EC-2418", {
    id: "ACT-3105",
    impactId: "IMP-241801",
    title: "Update ERP item master to rev D",
    description:
      "Change the effective revision on BRK-2041 and confirm the new revision is visible to planning and procurement.",
    departmentId: "dept_mfg",
    priority: "medium",
    dueInDays: 2,
    status: "not_started",
    createdDaysAgo: 6,
    updatedHoursAgo: 44,
  }),
  mkTask("EC-2418", {
    id: "ACT-3106",
    impactId: "IMP-241807",
    title: "Verify aftermarket kit impact",
    description:
      "Confirm service kits remain on the separate bracket part number and record the disposition.",
    departmentId: "dept_proc",
    assigneeId: "u_hannah",
    priority: "low",
    dueInDays: 6,
    status: "approved",
    createdDaysAgo: 8,
    updatedHoursAgo: 50,
    evidence: [
      {
        name: "service-kit-impact-check.pdf",
        kind: "note",
        uploadedById: "u_hannah",
        hoursAgo: 52,
      },
    ],
    completionNotes: "No service kit exposure. Separate part number confirmed in ERP.",
    reviewNote: "Verified against service BOM.",
  }),
];

const change2418: Change = {
  id: "EC-2418",
  code: "EC-2418",
  title: "Increase mounting bracket thickness from 5 mm to 7 mm",
  description:
    "To address field fatigue failures at the actuator mounting interface, the BRK-2041 bracket thickness increases from 5.0 mm to 7.0 mm. The change affects rev C downstream documents, fixtures, supplier tooling, and open work orders.",
  type: "design",
  changeClass: "major",
  priority: "high",
  product: "RX-4 Rotary Actuator",
  productCode: "RX4-2200",
  component: "Mounting bracket",
  componentCode: "BRK-2041",
  previousRevision: "C",
  proposedRevision: "D",
  reason:
    "Field returns from the Monterrey pilot line show fatigue cracking at the mounting ears after 180k cycles. FEA indicates 7 mm section meets the 300k cycle target.",
  status: "awaiting_implementation",
  ownerId: "u_maya",
  initiatorId: "u_daniel",
  createdAt: daysAgo(11, 9),
  submittedAt: daysAgo(9, 11),
  targetDate: dateFromNow(6),
  sites: ["site_cmh", "site_mty"],
  impacts: impacts2418,
  tasks: tasks2418,
  documents: mkDocs([
    {
      name: "EC-2418-change-request.pdf",
      kind: "drawing",
      uploadedById: "u_daniel",
      daysAgo: 11,
      sizeLabel: "860 KB",
    },
    {
      name: "BRK-2041-revD-drawing.pdf",
      kind: "drawing",
      uploadedById: "u_daniel",
      daysAgo: 11,
      sizeLabel: "3.1 MB",
      revision: "D",
    },
    {
      name: "FEA-fatigue-report.pdf",
      kind: "note",
      uploadedById: "u_daniel",
      daysAgo: 10,
      sizeLabel: "5.8 MB",
    },
  ]),
  approvals: [
    mkApproval("EC-2418", {
      id: "APR-8801",
      type: "impact_validation",
      status: "approved",
      actorId: "u_maya",
      requestedDaysAgo: 9,
      decidedDaysAgo: 8,
      note: "Impact assessment validated across six departments.",
    }),
    mkApproval("EC-2418", {
      id: "APR-8802",
      type: "department_signoff",
      departmentId: "dept_mfg",
      status: "approved",
      actorId: "u_priya",
      requestedDaysAgo: 5,
      decidedDaysAgo: 4,
      note: "Fixture and work instruction plan accepted.",
    }),
    mkApproval("EC-2418", {
      id: "APR-8803",
      type: "department_signoff",
      departmentId: "dept_quality",
      status: "pending",
      actorId: "u_tomas",
      requestedDaysAgo: 3,
    }),
    mkApproval("EC-2418", {
      id: "APR-8804",
      type: "department_signoff",
      departmentId: "dept_prod",
      status: "pending",
      actorId: "u_marcus",
      requestedDaysAgo: 3,
    }),
  ],
  exceptions: [],
  events: mkEvents("EC-2418", [
    {
      type: "created",
      actorId: "u_daniel",
      summary: "Change request created",
      detail: "Bracket thickness 5 mm → 7 mm; rev C → D",
      hoursAgo: 264,
    },
    {
      type: "submitted",
      actorId: "u_daniel",
      summary: "Submitted for impact assessment",
      hoursAgo: 216,
    },
    {
      type: "impact_added",
      actorId: "u_maya",
      summary: "3 suggested impacts added to assessment",
      detail: "Manufacturing, quality, and production dependencies",
      hoursAgo: 210,
    },
    {
      type: "impact_validated",
      actorId: "u_maya",
      summary: "Impact assessment validated",
      detail: "6 impacts confirmed, 1 rejected, 1 review-only",
      hoursAgo: 192,
    },
    {
      type: "task_created",
      actorId: "u_maya",
      summary: "6 implementation actions created",
      detail: "Assigned across MFG, QLT, PRC, and PRD",
      hoursAgo: 188,
    },
    {
      type: "task_assigned",
      actorId: "u_maya",
      summary: "Action reassigned to Priya Nair",
      detail: "ACT-3101 · Update assembly work instruction AW-1142",
      hoursAgo: 180,
    },
    {
      type: "evidence_added",
      actorId: "u_priya",
      summary: "Evidence uploaded to ACT-3101",
      detail: "AW-1142-draft-revD.pdf",
      hoursAgo: 96,
    },
    {
      type: "task_approved",
      actorId: "u_maya",
      summary: "ACT-3106 approved",
      detail: "Aftermarket kit impact verified",
      hoursAgo: 50,
    },
    {
      type: "task_submitted",
      actorId: "u_tomas",
      summary: "ACT-3102 submitted for review",
      detail: "QIP-208 rev 4 and capability study attached",
      hoursAgo: 26,
    },
    {
      type: "task_updated",
      actorId: "u_priya",
      summary: "ACT-3101 moved to in progress",
      detail: "Draft work instruction under line-side validation",
      hoursAgo: 9,
    },
  ]),
};

const change2417: Change = {
  id: "EC-2417",
  code: "EC-2417",
  title: "Rethread hydraulic manifold port from M22 to M24",
  description:
    "Hydraulic manifold MAN-1180 port P2 changes from M22×1.5 to M24×1.5 to accept the updated hose assembly. Affects all three production sites and the current supplier lot.",
  type: "design",
  changeClass: "major",
  priority: "critical",
  product: "KX-9 Valve Body",
  productCode: "KX9-4100",
  component: "Hydraulic manifold",
  componentCode: "MAN-1180",
  previousRevision: "B",
  proposedRevision: "C",
  reason:
    "Hose supplier discontinued the M22 fitting. M24×1.5 is the qualified replacement and improves sealing torque margin.",
  status: "under_readiness",
  ownerId: "u_maya",
  initiatorId: "u_daniel",
  createdAt: daysAgo(24, 10),
  submittedAt: daysAgo(22, 9),
  targetDate: dateFromNow(2),
  sites: ["site_cmh", "site_mty", "site_brq"],
  impacts: [
    mkImpact("EC-2417", {
      no: 1,
      category: "manufacturing",
      itemName: "Machining program CNC-1180",
      description: "Port tool path, thread mill, and gauging cycle require M24 parameters.",
      source: "CNC program register",
      status: "confirmed",
      departmentId: "dept_mfg",
      reviewerId: "u_priya",
    }),
    mkImpact("EC-2417", {
      no: 2,
      category: "quality",
      itemName: "Leak test specification LT-44",
      description: "Test pressure and torque acceptance criteria reviewed for the M24 joint.",
      source: "Quality control plan",
      status: "confirmed",
      departmentId: "dept_quality",
      reviewerId: "u_tomas",
    }),
    mkImpact("EC-2417", {
      no: 3,
      category: "suppliers",
      itemName: "Hose assembly supplier PSW",
      description: "Supplier must submit updated PSW and first-article parts for M24 fittings.",
      source: "Supplier change request",
      status: "confirmed",
      departmentId: "dept_supplier",
      reviewerId: "u_sana",
    }),
    mkImpact("EC-2417", {
      no: 4,
      category: "production",
      itemName: "Site line-side tooling",
      description: "Torque tooling and line-side fittings at all three sites require revision.",
      source: "Site readiness checklist",
      status: "confirmed",
      departmentId: "dept_prod",
      reviewerId: "u_marcus",
    }),
  ],
  tasks: [
    mkTask("EC-2417", {
      id: "ACT-3091",
      impactId: "IMP-241701",
      title: "Release CNC-1180 rev C machining program",
      description: "Validate thread depth and gauge run-out on 5 trial parts per site.",
      departmentId: "dept_mfg",
      assigneeId: "u_priya",
      dueInDays: -4,
      status: "approved",
      createdDaysAgo: 20,
      updatedHoursAgo: 70,
      evidence: [
        {
          name: "CNC-1180-revC-trial-report.pdf",
          kind: "procedure",
          uploadedById: "u_priya",
          hoursAgo: 74,
          revision: "C",
        },
      ],
      completionNotes: "Trial parts within tolerance at Columbus and Monterrey.",
      reviewNote: "Approved; Brno trial folded into site rollout.",
    }),
    mkTask("EC-2417", {
      id: "ACT-3092",
      impactId: "IMP-241702",
      title: "Requalify leak test LT-44",
      description: "Run 30-piece leak test at 1.25× working pressure and update acceptance limits.",
      departmentId: "dept_quality",
      assigneeId: "u_tomas",
      dueInDays: -3,
      status: "approved",
      createdDaysAgo: 20,
      updatedHoursAgo: 60,
      evidence: [
        {
          name: "LT-44-requalification.pdf",
          kind: "inspection",
          uploadedById: "u_tomas",
          hoursAgo: 64,
        },
      ],
      completionNotes: "Zero leaks across 30 pieces at 1.25× pressure.",
      reviewNote: "Approved.",
    }),
    mkTask("EC-2417", {
      id: "ACT-3093",
      impactId: "IMP-241703",
      title: "Collect supplier PSW and first-article parts",
      description: "Supplier to submit PSW for M24 fitting and 5 first-article hose assemblies.",
      departmentId: "dept_supplier",
      assigneeId: "u_sana",
      dueInDays: 1,
      status: "blocked",
      createdDaysAgo: 19,
      updatedHoursAgo: 20,
      completionNotes:
        "Supplier confirmed tooling but has not returned the signed PSW. Escalated to category manager.",
    }),
    mkTask("EC-2417", {
      id: "ACT-3094",
      impactId: "IMP-241704",
      title: "Deploy line-side torque tooling at CMH",
      description: "Update torque tool preset and add M24 socket to the line-side kit.",
      departmentId: "dept_prod",
      assigneeId: "u_marcus",
      dueInDays: -1,
      status: "approved",
      createdDaysAgo: 18,
      updatedHoursAgo: 30,
      evidence: [
        {
          name: "CMH-line-side-checklist.pdf",
          kind: "note",
          uploadedById: "u_marcus",
          hoursAgo: 32,
        },
      ],
      reviewNote: "Verified on line 2.",
    }),
    mkTask("EC-2417", {
      id: "ACT-3095",
      impactId: "IMP-241704",
      title: "Deploy line-side torque tooling at MTY and BRQ",
      description: "Mirror the CMH deployment at the remaining two sites and confirm operator sign-off.",
      departmentId: "dept_prod",
      assigneeId: "u_marcus",
      dueInDays: 2,
      status: "in_progress",
      createdDaysAgo: 12,
      updatedHoursAgo: 12,
      completionNotes: "MTY complete. BRQ scheduled for the night shift.",
    }),
  ],
  documents: mkDocs([
    {
      name: "MAN-1180-revC-drawing.pdf",
      kind: "drawing",
      uploadedById: "u_daniel",
      daysAgo: 24,
      sizeLabel: "4.2 MB",
      revision: "C",
    },
    {
      name: "hose-supplier-change-notice.pdf",
      kind: "supplier",
      uploadedById: "u_hannah",
      daysAgo: 21,
      sizeLabel: "640 KB",
    },
    {
      name: "multi-site-rollout-plan.pdf",
      kind: "note",
      uploadedById: "u_maya",
      daysAgo: 14,
      sizeLabel: "1.1 MB",
    },
  ]),
  approvals: [
    mkApproval("EC-2417", {
      id: "APR-8701",
      type: "impact_validation",
      status: "approved",
      actorId: "u_maya",
      requestedDaysAgo: 21,
      decidedDaysAgo: 20,
    }),
    mkApproval("EC-2417", {
      id: "APR-8702",
      type: "department_signoff",
      departmentId: "dept_mfg",
      status: "approved",
      actorId: "u_priya",
      decidedDaysAgo: 6,
    }),
    mkApproval("EC-2417", {
      id: "APR-8703",
      type: "department_signoff",
      departmentId: "dept_quality",
      status: "approved",
      actorId: "u_tomas",
      decidedDaysAgo: 5,
    }),
    mkApproval("EC-2417", {
      id: "APR-8704",
      type: "department_signoff",
      departmentId: "dept_supplier",
      status: "pending",
      actorId: "u_sana",
      requestedDaysAgo: 5,
    }),
    mkApproval("EC-2417", {
      id: "APR-8705",
      type: "department_signoff",
      departmentId: "dept_prod",
      status: "pending",
      actorId: "u_marcus",
      requestedDaysAgo: 4,
    }),
  ],
  exceptions: [],
  events: mkEvents("EC-2417", [
    {
      type: "created",
      actorId: "u_daniel",
      summary: "Change request created",
      hoursAgo: 576,
    },
    {
      type: "impact_validated",
      actorId: "u_maya",
      summary: "Impact assessment validated",
      detail: "4 impacts confirmed across 3 sites",
      hoursAgo: 480,
    },
    {
      type: "task_approved",
      actorId: "u_maya",
      summary: "ACT-3092 approved",
      detail: "Leak test requalification",
      hoursAgo: 58,
    },
    {
      type: "task_updated",
      actorId: "u_sana",
      summary: "ACT-3093 marked blocked",
      detail: "Supplier PSW not returned",
      hoursAgo: 20,
    },
    {
      type: "task_updated",
      actorId: "u_marcus",
      summary: "MTY tooling deployment complete",
      detail: "BRQ scheduled for night shift",
      hoursAgo: 12,
    },
    {
      type: "approval_requested",
      actorId: "u_maya",
      summary: "Department sign-off requested",
      detail: "Supplier Quality and Production",
      hoursAgo: 96,
    },
  ]),
};

const change2416: Change = {
  id: "EC-2416",
  code: "EC-2416",
  title: "Qualify NSK as second source for spindle bearings",
  description:
    "Add NSK 6205-2RS as an approved second source for the spindle bearing to reduce single-source risk from SKF. Bearings are form-fit-function equivalent on paper but require quality and supplier qualification.",
  type: "supplier",
  changeClass: "minor",
  priority: "high",
  product: "RX-4 Rotary Actuator",
  productCode: "RX4-2200",
  component: "Spindle bearing",
  componentCode: "BRG-5520",
  previousRevision: "B",
  proposedRevision: "C",
  reason:
    "SKF lead time increased from 8 to 22 weeks. Dual sourcing protects the Q1 build plan.",
  status: "impact_validation",
  ownerId: "u_maya",
  initiatorId: "u_hannah",
  createdAt: daysAgo(8, 14),
  submittedAt: daysAgo(6, 9),
  targetDate: dateFromNow(21),
  sites: ["site_cmh"],
  impacts: [
    mkImpact("EC-2416", {
      no: 1,
      category: "quality",
      itemName: "Incoming inspection plan IQ-77",
      description:
        "Add NSK lot sampling, raceway finish check, and noise test criteria to incoming inspection.",
      source: "Quality plan · bearings",
      status: "confirmed",
      departmentId: "dept_quality",
      reviewerId: "u_tomas",
      origin: "suggested",
      confidence: "high",
    }),
    mkImpact("EC-2416", {
      no: 2,
      category: "manufacturing",
      itemName: "Press-fit assembly station",
      description:
        "Verify press-fit force window. NSK radial clearance differs by 2 µm at the upper tolerance band.",
      source: "Process FMEA · PF-12",
      status: "confirmed",
      departmentId: "dept_mfg",
      reviewerId: "u_priya",
      origin: "suggested",
      confidence: "medium",
    }),
    mkImpact("EC-2416", {
      no: 3,
      category: "procurement",
      itemName: "Dual-source purchasing terms",
      description:
        "Split the annual volume and revise the safety stock model to include NSK replenishment lead time.",
      source: "Procurement category plan",
      status: "proposed",
      departmentId: "dept_proc",
      reviewerId: "u_hannah",
    }),
    mkImpact("EC-2416", {
      no: 4,
      category: "production",
      itemName: "Trial build WO-9012",
      description:
        "Production plan may need a 40-unit trial build to validate bearing noise and preload before full release.",
      source: "Production planning note",
      status: "needs_info",
      departmentId: "dept_prod",
      reviewerId: "u_marcus",
      rationale: "Need quality to confirm whether a trial build is required by the control plan.",
      origin: "suggested",
      confidence: "low",
    }),
  ],
  tasks: [],
  documents: mkDocs([
    {
      name: "NSK-6205-2RS-datasheet.pdf",
      kind: "supplier",
      uploadedById: "u_hannah",
      daysAgo: 8,
      sizeLabel: "1.7 MB",
    },
    {
      name: "bearing-equivalence-assessment.pdf",
      kind: "note",
      uploadedById: "u_daniel",
      daysAgo: 7,
      sizeLabel: "920 KB",
    },
  ]),
  approvals: [],
  exceptions: [],
  events: mkEvents("EC-2416", [
    { type: "created", actorId: "u_hannah", summary: "Change request created", hoursAgo: 190 },
    { type: "submitted", actorId: "u_hannah", summary: "Submitted for impact assessment", hoursAgo: 150 },
    {
      type: "impact_added",
      actorId: "u_maya",
      summary: "2 suggested impacts added",
      detail: "Incoming inspection and press-fit station",
      hoursAgo: 120,
    },
    {
      type: "impact_validated",
      actorId: "u_tomas",
      summary: "Incoming inspection impact confirmed",
      hoursAgo: 48,
    },
    {
      type: "impact_validated",
      actorId: "u_priya",
      summary: "Press-fit station impact confirmed",
      hoursAgo: 30,
    },
    {
      type: "impact_reopened",
      actorId: "u_marcus",
      summary: "Trial build impact requires more information",
      detail: "Waiting on quality confirmation of control plan requirement",
      hoursAgo: 8,
    },
  ]),
};

const change2415: Change = {
  id: "EC-2415",
  code: "EC-2415",
  title: "Update powder coat specification to reduce gloss variation",
  description:
    "Consolidate two powder coat suppliers onto a single RAL 7016 matte specification with tighter gloss tolerance. Cosmetic-only change; no dimensional or structural impact.",
  type: "process",
  changeClass: "minor",
  priority: "medium",
  product: "RX-4 Rotary Actuator",
  productCode: "RX4-2200",
  component: "Housing finish",
  componentCode: "HSG-3302",
  previousRevision: "F",
  proposedRevision: "G",
  reason:
    "Customer complaints increased for gloss variation between suppliers. Single spec removes the supplier-to-supplier delta.",
  status: "awaiting_release",
  ownerId: "u_maya",
  initiatorId: "u_priya",
  createdAt: daysAgo(15, 9),
  submittedAt: daysAgo(13, 10),
  targetDate: dateFromNow(4),
  sites: ["site_cmh", "site_brq"],
  impacts: [
    mkImpact("EC-2415", {
      no: 1,
      category: "quality",
      itemName: "Cosmetic inspection standard CIS-12",
      description: "Gloss tolerance tightens from ±8 to ±4 GU at 60°.",
      source: "Customer complaint analysis",
      status: "confirmed",
      departmentId: "dept_quality",
      reviewerId: "u_tomas",
    }),
    mkImpact("EC-2415", {
      no: 2,
      category: "suppliers",
      itemName: "Two powder coat suppliers",
      description: "Both suppliers must confirm the consolidated RAL 7016 matte specification.",
      source: "Approved supplier list",
      status: "confirmed",
      departmentId: "dept_supplier",
      reviewerId: "u_sana",
    }),
    mkImpact("EC-2415", {
      no: 3,
      category: "production",
      itemName: "Paint line recipe",
      description: "Oven dwell time and film thickness recipe unchanged; verify first article.",
      source: "Paint line setup sheet",
      status: "confirmed",
      departmentId: "dept_prod",
      reviewerId: "u_marcus",
      requiresAction: false,
    }),
  ],
  tasks: [
    mkTask("EC-2415", {
      id: "ACT-3071",
      impactId: "IMP-241501",
      title: "Issue CIS-12 rev C",
      description: "Update gloss tolerance and add the 60° measurement method.",
      departmentId: "dept_quality",
      assigneeId: "u_tomas",
      dueInDays: -5,
      status: "approved",
      createdDaysAgo: 12,
      updatedHoursAgo: 90,
      evidence: [
        {
          name: "CIS-12-revC.pdf",
          kind: "inspection",
          uploadedById: "u_tomas",
          hoursAgo: 92,
          revision: "C",
        },
      ],
      completionNotes: "Issued and trained at both sites.",
      reviewNote: "Approved.",
    }),
    mkTask("EC-2415", {
      id: "ACT-3072",
      impactId: "IMP-241502",
      title: "Collect supplier confirmation letters",
      description: "Both coaters to confirm line capability against the tighter gloss band.",
      departmentId: "dept_supplier",
      assigneeId: "u_sana",
      dueInDays: -3,
      status: "approved",
      createdDaysAgo: 12,
      updatedHoursAgo: 70,
      evidence: [
        {
          name: "supplier-confirmations.pdf",
          kind: "supplier",
          uploadedById: "u_sana",
          hoursAgo: 74,
        },
      ],
      completionNotes: "Both suppliers confirmed capability with first-article coupons.",
      reviewNote: "Approved.",
    }),
    mkTask("EC-2415", {
      id: "ACT-3073",
      impactId: "IMP-241502",
      title: "Update supplier quality records",
      description: "Attach the new specification to both supplier records.",
      departmentId: "dept_supplier",
      assigneeId: "u_sana",
      dueInDays: -2,
      status: "approved",
      createdDaysAgo: 10,
      updatedHoursAgo: 60,
      evidence: [
        {
          name: "sqr-update-receipt.pdf",
          kind: "note",
          uploadedById: "u_sana",
          hoursAgo: 62,
        },
      ],
      reviewNote: "Records updated.",
    }),
  ],
  documents: mkDocs([
    {
      name: "powder-coat-spec-G.pdf",
      kind: "procedure",
      uploadedById: "u_priya",
      daysAgo: 15,
      sizeLabel: "740 KB",
      revision: "G",
    },
    {
      name: "gloss-complaint-summary.xlsx",
      kind: "note",
      uploadedById: "u_tomas",
      daysAgo: 14,
      sizeLabel: "310 KB",
    },
  ]),
  approvals: [
    mkApproval("EC-2415", {
      id: "APR-8601",
      type: "impact_validation",
      status: "approved",
      actorId: "u_maya",
      decidedDaysAgo: 11,
    }),
    mkApproval("EC-2415", {
      id: "APR-8602",
      type: "department_signoff",
      departmentId: "dept_quality",
      status: "approved",
      actorId: "u_tomas",
      decidedDaysAgo: 4,
    }),
    mkApproval("EC-2415", {
      id: "APR-8603",
      type: "department_signoff",
      departmentId: "dept_supplier",
      status: "approved",
      actorId: "u_sana",
      decidedDaysAgo: 3,
    }),
    mkApproval("EC-2415", {
      id: "APR-8604",
      type: "release",
      status: "pending",
      actorId: "u_jordan",
      requestedDaysAgo: 1,
    }),
  ],
  exceptions: [],
  events: mkEvents("EC-2415", [
    { type: "created", actorId: "u_priya", summary: "Change request created", hoursAgo: 360 },
    { type: "impact_validated", actorId: "u_maya", summary: "Impact assessment validated", hoursAgo: 264 },
    {
      type: "task_approved",
      actorId: "u_maya",
      summary: "ACT-3071 approved",
      detail: "CIS-12 rev C issued",
      hoursAgo: 84,
    },
    {
      type: "approval_requested",
      actorId: "u_maya",
      summary: "Release approval requested",
      detail: "Readiness review complete; 0 mandatory blockers",
      hoursAgo: 24,
    },
  ]),
};

const change2414: Change = {
  id: "EC-2414",
  code: "EC-2414",
  title: "Change valve body housing material from 6061-T6 to 7075-T6",
  description:
    "Proposed material upgrade for the KX-9 valve body to improve pressure-cycle fatigue margin. Requires assessment of machining, anodizing, and cost impact before a decision.",
  type: "material",
  changeClass: "major",
  priority: "critical",
  product: "KX-9 Valve Body",
  productCode: "KX9-4100",
  component: "Valve body housing",
  componentCode: "HSG-4110",
  previousRevision: "A",
  proposedRevision: "B",
  reason:
    "Field trial at 1.5× rated pressure showed 7075-T6 provides a 38% fatigue margin improvement.",
  status: "impact_assessment",
  ownerId: "u_maya",
  initiatorId: "u_daniel",
  createdAt: daysAgo(4, 11),
  submittedAt: daysAgo(2, 15),
  targetDate: dateFromNow(30),
  sites: ["site_cmh"],
  impacts: [
    mkImpact("EC-2414", {
      no: 1,
      category: "manufacturing",
      itemName: "5-axis machining program HSG-4110",
      description:
        "7075 machines faster but is more notch-sensitive. Feeds, speeds, and deburr notes need review.",
      source: "Suggested from material change · confidence 82%",
      status: "proposed",
      departmentId: "dept_mfg",
      origin: "suggested",
      confidence: "high",
    }),
    mkImpact("EC-2414", {
      no: 2,
      category: "quality",
      itemName: "Anodize acceptance spec AN-9",
      description:
        "7075 requires a different anodize bath and dye; hardness and corrosion criteria must be revalidated.",
      source: "Suggested from material spec - confidence 76%",
      status: "proposed",
      departmentId: "dept_quality",
      origin: "suggested",
      confidence: "high",
    }),
    mkImpact("EC-2414", {
      no: 3,
      category: "procurement",
      itemName: "6061-T6 bar stock contract",
      description:
        "Open PO for 2.4 t of 6061-T6. 7075 costs 2.8× and has a 14-week mill lead time.",
      source: "Suggested from open POs - confidence 91%",
      status: "under_review",
      departmentId: "dept_proc",
      reviewerId: "u_hannah",
      origin: "suggested",
      confidence: "high",
    }),
    mkImpact("EC-2414", {
      no: 4,
      category: "suppliers",
      itemName: "Anodizing supplier qualification",
      description:
        "Current anodizer is not qualified for 7075. Alternative supplier required.",
      source: "Suggested from supplier capability match - confidence 64%",
      status: "proposed",
      departmentId: "dept_supplier",
      origin: "suggested",
      confidence: "medium",
    }),
  ],
  tasks: [],
  documents: mkDocs([
    {
      name: "EC-2414-material-proposal.pdf",
      kind: "note",
      uploadedById: "u_daniel",
      daysAgo: 4,
      sizeLabel: "1.4 MB",
    },
    {
      name: "7075-fatigue-trial-results.xlsx",
      kind: "note",
      uploadedById: "u_daniel",
      daysAgo: 3,
      sizeLabel: "780 KB",
    },
  ]),
  approvals: [],
  exceptions: [],
  events: mkEvents("EC-2414", [
    { type: "created", actorId: "u_daniel", summary: "Change request created", hoursAgo: 98 },
    { type: "submitted", actorId: "u_daniel", summary: "Submitted for impact assessment", hoursAgo: 42 },
    { type: "impact_added", actorId: "u_maya", summary: "4 suggested impacts added for review", hoursAgo: 40 },
    { type: "impact_reopened", actorId: "u_hannah", summary: "Material contract impact moved to under review", hoursAgo: 20 },
  ]),
};

const change2412: Change = {
  id: "EC-2412",
  code: "EC-2412",
  title: "Revise actuator nameplate and label artwork",
  description:
    "Update the nameplate label to include the new UKCA marking and revised serial format. Applies to all units shipping after 15 December.",
  type: "documentation",
  changeClass: "minor",
  priority: "low",
  product: "RX-4 Rotary Actuator",
  productCode: "RX4-2200",
  component: "Nameplate label",
  componentCode: "LBL-2201",
  previousRevision: "E",
  proposedRevision: "F",
  reason: "Regulatory update and distributor request for a scannable serial QR code.",
  status: "implementing",
  ownerId: "u_maya",
  initiatorId: "u_daniel",
  createdAt: daysAgo(19, 9),
  submittedAt: daysAgo(18, 9),
  targetDate: dateFromNow(-1),
  sites: ["site_cmh", "site_mty", "site_brq"],
  impacts: [
    mkImpact("EC-2412", {
      no: 1,
      category: "manufacturing",
      itemName: "Label print template LBL-2201",
      description: "Add UKCA mark and QR code; adjust serial field width.",
      source: "Label template register",
      status: "confirmed",
      departmentId: "dept_mfg",
      reviewerId: "u_priya",
    }),
    mkImpact("EC-2412", {
      no: 2,
      category: "production",
      itemName: "Line-side label printers",
      description: "Printer firmware update required at all sites for the QR format.",
      source: "IT / OT asset register",
      status: "confirmed",
      departmentId: "dept_prod",
      reviewerId: "u_marcus",
    }),
    mkImpact("EC-2412", {
      no: 3,
      category: "procurement",
      itemName: "Pre-printed label stock",
      description: "2,000 pre-printed labels in stock become obsolete at rev F.",
      source: "Inventory report",
      status: "confirmed",
      departmentId: "dept_proc",
      reviewerId: "u_hannah",
    }),
  ],
  tasks: [
    mkTask("EC-2412", {
      id: "ACT-3051",
      impactId: "IMP-241201",
      title: "Release label template rev F",
      description: "Update template with UKCA and serial QR; verify 1D/2D scan.",
      departmentId: "dept_mfg",
      assigneeId: "u_priya",
      dueInDays: -6,
      status: "approved",
      createdDaysAgo: 16,
      updatedHoursAgo: 150,
      evidence: [
        {
          name: "LBL-2201-revF.pdf",
          kind: "drawing",
          uploadedById: "u_priya",
          hoursAgo: 152,
          revision: "F",
        },
      ],
      reviewNote: "Approved; scan verified.",
    }),
    mkTask("EC-2412", {
      id: "ACT-3052",
      impactId: "IMP-241202",
      title: "Update printer firmware at three sites",
      description: "Coordinate with OT to push firmware and validate a test label at each site.",
      departmentId: "dept_prod",
      assigneeId: "u_marcus",
      dueInDays: -2,
      status: "approved",
      createdDaysAgo: 15,
      updatedHoursAgo: 60,
      evidence: [
        {
          name: "printer-firmware-rollout.pdf",
          kind: "note",
          uploadedById: "u_marcus",
          hoursAgo: 62,
        },
      ],
      reviewNote: "All sites verified.",
    }),
    mkTask("EC-2412", {
      id: "ACT-3053",
      impactId: "IMP-241203",
      title: "Disposition obsolete pre-printed labels",
      description: "Scrap 2,000 rev E labels and record the disposition in inventory.",
      departmentId: "dept_proc",
      assigneeId: "u_hannah",
      dueInDays: 2,
      status: "in_progress",
      createdDaysAgo: 15,
      updatedHoursAgo: 20,
      completionNotes: "Scrap order raised; awaiting warehouse confirmation.",
    }),
  ],
  documents: mkDocs([
    {
      name: "LBL-2201-revF.pdf",
      kind: "drawing",
      uploadedById: "u_priya",
      daysAgo: 16,
      sizeLabel: "420 KB",
      revision: "F",
    },
    {
      name: "UKCA-declaration.pdf",
      kind: "note",
      uploadedById: "u_daniel",
      daysAgo: 19,
      sizeLabel: "260 KB",
    },
  ]),
  approvals: [
    mkApproval("EC-2412", {
      id: "APR-8401",
      type: "impact_validation",
      status: "approved",
      actorId: "u_maya",
      decidedDaysAgo: 16,
    }),
    mkApproval("EC-2412", {
      id: "APR-8402",
      type: "department_signoff",
      departmentId: "dept_mfg",
      status: "approved",
      actorId: "u_priya",
      decidedDaysAgo: 7,
    }),
    mkApproval("EC-2412", {
      id: "APR-8403",
      type: "department_signoff",
      departmentId: "dept_prod",
      status: "approved",
      actorId: "u_marcus",
      decidedDaysAgo: 6,
    }),
    mkApproval("EC-2412", {
      id: "APR-8404",
      type: "department_signoff",
      departmentId: "dept_proc",
      status: "approved",
      actorId: "u_hannah",
      decidedDaysAgo: 5,
    }),
    mkApproval("EC-2412", {
      id: "APR-8405",
      type: "release",
      status: "approved",
      actorId: "u_jordan",
      requestedDaysAgo: 4,
      decidedDaysAgo: 4,
      note: "Released for implementation. Label stock disposition remains open and is tracked.",
    }),
  ],
  exceptions: [],
  events: mkEvents("EC-2412", [
    { type: "created", actorId: "u_daniel", summary: "Change request created", hoursAgo: 456 },
    { type: "impact_validated", actorId: "u_maya", summary: "Impact assessment validated", hoursAgo: 384 },
    { type: "task_approved", actorId: "u_maya", summary: "ACT-3051 approved", hoursAgo: 150 },
    {
      type: "released",
      actorId: "u_jordan",
      summary: "Change released for implementation",
      detail: "Release approval APR-8405",
      hoursAgo: 96,
    },
    { type: "task_approved", actorId: "u_maya", summary: "ACT-3052 approved", hoursAgo: 60 },
  ]),
};

const change2409: Change = {
  id: "EC-2409",
  code: "EC-2409",
  title: "Correct fastener torque specification on end cap",
  description:
    "Correct the end cap fastener torque from 18 Nm to 22 Nm to match the validated joint analysis. Documentation-only change with no physical part impact.",
  type: "documentation",
  changeClass: "minor",
  priority: "medium",
  product: "RX-4 Rotary Actuator",
  productCode: "RX4-2200",
  component: "End cap assembly",
  componentCode: "CAP-2210",
  previousRevision: "D",
  proposedRevision: "E",
  reason:
    "Joint analysis showed the published torque was below the minimum for the specified thread locker.",
  status: "closed",
  ownerId: "u_maya",
  initiatorId: "u_daniel",
  createdAt: daysAgo(38, 9),
  submittedAt: daysAgo(37, 9),
  targetDate: dateFromNow(-24),
  sites: ["site_cmh"],
  impacts: [
    mkImpact("EC-2409", {
      no: 1,
      category: "manufacturing",
      itemName: "Assembly instruction AW-1102",
      description: "Torque table corrected from 18 Nm to 22 Nm.",
      source: "Joint analysis JA-77",
      status: "confirmed",
      departmentId: "dept_mfg",
      reviewerId: "u_priya",
    }),
    mkImpact("EC-2409", {
      no: 2,
      category: "quality",
      itemName: "Torque audit checklist",
      description: "Audit limit updated.",
      source: "Control plan",
      status: "confirmed",
      departmentId: "dept_quality",
      reviewerId: "u_tomas",
    }),
  ],
  tasks: [
    mkTask("EC-2409", {
      id: "ACT-2991",
      impactId: "IMP-240901",
      title: "Issue AW-1102 rev E",
      description: "Correct torque table and re-issue instruction.",
      departmentId: "dept_mfg",
      assigneeId: "u_priya",
      dueInDays: -30,
      status: "approved",
      createdDaysAgo: 36,
      updatedHoursAgo: 800,
      evidence: [
        {
          name: "AW-1102-revE.pdf",
          kind: "procedure",
          uploadedById: "u_priya",
          hoursAgo: 810,
          revision: "E",
        },
      ],
      reviewNote: "Approved.",
    }),
    mkTask("EC-2409", {
      id: "ACT-2992",
      impactId: "IMP-240902",
      title: "Update torque audit checklist",
      description: "Align audit acceptance limit with rev E.",
      departmentId: "dept_quality",
      assigneeId: "u_tomas",
      dueInDays: -27,
      status: "approved",
      createdDaysAgo: 36,
      updatedHoursAgo: 700,
      evidence: [
        {
          name: "torque-audit-update.pdf",
          kind: "note",
          uploadedById: "u_tomas",
          hoursAgo: 710,
        },
      ],
      reviewNote: "Approved.",
    }),
  ],
  documents: mkDocs([
    {
      name: "AW-1102-revE.pdf",
      kind: "procedure",
      uploadedById: "u_priya",
      daysAgo: 30,
      sizeLabel: "880 KB",
      revision: "E",
    },
  ]),
  approvals: [
    mkApproval("EC-2409", {
      id: "APR-8101",
      type: "impact_validation",
      status: "approved",
      actorId: "u_maya",
      decidedDaysAgo: 35,
    }),
    mkApproval("EC-2409", {
      id: "APR-8102",
      type: "department_signoff",
      departmentId: "dept_mfg",
      status: "approved",
      actorId: "u_priya",
      decidedDaysAgo: 26,
    }),
    mkApproval("EC-2409", {
      id: "APR-8103",
      type: "department_signoff",
      departmentId: "dept_quality",
      status: "approved",
      actorId: "u_tomas",
      decidedDaysAgo: 25,
    }),
    mkApproval("EC-2409", {
      id: "APR-8104",
      type: "release",
      status: "approved",
      actorId: "u_jordan",
      requestedDaysAgo: 24,
      decidedDaysAgo: 24,
    }),
    mkApproval("EC-2409", {
      id: "APR-8105",
      type: "closure",
      status: "approved",
      actorId: "u_maya",
      requestedDaysAgo: 21,
      decidedDaysAgo: 21,
      note: "All actions approved and verified on line.",
    }),
  ],
  exceptions: [],
  events: mkEvents("EC-2409", [
    { type: "created", actorId: "u_daniel", summary: "Change request created", hoursAgo: 900 },
    { type: "impact_validated", actorId: "u_maya", summary: "Impact assessment validated", hoursAgo: 840 },
    { type: "task_approved", actorId: "u_maya", summary: "ACT-2991 approved", hoursAgo: 810 },
    { type: "task_approved", actorId: "u_maya", summary: "ACT-2992 approved", hoursAgo: 706 },
    { type: "released", actorId: "u_jordan", summary: "Change released", hoursAgo: 570 },
    { type: "implemented", actorId: "u_priya", summary: "Implementation verified", detail: "All lines running rev E", hoursAgo: 520 },
    { type: "closed", actorId: "u_maya", summary: "Change closed", detail: "Audit history preserved", hoursAgo: 500 },
  ]),
  closedAt: daysAgo(21),
};

const change2407: Change = {
  id: "EC-2407",
  code: "EC-2407",
  title: "Redesign motor mounting plate for cost reduction",
  description:
    "Proposed redesign of the motor mounting plate to remove two machining operations and reduce per-unit cost by 11%.",
  type: "design",
  changeClass: "major",
  priority: "low",
  product: "RX-4 Rotary Actuator",
  productCode: "RX4-2200",
  component: "Motor mounting plate",
  componentCode: "PLT-2205",
  previousRevision: "B",
  proposedRevision: "C",
  reason: "Cost reduction initiative from the Monterrey plant.",
  status: "rejected",
  ownerId: "u_maya",
  initiatorId: "u_daniel",
  createdAt: daysAgo(45, 9),
  submittedAt: daysAgo(44, 9),
  targetDate: dateFromNow(30),
  sites: ["site_mty"],
  impacts: [],
  tasks: [],
  documents: mkDocs([
    {
      name: "PLT-2205-cost-study.pdf",
      kind: "note",
      uploadedById: "u_daniel",
      daysAgo: 45,
      sizeLabel: "1.1 MB",
    },
  ]),
  approvals: [],
  exceptions: [],
  events: mkEvents("EC-2407", [
    { type: "created", actorId: "u_daniel", summary: "Change request created", hoursAgo: 1080 },
    { type: "submitted", actorId: "u_daniel", summary: "Submitted for impact assessment", hoursAgo: 1056 },
    {
      type: "rejected",
      actorId: "u_maya",
      summary: "Change rejected",
      detail: "Superseded by EC-2418 bracket redesign; plate change deferred to Q2.",
      hoursAgo: 980,
    },
  ]),
  decisionNote:
    "Rejected — superseded by the EC-2418 bracket redesign. The cost case does not survive the new bracket interface. Re-propose after Q2 tooling review.",
};

const change2419: Change = {
  id: "EC-2419",
  code: "EC-2419",
  title: "Change seal durometer from 70A to 80A",
  description:
    "Draft proposal to increase the shaft seal durometer for improved chemical resistance in washdown environments. Impact assessment not yet started.",
  type: "material",
  changeClass: "minor",
  priority: "medium",
  product: "KX-9 Valve Body",
  productCode: "KX9-4100",
  component: "Shaft seal",
  componentCode: "SEAL-1188",
  previousRevision: "A",
  proposedRevision: "B",
  reason: "Two customer washdown evaluations noted seal swelling after 6 months.",
  status: "draft",
  ownerId: "u_maya",
  initiatorId: "u_daniel",
  createdAt: daysAgo(1, 15),
  targetDate: dateFromNow(28),
  sites: ["site_cmh"],
  impacts: [],
  tasks: [],
  documents: [],
  approvals: [],
  exceptions: [],
  events: mkEvents("EC-2419", [
    {
      type: "created",
      actorId: "u_daniel",
      summary: "Draft change created",
      detail: "Seal durometer 70A → 80A",
      hoursAgo: 18,
    },
  ]),
};

const changes: Change[] = [
  change2418,
  change2417,
  change2416,
  change2415,
  change2414,
  change2412,
  change2409,
  change2407,
  change2419,
];

const notifications: Notification[] = [
  {
    id: "NTF-1",
    recipientId: "u_maya",
    type: "overdue",
    title: "Quality review is 2 days overdue",
    body: "ACT-3102 · QIP-208 was submitted by Tomás Ferreira and is waiting for your review.",
    changeId: "EC-2418",
    at: hoursAgo(2),
    read: false,
    tone: "critical",
  },
  {
    id: "NTF-2",
    recipientId: "u_maya",
    type: "blocked",
    title: "Supplier impact has no action",
    body: "Apex Castings PPAP is confirmed but has no implementation action on EC-2418.",
    changeId: "EC-2418",
    at: hoursAgo(5),
    read: false,
    tone: "critical",
  },
  {
    id: "NTF-3",
    recipientId: "u_maya",
    type: "ready",
    title: "EC-2415 is ready for release",
    body: "All mandatory gates pass. Release approval was requested 24 hours ago.",
    changeId: "EC-2415",
    at: hoursAgo(22),
    read: false,
    tone: "good",
  },
  {
    id: "NTF-4",
    recipientId: "u_maya",
    type: "decision",
    title: "Release approved for EC-2412",
    body: "Jordan Pike approved release. Label stock disposition is still in progress.",
    changeId: "EC-2412",
    at: hoursAgo(96),
    read: true,
    tone: "neutral",
  },
  {
    id: "NTF-5",
    recipientId: "u_maya",
    type: "review",
    title: "Trial build impact needs information",
    body: "Marcus Bell requested more information on the EC-2416 production impact.",
    changeId: "EC-2416",
    at: hoursAgo(8),
    read: false,
    tone: "warn",
  },
  {
    id: "NTF-6",
    recipientId: "u_priya",
    type: "assignment",
    title: "New action assigned",
    body: "Update assembly work instruction AW-1142 is due in 3 days.",
    changeId: "EC-2418",
    at: hoursAgo(9),
    read: false,
    tone: "neutral",
  },
  {
    id: "NTF-7",
    recipientId: "u_priya",
    type: "overdue",
    title: "Fixture review not started",
    body: "Weld fixture FXT-22 requires a decision before EC-2418 can proceed.",
    changeId: "EC-2418",
    at: hoursAgo(30),
    read: false,
    tone: "warn",
  },
  {
    id: "NTF-8",
    recipientId: "u_marcus",
    type: "decision",
    title: "Release approval requested",
    body: "EC-2415 powder coat specification is ready for your decision.",
    changeId: "EC-2415",
    at: hoursAgo(24),
    read: false,
    tone: "neutral",
  },
  {
    id: "NTF-9",
    recipientId: "u_tomas",
    type: "review",
    title: "CMM program submitted for approval",
    body: "QIP-208 rev 4 is awaiting change manager review.",
    changeId: "EC-2418",
    at: hoursAgo(26),
    read: true,
    tone: "neutral",
  },
  {
    id: "NTF-10",
    recipientId: "u_jordan",
    type: "decision",
    title: "Release approval pending",
    body: "EC-2415 is ready. Verification completed by Maya Okafor.",
    changeId: "EC-2415",
    at: hoursAgo(24),
    read: false,
    tone: "good",
  },
];

export function createSeedState(): DemoState {
  return {
    org,
    users,
    departments,
    changes,
    notifications,
    currentUserId: "u_maya",
    toasts: [],
    signedOut: false,
  };
}
