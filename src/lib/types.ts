export type Role =
  | "change_manager"
  | "engineer"
  | "manufacturing"
  | "quality"
  | "procurement"
  | "production"
  | "admin";

export type DepartmentId =
  | "dept_eng"
  | "dept_mfg"
  | "dept_quality"
  | "dept_proc"
  | "dept_prod"
  | "dept_supplier";

export interface Department {
  id: DepartmentId;
  name: string;
  short: string;
  leadId: string;
  tone: string;
}

export interface User {
  id: string;
  name: string;
  email: string;
  title: string;
  role: Role;
  departmentId: DepartmentId;
  initials: string;
  tone: string;
}

export type Priority = "low" | "medium" | "high" | "critical";

export type ChangeClass = "major" | "minor";

export type ChangeStatus =
  | "draft"
  | "submitted"
  | "impact_assessment"
  | "impact_validation"
  | "awaiting_implementation"
  | "under_readiness"
  | "awaiting_release"
  | "released"
  | "implementing"
  | "implemented"
  | "closed"
  | "rejected"
  | "cancelled";

export type ImpactCategory =
  | "manufacturing"
  | "materials"
  | "quality"
  | "procurement"
  | "production"
  | "suppliers";

export type ImpactStatus =
  | "proposed"
  | "under_review"
  | "confirmed"
  | "rejected"
  | "needs_info";

export interface Impact {
  id: string;
  category: ImpactCategory;
  itemName: string;
  description: string;
  source: string;
  status: ImpactStatus;
  departmentId: DepartmentId;
  reviewerId?: string;
  requiresAction: boolean;
  rationale?: string;
  origin: "manual" | "suggested";
  confidence?: "high" | "medium" | "low";
  referencedDocument?: string;
}

export type TaskStatus =
  | "not_started"
  | "in_progress"
  | "blocked"
  | "submitted"
  | "changes_requested"
  | "approved"
  | "cancelled";

export type ApprovalStatus = "pending" | "approved" | "rejected";

export interface Evidence {
  id: string;
  name: string;
  kind: "drawing" | "procedure" | "inspection" | "supplier" | "note" | "other";
  uploadedById: string;
  uploadedAt: string;
  sizeLabel: string;
  revision?: string;
}

export interface ImplementationTask {
  id: string;
  changeId: string;
  impactId: string;
  title: string;
  description: string;
  departmentId: DepartmentId;
  assigneeId?: string;
  reviewerId?: string;
  priority: Priority;
  dueDate: string;
  status: TaskStatus;
  evidenceRequired: boolean;
  evidence: Evidence[];
  completionNotes?: string;
  reviewNote?: string;
  createdAt: string;
  updatedAt: string;
  submittedAt?: string;
  approvedAt?: string;
}

export interface ChangeDocument {
  id: string;
  name: string;
  kind: Evidence["kind"];
  revision?: string;
  uploadedById: string;
  uploadedAt: string;
  sizeLabel: string;
  externalRef?: string;
}

export interface Approval {
  id: string;
  changeId: string;
  type: "impact_validation" | "department_signoff" | "release" | "closure";
  departmentId?: DepartmentId;
  status: ApprovalStatus;
  actorId: string;
  requestedById: string;
  requestedAt: string;
  decidedAt?: string;
  note?: string;
}

export type ChangeEventType =
  | "created"
  | "submitted"
  | "impact_added"
  | "impact_validated"
  | "impact_rejected"
  | "impact_reopened"
  | "task_created"
  | "task_assigned"
  | "task_updated"
  | "task_submitted"
  | "task_approved"
  | "task_changes_requested"
  | "evidence_added"
  | "approval_requested"
  | "approval_approved"
  | "approval_rejected"
  | "exception_authorized"
  | "released"
  | "implemented"
  | "closed"
  | "rejected"
  | "returned"
  | "document_added";

export interface ChangeEvent {
  id: string;
  changeId: string;
  type: ChangeEventType;
  actorId: string;
  at: string;
  summary: string;
  detail?: string;
}

export interface ReadinessException {
  id: string;
  changeId: string;
  gateKey: string;
  reason: string;
  scope: string;
  authorizedById: string;
  createdAt: string;
}

export interface Change {
  id: string;
  code: string;
  title: string;
  description: string;
  type: "design" | "material" | "process" | "supplier" | "documentation";
  changeClass: ChangeClass;
  priority: Priority;
  product: string;
  productCode: string;
  component: string;
  componentCode: string;
  previousRevision: string;
  proposedRevision: string;
  reason: string;
  status: ChangeStatus;
  ownerId: string;
  initiatorId: string;
  createdAt: string;
  submittedAt?: string;
  targetDate: string;
  sites: string[];
  impacts: Impact[];
  tasks: ImplementationTask[];
  documents: ChangeDocument[];
  approvals: Approval[];
  exceptions: ReadinessException[];
  events: ChangeEvent[];
  closedAt?: string;
  decisionNote?: string;
}

