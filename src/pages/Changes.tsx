import { useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import {
  ArrowRight,
  ChevronRight,
  Download,
  FilterX,
  Layers,
  Plus,
  Search,
} from "lucide-react";
import { useDemo } from "../lib/store";
import { computeReadiness } from "../lib/readiness";
import type { Change, ChangeStatus, Priority } from "../lib/types";
import { CHANGE_CLASS_LABEL, PRIORITY_LABEL, STATUS_LABEL } from "../lib/types";
import { cn, formatDate, plural } from "../lib/utils";
import {
  ChangeStatusChip,
  PageHeader,
  PriorityChip,
  ReadinessChip,
  TaskProgress,
  UserCell,
} from "../components/pieces";
import {
  Avatar,
  Button,
  Chip,
  EmptyState,
  Panel,
  SearchInput,
  Select,
  Segmented,
} from "../components/ui";

type View = "all" | "active" | "assessment" | "readiness" | "released" | "closed";

const VIEW_STATUSES: Record<View, ChangeStatus[] | null> = {
  all: null,
  active: [
    "submitted",
    "impact_assessment",
    "impact_validation",
    "awaiting_implementation",
    "under_readiness",
    "awaiting_release",
    "released",
    "implementing",
    "draft",
  ],
  assessment: ["submitted", "impact_assessment", "impact_validation"],
  readiness: ["awaiting_implementation", "under_readiness", "awaiting_release"],
  released: ["released", "implementing", "implemented"],
  closed: ["closed", "rejected", "cancelled"],
};

export function ChangesPage() {
  const changes = useDemo((s) => s.changes);
  const users = useDemo((s) => s.users);
  const departments = useDemo((s) => s.departments);
  const org = useDemo((s) => s.org);
  const policy = useDemo((s) => s.org.policy);
  const navigate = useNavigate();
  const [params] = useSearchParams();

  const [view, setView] = useState<View>(
    (params.get("view") as View) || "active",
  );
  const [query, setQuery] = useState("");
  const [priority, setPriority] = useState<Priority | "all">("all");
  const [ownerId, setOwnerId] = useState("all");
  const [sort, setSort] = useState<"priority" | "newest" | "target">("priority");
  const [dept, setDept] = useState("all");

  const readinessByChange = useMemo(() => {
    const m = new Map<string, ReturnType<typeof computeReadiness>>();
    for (const c of changes) m.set(c.id, computeReadiness(c, policy, departments));
    return m;
  }, [changes, policy, departments]);

  const counts = useMemo(() => {
    const inView = (v: View, c: Change) =>
      VIEW_STATUSES[v] ? VIEW_STATUSES[v]!.includes(c.status) : true;
    return {
      all: changes.length,
      active: changes.filter((c) => inView("active", c)).length,
      assessment: changes.filter((c) => inView("assessment", c)).length,
      readiness: changes.filter((c) => inView("readiness", c)).length,
      released: changes.filter((c) => inView("released", c)).length,
      closed: changes.filter((c) => inView("closed", c)).length,
    };
  }, [changes]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = changes.filter((c) => {
      const statusOk = VIEW_STATUSES[view]
        ? VIEW_STATUSES[view]!.includes(c.status)
        : true;
      const textOk =
        !q ||
        c.code.toLowerCase().includes(q) ||
        c.title.toLowerCase().includes(q) ||
        c.component.toLowerCase().includes(q) ||
        c.componentCode.toLowerCase().includes(q) ||
        c.product.toLowerCase().includes(q);
      const prioOk = priority === "all" || c.priority === priority;
      const ownerOk = ownerId === "all" || c.ownerId === ownerId;
      const deptOk =
        dept === "all" ||
        c.impacts.some((i) => i.departmentId === dept) ||
        c.tasks.some((t) => t.departmentId === dept);
      return statusOk && textOk && prioOk && ownerOk && deptOk;
    });
    const prioOrder: Record<Priority, number> = {
      critical: 0,
      high: 1,
      medium: 2,
      low: 3,
    };
    return [...list].sort((a, b) => {
      if (sort === "newest")
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      if (sort === "target")
        return new Date(a.targetDate).getTime() - new Date(b.targetDate).getTime();
      return prioOrder[a.priority] - prioOrder[b.priority];
    });
  }, [changes, view, query, priority, ownerId, dept, sort]);

  const reset = () => {
    setQuery("");
    setPriority("all");
    setOwnerId("all");
    setDept("all");
  };

  const hasFilters =
    query !== "" || priority !== "all" || ownerId !== "all" || dept !== "all";

  return (
    <div className="fade-up">
      <PageHeader
        kicker="Change records"
        title="Engineering changes"
        description="Every change, its validated impacts, the actions it created, and whether it is cleared for release."
        actions={
          <>
            <Button>
              <Download size={13} />
              Export
            </Button>
            <Button variant="primary" onClick={() => navigate("/changes/new")}>
              <Plus size={14} />
              New change
            </Button>
          </>
        }
      />

      <Panel className="mb-4 overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3">
          <Segmented
            value={view}
            onChange={(v) => setView(v)}
            options={[
              { value: "active", label: "Active", count: counts.active },
              { value: "assessment", label: "Assessment", count: counts.assessment },
              { value: "readiness", label: "Readiness", count: counts.readiness },
              { value: "released", label: "Released", count: counts.released },
              { value: "closed", label: "Closed", count: counts.closed },
              { value: "all", label: "All", count: counts.all },
            ]}
          />
          <div className="flex flex-wrap items-center gap-2">
            <SearchInput
              value={query}
              onChange={setQuery}
              placeholder="Search ID, part, product…"
              className="w-[220px]"
            />
            <Select
              value={priority}
              onChange={(e) => setPriority(e.target.value as Priority | "all")}
              className="h-[32px] w-[118px] text-dense"
              aria-label="Filter by priority"
            >
              <option value="all">All priorities</option>
              {(["critical", "high", "medium", "low"] as Priority[]).map((p) => (
                <option key={p} value={p}>
                  {PRIORITY_LABEL[p]}
                </option>
              ))}
            </Select>
            <Select
              value={ownerId}
              onChange={(e) => setOwnerId(e.target.value)}
              className="h-[32px] w-[138px] text-dense"
              aria-label="Filter by owner"
            >
              <option value="all">All owners</option>
              {users.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name}
                </option>
              ))}
            </Select>
            <Select
              value={dept}
              onChange={(e) => setDept(e.target.value)}
              className="h-[32px] w-[162px] text-dense"
              aria-label="Filter by department"
            >
              <option value="all">All departments</option>
              {departments.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </Select>
            <Select
              value={sort}
              onChange={(e) => setSort(e.target.value as typeof sort)}
              className="h-[32px] w-[126px] text-dense"
              aria-label="Sort changes"
            >
              <option value="priority">Priority</option>
              <option value="newest">Newest</option>
              <option value="target">Effectivity</option>
            </Select>
            {hasFilters && (
              <Button variant="ghost" size="sm" onClick={reset}>
                <FilterX size={12} />
                Clear
              </Button>
            )}
          </div>
        </div>

        <div className="flex items-center justify-between px-4 py-2 text-meta text-ink-3">
          <span>
            {plural(filtered.length, "change")} · sorted by {sort === "priority" ? "priority" : sort === "newest" ? "newest first" : "effectivity"}
          </span>
          <span className="font-mono">{org.name}</span>
        </div>

        <div className="overflow-x-auto border-t border-line">
          <table className="table-wrap">
            <thead>
              <tr>
                <th>Change</th>
                <th>Status</th>
                <th>Lifecycle</th>
                <th>Readiness</th>
                <th>Actions</th>
                <th>Owner</th>
                <th>Effectivity</th>
                <th className="w-8" />
              </tr>
            </thead>
            <tbody>
              {filtered.map((c) => {
                const r = readinessByChange.get(c.id)!;
                const owner = users.find((u) => u.id === c.ownerId);
                return (
                  <tr
                    key={c.id}
                    data-clickable="true"
                    onClick={() => navigate(`/changes/${c.id}`)}
                  >
                    <td className="max-w-[300px]">
                      <div className="flex items-center gap-2">
                        <span className="id">{c.code}</span>
                        <PriorityChip priority={c.priority} />
                        <Chip tone={c.changeClass === "major" ? "warn" : "neutral"}>
                          {CHANGE_CLASS_LABEL[c.changeClass]}
                        </Chip>
                        {c.status === "draft" && <Chip>Draft</Chip>}
                      </div>
                      <div className="mt-0.5 truncate text-body font-medium">
                        {c.title}
                      </div>
                      <div className="mt-0.5 flex items-center gap-1.5 truncate text-meta text-ink-3">
                        <span className="font-mono">{c.productCode}</span>
                        <span>·</span>
                        <Link
                          to={`/components/${c.componentCode}`}
                          onClick={(e) => e.stopPropagation()}
                          className="font-mono hover:text-accent-ink hover:underline"
                        >
                          {c.componentCode}
                        </Link>
                        <span>
                          · rev {c.previousRevision} → {c.proposedRevision}
                        </span>
                      </div>
                    </td>
                    <td>
                      <ChangeStatusChip status={c.status} />
                    </td>
                    <td className="whitespace-nowrap text-dense text-ink-2">
                      {lifecycleLabel(c.status)}
                    </td>
                    <td>
                      <ReadinessChip readiness={r} />
                    </td>
                    <td>
                      <TaskProgress tasks={c.tasks} />
                    </td>
                    <td>
                      <UserCell user={owner} />
                    </td>
                    <td className="whitespace-nowrap text-dense">
                      {formatDate(c.targetDate)}
                    </td>
                    <td className="text-ink-3">
                      <ChevronRight size={14} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {filtered.length === 0 && (
          <EmptyState
            icon={<Layers size={15} />}
            title="No changes match these filters"
            description="Try clearing filters or switching the lifecycle view."
            action={
              <div className="flex gap-2">
                <Button variant="default" size="sm" onClick={reset}>
                  Clear filters
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => navigate("/changes/new")}
                >
                  Create change
                </Button>
              </div>
            }
          />
        )}
      </Panel>

      <div className="flex items-center justify-between px-1 text-meta text-ink-3">
        <span className="flex items-center gap-1.5">
          <Search size={11} />
          Search covers change IDs, item codes, titles, and products.
        </span>
        <Link
          to="/impact"
          className="flex items-center gap-1 font-medium text-ink-2 hover:text-accent-ink"
        >
          Open impact register <ArrowRight size={11} />
        </Link>
      </div>
    </div>
  );
}

function lifecycleLabel(status: ChangeStatus): string {
  switch (status) {
    case "draft":
      return "Draft";
    case "submitted":
      return "Submitted";
    case "impact_assessment":
      return "Impact assessment";
    case "impact_validation":
      return "Impact validation";
    case "awaiting_implementation":
      return "Implementation";
    case "under_readiness":
      return "Readiness review";
    case "awaiting_release":
      return "Release approval";
    case "released":
      return "Released";
    case "implementing":
      return "Implementing";
    case "implemented":
      return "Implemented";
    case "closed":
      return "Closed";
    case "rejected":
      return "Rejected";
    case "cancelled":
      return "Cancelled";
  }
}
