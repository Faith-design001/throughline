import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  Download,
  FilterX,
  ScanSearch,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import { useDemo } from "../lib/store";
import type { Change, Impact, ImpactStatus } from "../lib/types";
import { CATEGORY_LABEL, IMPACT_LABEL } from "../lib/types";
import { cn, plural } from "../lib/utils";
import {
  ChangeStatusChip,
  DeptTag,
  ImpactStatusChip,
  PageHeader,
  SuggestedTag,
  SummaryStat,
} from "../components/pieces";
import {
  Button,
  Chip,
  EmptyState,
  Panel,
  SearchInput,
  Segmented,
  Select,
} from "../components/ui";

type View = "pending" | "confirmed" | "rejected" | "all";

interface Row {
  change: Change;
  impact: Impact;
}

export function ImpactRegisterPage() {
  const changes = useDemo((s) => s.changes);
  const departments = useDemo((s) => s.departments);
  const users = useDemo((s) => s.users);
  const navigate = useNavigate();
  const [view, setView] = useState<View>("pending");
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [dept, setDept] = useState("all");

  const rows: Row[] = useMemo(
    () =>
      changes.flatMap((change) =>
        change.impacts.map((impact) => ({ change, impact })),
      ),
    [changes],
  );

  const counts = useMemo(() => {
    const pending = rows.filter((r) =>
      ["proposed", "under_review", "needs_info"].includes(r.impact.status),
    ).length;
    const confirmed = rows.filter((r) => r.impact.status === "confirmed").length;
    const rejected = rows.filter((r) => r.impact.status === "rejected").length;
    const needsInfo = rows.filter((r) => r.impact.status === "needs_info").length;
    const suggested = rows.filter((r) => r.impact.origin === "suggested").length;
    return { pending, confirmed, rejected, needsInfo, suggested };
  }, [rows]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows
      .filter(({ change, impact }) => {
        const statusOk =
          view === "all"
            ? true
            : view === "pending"
              ? ["proposed", "under_review", "needs_info"].includes(impact.status)
              : view === "confirmed"
                ? impact.status === "confirmed"
                : impact.status === "rejected";
        const textOk =
          !q ||
          impact.itemName.toLowerCase().includes(q) ||
          impact.description.toLowerCase().includes(q) ||
          change.code.toLowerCase().includes(q) ||
          change.title.toLowerCase().includes(q) ||
          change.componentCode.toLowerCase().includes(q);
        const categoryOk = category === "all" || impact.category === category;
        const deptOk = dept === "all" || impact.departmentId === dept;
        return statusOk && textOk && categoryOk && deptOk;
      })
      .sort((a, b) => {
        const rank = (s: ImpactStatus) =>
          s === "needs_info" ? 0 : s === "under_review" ? 1 : s === "proposed" ? 2 : s === "confirmed" ? 3 : 4;
        return rank(a.impact.status) - rank(b.impact.status);
      });
  }, [rows, view, query, category, dept]);

  const hasFilters = query || category !== "all" || dept !== "all";

  return (
    <div className="fade-up">
      <PageHeader
        kicker="Impact assessment"
        title="Impact register"
        description="Every affected item across every active change. Validate or reject each one explicitly."
        actions={
          <Button>
            <Download size={13} />
            Export
          </Button>
        }
      />

      <Panel className="mb-4 overflow-hidden">
        <div className="grid grid-cols-2 divide-x divide-line md:grid-cols-5">
          <SummaryStat label="Pending validation" value={counts.pending} tone="warn" meta="need a decision" onClick={() => setView("pending")} />
          <SummaryStat label="Needs information" value={counts.needsInfo} tone="critical" meta="awaiting information" />
          <SummaryStat label="Confirmed" value={counts.confirmed} tone="good" meta="converted to actions" onClick={() => setView("confirmed")} />
          <SummaryStat label="Rejected" value={counts.rejected} meta="with rationale" onClick={() => setView("rejected")} />
          <SummaryStat label="AI suggested" value={counts.suggested} tone="info" meta="require review" />
        </div>
      </Panel>

      <Panel className="overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3">
          <Segmented
            value={view}
            onChange={setView}
            options={[
              { value: "pending", label: "Pending", count: counts.pending },
              { value: "confirmed", label: "Confirmed", count: counts.confirmed },
              { value: "rejected", label: "Rejected", count: counts.rejected },
              { value: "all", label: "All", count: rows.length },
            ]}
          />
          <div className="flex flex-wrap items-center gap-2">
            <SearchInput value={query} onChange={setQuery} placeholder="Search impact, change, part…" className="w-[240px]" />
            <Select value={category} onChange={(e) => setCategory(e.target.value)} className="h-[32px] w-[150px] text-dense" aria-label="Category">
              <option value="all">All categories</option>
              {Object.entries(CATEGORY_LABEL).map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </Select>
            <Select value={dept} onChange={(e) => setDept(e.target.value)} className="h-[32px] w-[175px] text-dense" aria-label="Department">
              <option value="all">All departments</option>
              {departments.map((d) => (
                <option key={d.id} value={d.id}>{d.name}</option>
              ))}
            </Select>
            {hasFilters && (
              <Button variant="ghost" size="sm" onClick={() => { setQuery(""); setCategory("all"); setDept("all"); }}>
                <FilterX size={12} /> Clear
              </Button>
            )}
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 px-4 py-2 text-meta text-ink-3">
          <span>{plural(filtered.length, "impact record")}</span>
          <span className="flex items-center gap-1.5">
            <ShieldAlert size={11} />
            Rejected impacts require rationale and remain visible in the audit trail.
          </span>
        </div>

        <div className="overflow-x-auto border-t border-line">
          <table className="table-wrap">
            <thead>
              <tr>
                <th>Impact</th>
                <th>Change</th>
                <th>Category</th>
                <th>Department</th>
                <th>Status</th>
                <th>Action</th>
                <th>Reviewer</th>
                <th className="w-8" />
              </tr>
            </thead>
            <tbody>
              {filtered.map(({ change, impact }) => {
                const department = departments.find((d) => d.id === impact.departmentId);
                const reviewer = users.find((u) => u.id === impact.reviewerId);
                const hasAction = change.tasks.some(
                  (t) => t.impactId === impact.id && t.status !== "cancelled",
                );
                return (
                  <tr
                    key={impact.id}
                    data-clickable="true"
                    onClick={() => navigate(`/changes/${change.id}?tab=impact`)}
                  >
                    <td className="max-w-[340px]">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-micro text-ink-3">{impact.id}</span>
                        {impact.origin === "suggested" && (
                          <SuggestedTag confidence={impact.confidence} />
                        )}
                      </div>
                      <div className="mt-0.5 truncate text-body font-medium">{impact.itemName}</div>
                      <div className="mt-0.5 truncate text-meta text-ink-3">{impact.description}</div>
                      {impact.rationale && (
                        <div className="mt-1 truncate text-meta text-ink-3">
                          <span className="font-medium text-ink-2">Rationale:</span> {impact.rationale}
                        </div>
                      )}
                    </td>
                    <td className="max-w-[220px]">
                      <Link
                        to={`/changes/${change.id}`}
                        onClick={(e) => e.stopPropagation()}
                        className="group block min-w-0 overflow-hidden"
                      >
                        <div className="flex items-center gap-2">
                          <span className="id group-hover:text-accent-ink">{change.code}</span>
                          <ChangeStatusChip status={change.status} />
                        </div>
                        <div className="mt-0.5 truncate text-dense text-ink-2 group-hover:text-accent-ink">
                          {change.title}
                        </div>
                      </Link>
                    </td>
                    <td className="whitespace-nowrap text-dense text-ink-2">
                      {CATEGORY_LABEL[impact.category]}
                    </td>
                    <td><DeptTag department={department} /></td>
                    <td><ImpactStatusChip status={impact.status} /></td>
                    <td>
                      {impact.requiresAction ? (
                        hasAction ? (
                          <span className="text-dense text-ready">Action created</span>
                        ) : impact.status === "confirmed" ? (
                          <span className="text-dense font-medium text-risk">Missing action</span>
                        ) : (
                          <span className="text-dense text-ink-3">Required</span>
                        )
                      ) : (
                        <span className="text-dense text-ink-3">No action</span>
                      )}
                    </td>
                    <td className="text-dense text-ink-2">{reviewer?.name ?? <span className="text-ink-3">—</span>}</td>
                    <td className="text-ink-3"><ArrowRight size={13} /></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {filtered.length === 0 && (
          <EmptyState
            icon={<ScanSearch size={15} />}
            title="No impacts in this view"
            description="Impacts appear here once a change assessment records affected items."
          />
        )}
      </Panel>

      <div className="mt-3 flex items-start gap-2 px-1 text-meta leading-relaxed text-ink-3">
        <Sparkles size={11} className="mt-0.5 flex-none" />
        AI-suggested impacts are marked and never auto-confirmed. A human reviewer must confirm or reject each one.
      </div>
    </div>
  );
}