export interface ProductionSite {
  id: string;
  name: string;
  code: string;
  country: string;
}

export interface Policy {
  requireDepartmentSignoff: boolean;
  requireEvidence: boolean;
  overdueBlocksRelease: boolean;
  allowExceptions: boolean;
  requireImpactValidation: boolean;
}

export interface Organization {
  id: string;
  name: string;
  descriptor: string;
  sites: ProductionSite[];
  policy: Policy;
}

export interface Notification {
  id: string;
  recipientId: string;
  type:
    | "assignment"
    | "overdue"
    | "review"
    | "blocked"
    | "ready"
    | "decision"
    | "mention";
  title: string;
  body: string;
  changeId?: string;
  at: string;
  read: boolean;
  tone: "neutral" | "warn" | "critical" | "good";
}

export type ToastTone = "neutral" | "good" | "warn" | "critical";

export interface Toast {
  id: string;
  title: string;
  description?: string;
  tone: ToastTone;
}

export interface DemoState {
  org: Organization;
  users: User[];
  departments: Department[];
  changes: Change[];
  notifications: Notification[];
  currentUserId: string;
  toasts: Toast[];
  signedOut: boolean;
}

export interface GateBlocker {
  label: string;
  meta?: string;
  taskId?: string;
  impactId?: string;
  approvalId?: string;
}

export type GateKey =
  | "impact_validation"
  | "impact_coverage"
  | "ownership"
  | "evidence"
  | "task_completion"
  | "department_signoff"
  | "deadlines";

export interface ReadinessGate {
  key: GateKey;
  label: string;
  description: string;
  passed: boolean;
  required: boolean;
  waivedBy?: ReadinessException;
  blockers: GateBlocker[];
  total: number;
  done: number;
}

export interface Readiness {
  state: "ready" | "at_risk" | "blocked";
  label: string;
  gates: ReadinessGate[];
  blockerCount: number;
  mandatoryBlockers: number;
  hasExceptions: boolean;
  summary: string;
}

export const ROLE_LABEL: Record<Role, string> = {
  change_manager: "Change manager",
  engineer: "Design engineer",
  manufacturing: "Manufacturing engineer",
  quality: "Quality engineer",
  procurement: "Procurement specialist",
  production: "Production manager",
  admin: "Workspace admin",
};

export const STATUS_LABEL: Record<ChangeStatus, string> = {
  draft: "Draft",
  submitted: "Submitted",
  impact_assessment: "Impact assessment",
  impact_validation: "Impact validation",
  awaiting_implementation: "Awaiting implementation",
  under_readiness: "Readiness review",
  awaiting_release: "Release approval",
  released: "Released",
  implementing: "Implementation in progress",
  implemented: "Implemented",
  closed: "Closed",
  rejected: "Rejected",
  cancelled: "Cancelled",
};

export const IMPACT_LABEL: Record<ImpactStatus, string> = {
  proposed: "Proposed",
  under_review: "Under review",
  confirmed: "Confirmed",
  rejected: "Rejected",
  needs_info: "Information requested",
};

export const CATEGORY_LABEL: Record<ImpactCategory, string> = {
  manufacturing: "Manufacturing",
  materials: "Materials",
  quality: "Quality",
  procurement: "Procurement",
  production: "Production",
  suppliers: "Suppliers",
};

export const CATEGORY_SHORT: Record<ImpactCategory, string> = {
  manufacturing: "MFG",
  materials: "MAT",
  quality: "QLT",
  procurement: "PRC",
  production: "PRD",
  suppliers: "SUP",
};

export const TASK_LABEL: Record<TaskStatus, string> = {
  not_started: "Not started",
  in_progress: "In progress",
  blocked: "Blocked",
  submitted: "Submitted for review",
  changes_requested: "Revision requested",
  approved: "Approved",
  cancelled: "Cancelled",
};

export const CHANGE_CLASS_LABEL: Record<ChangeClass, string> = {
  major: "Major",
  minor: "Minor",
};

export const PRIORITY_LABEL: Record<Priority, string> = {
  low: "Low",
  medium: "Medium",
  high: "High",
  critical: "Critical",
};

export const CHANGE_STAGES = [
  { key: "submitted", label: "Submitted", statuses: ["submitted", "draft"] },
  {
    key: "impact",
    label: "Impact",
    statuses: ["impact_assessment", "impact_validation"],
  },
  {
    key: "actions",
    label: "Actions",
    statuses: ["awaiting_implementation"],
  },
  {
    key: "readiness",
    label: "Readiness",
    statuses: ["under_readiness", "awaiting_release"],
  },
  {
    key: "released",
    label: "Released",
    statuses: ["released", "implementing"],
  },
  {
    key: "implemented",
    label: "Implemented",
    statuses: ["implemented", "closed"],
  },
] as const;

export function stageIndex(status: ChangeStatus): number {
  const i = CHANGE_STAGES.findIndex((s) =>
    (s.statuses as readonly string[]).includes(status),
  );
  return i < 0 ? 0 : i;
}
