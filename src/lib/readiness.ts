import type {
  Change,
  GateBlocker,
  Policy,
  Readiness,
  ReadinessGate,
  ReadinessException,
  TaskStatus,
  ImplementationTask,
  Department,
} from "./types";

export const GATE_ORDER = [
  "impact_validation",
  "impact_coverage",
  "task_completion",
  "evidence",
  "ownership",
  "department_signoff",
  "deadlines",
] as const;

const unresolvedImpacts = (c: Change) =>
  c.impacts.filter((i) =>
    ["proposed", "under_review", "needs_info"].includes(i.status),
  );

const activeTasks = (c: Change) =>
  c.tasks.filter((t) => t.status !== "cancelled");

const isOverdue = (task: ImplementationTask) =>
  task.status !== "approved" && new Date(task.dueDate).getTime() < Date.now();

export function computeReadiness(
  change: Change,
  policy: Policy,
  departments: Department[],
): Readiness {
  const deptName = (id: string) =>
    departments.find((d) => d.id === id)?.name ?? "Unassigned";

  const gates: ReadinessGate[] = [];

  // 1. Every impact resolved — a missing assessment is never a pass.
  const pending = unresolvedImpacts(change);
  const validationBlockers: GateBlocker[] = pending.map((i) => ({
    label: i.itemName,
    meta: `Impact is ${i.status.replace("_", " ")}`,
    impactId: i.id,
  }));
  if (change.impacts.length === 0) {
    validationBlockers.push({
      label: "No impact assessment recorded",
      meta: "An empty assessment is not evidence of no impact",
    });
  }
  gates.push({
    key: "impact_validation",
    label: "Impact assessment validated",
    description:
      "Every identified impact is confirmed or rejected with a recorded rationale before downstream work is trusted.",
    passed: validationBlockers.length === 0,
    required: policy.requireImpactValidation,
    blockers: validationBlockers,
    total: change.impacts.length,
    done: change.impacts.length - pending.length,
  });

  // 2. Every confirmed impact that requires action has an action.
  const actionable = change.impacts.filter(
    (i) => i.status === "confirmed" && i.requiresAction,
  );
  const uncovered = actionable.filter(
    (i) => !change.tasks.some((t) => t.impactId === i.id && t.status !== "cancelled"),
  );
  gates.push({
    key: "impact_coverage",
    label: "Confirmed impacts have actions",
    description:
      "Each confirmed impact marked as requiring action is connected to at least one implementation action.",
    passed: uncovered.length === 0,
    required: true,
    blockers: uncovered.map((i) => ({
      label: i.itemName,
      meta: `Confirmed · ${deptName(i.departmentId)} · no action created`,
      impactId: i.id,
    })),
    total: actionable.length,
    done: actionable.length - uncovered.length,
  });

  // 3. Every action owned.
  const unowned = activeTasks(change).filter((t) => !t.assigneeId);
  gates.push({
    key: "ownership",
    label: "Every action has an owner",
    description:
      "Work without a named assignee has no accountable person and cannot be verified.",
    passed: unowned.length === 0,
    required: true,
    blockers: unowned.map((t) => ({
      label: t.title,
      meta: `${deptName(t.departmentId)} · no assignee`,
      taskId: t.id,
    })),
    total: activeTasks(change).length,
    done: activeTasks(change).length - unowned.length,
  });

  // 4. Evidence where required.
  const evidenceTasks = activeTasks(change);
  const missingEvidence = evidenceTasks.filter(
    (t) => (t.evidenceRequired || policy.requireEvidence) && t.evidence.length === 0,
  );
  gates.push({
    key: "evidence",
    label: "Required evidence attached",
    description:
      "Completion claims are backed by revised documents, inspection results, or supplier confirmation.",
    passed: missingEvidence.length === 0,
    required: policy.requireEvidence,
    blockers: missingEvidence.map((t) => ({
      label: t.title,
      meta: `${deptName(t.departmentId)} · evidence required`,
      taskId: t.id,
    })),
    total: evidenceTasks.length,
    done: evidenceTasks.length - missingEvidence.length,
  });

  // 5. Actions completed AND approved.
  const notApproved = activeTasks(change).filter((t) => t.status !== "approved");
  const completionBlockers: GateBlocker[] = notApproved.map((t) => ({
    label: t.title,
    meta: `${deptName(t.departmentId)} · ${taskStatusLabel(t.status)}`,
    taskId: t.id,
  }));
  if (change.tasks.length === 0) {
    completionBlockers.push({
      label: "No implementation actions recorded",
      meta: "A change cannot be production-ready without tracked actions",
    });
  }
  gates.push({
    key: "task_completion",
    label: "Actions completed and approved",
    description:
      "Each action must be reviewed and approved by its reviewer.",
    passed: completionBlockers.length === 0,
    required: true,
    blockers: completionBlockers,
    total: activeTasks(change).length,
    done: activeTasks(change).filter((t) => t.status === "approved").length,
  });

  // 6. Department sign-off.
  const affectedDepartments = Array.from(
    new Set([
      ...change.impacts
        .filter((i) => i.status === "confirmed")
        .map((i) => i.departmentId),
      ...activeTasks(change).map((t) => t.departmentId),
    ]),
  );
  const signoffBlockers: GateBlocker[] = [];
  if (policy.requireDepartmentSignoff) {
    for (const dept of affectedDepartments) {
      const approval = change.approvals.find(
        (a) => a.type === "department_signoff" && a.departmentId === dept,
      );
      if (!approval) {
        signoffBlockers.push({
          label: deptName(dept),
          meta: "No sign-off requested",
        });
      } else if (approval.status !== "approved") {
        signoffBlockers.push({
          label: deptName(dept),
          meta: approval.status === "pending" ? "Sign-off pending" : "Sign-off rejected",
          approvalId: approval.id,
        });
      }
    }
  }
  gates.push({
    key: "department_signoff",
    label: "Affected departments signed off",
    description:
      "Each department with confirmed impact confirms its implementation is complete and reviewed.",
    passed: signoffBlockers.length === 0,
    required: policy.requireDepartmentSignoff,
    blockers: signoffBlockers,
    total: affectedDepartments.length,
    done: affectedDepartments.length - signoffBlockers.length,
  });

  // 7. Deadlines.
  const overdue = activeTasks(change).filter(isOverdue);
  gates.push({
    key: "deadlines",
    label: "No overdue mandatory actions",
    description:
      "Overdue work does not automatically block release, but it flags delivery risk and requires attention.",
    passed: overdue.length === 0,
    required: policy.overdueBlocksRelease,
    blockers: overdue.map((t) => ({
      label: t.title,
      meta: `Due ${new Date(t.dueDate).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
      })}`,
      taskId: t.id,
    })),
    total: activeTasks(change).length,
    done: activeTasks(change).length - overdue.length,
  });

  // Apply authorized exceptions.
  const exceptions = change.exceptions;
  const applied: ReadinessGate[] = gates.map((gate) => {
    if (gate.passed) return gate;
    const exception: ReadinessException | undefined = exceptions.find(
      (e) => e.gateKey === gate.key,
    );
    if (!exception) return gate;
    return { ...gate, waivedBy: exception };
  });

  const mandatoryFailures = applied.filter(
    (g) => !g.passed && !g.waivedBy && g.required,
  );
  const atRiskOnly = applied.filter(
    (g) => !g.passed && !g.waivedBy && !g.required,
  );
  const mandatoryBlockers = mandatoryFailures.reduce(
    (n, g) => n + g.blockers.length,
    0,
  );
  const blockerCount = applied
    .filter((g) => !g.passed && !g.waivedBy)
    .reduce((n, g) => n + g.blockers.length, 0);
  const hasExceptions = applied.some((g) => g.waivedBy);

  let state: Readiness["state"] = "ready";
  if (mandatoryFailures.length > 0) state = "blocked";
  else if (hasExceptions || atRiskOnly.length > 0) state = "at_risk";

  const label =
    state === "blocked"
      ? "Blocked"
      : state === "at_risk"
        ? hasExceptions
          ? "Ready with exception"
          : "At risk"
        : "Ready for approval";

  const summary =
    state === "blocked"
      ? `${mandatoryBlockers} mandatory ${mandatoryBlockers === 1 ? "condition is" : "conditions are"} unresolved. Release is not permitted.`
      : state === "at_risk"
        ? hasExceptions
          ? "Mandatory gates are satisfied only through an authorized exception. Recorded on the change."
          : "All mandatory gates pass; outstanding non-blocking concerns remain."
        : "All mandatory conditions are satisfied. A separate release authorization is still required.";

  return {
    state,
    label,
    gates: applied,
    blockerCount,
    mandatoryBlockers,
    hasExceptions,
    summary,
  };
}

export function taskStatusLabel(status: TaskStatus): string {
  switch (status) {
    case "not_started":
      return "Not started";
    case "in_progress":
      return "In progress";
    case "blocked":
      return "Blocked";
    case "submitted":
      return "Submitted for review";
    case "changes_requested":
      return "Revision requested";
    case "approved":
      return "Approved";
    case "cancelled":
      return "Cancelled";
  }
}

export function readinessTone(state: Readiness["state"]) {
  if (state === "ready") return "good" as const;
  if (state === "at_risk") return "warn" as const;
  return "critical" as const;
}
