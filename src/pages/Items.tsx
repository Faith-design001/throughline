import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  Boxes,
  Download,
  FilterX,
  GitBranch,
  Search,
} from "lucide-react";
import { useDemo } from "../lib/store";
import type { Change } from "../lib/types";
import {
  ITEMS,
  ITEM_TYPE_LABEL,
  LIFECYCLE_LABEL,
  type Item,
  type ItemLifecycle,
  type ItemType,
} from "../lib/items";
import { cn, plural } from "../lib/utils";
import {
  PageHeader,
  SummaryStat,
  UserCell,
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

const OPEN_STATUSES = new Set<Change["status"]>([
  "draft",
  "submitted",
  "impact_assessment",
  "impact_validation",
  "awaiting_implementation",
  "under_readiness",
  "awaiting_release",
  "released",
  "implementing",
]);

function openChangesFor(item: Item, changes: Change[]): Change[] {
  return changes.filter(
    (c) =>
      OPEN_STATUSES.has(c.status) &&
      (c.componentCode === item.code || c.productCode === item.code),
  );
}

function typeTone(type: ItemType) {
  return type === "assembly"
    ? "info"
    : type === "detail"
      ? "neutral"
      : type === "purchased"
        ? "accent"
        : "warn";
}

export function ItemsPage() {
  const changes = useDemo((s) => s.changes);
  const users = useDemo((s) => s.users);
  const navigate = useNavigate();
  const [view, setView] = useState<"all" | "assembly" | "detail" | "purchased">("all");
  const [query, setQuery] = useState("");
  const [lifecycle, setLifecycle] = useState<ItemLifecycle | "all">("all");
  const [site, setSite] = useState("all");

  const counts = useMemo(() => {
    return {
      all: ITEMS.length,
      assembly: ITEMS.filter((i) => i.type === "assembly").length,
      detail: ITEMS.filter((i) => i.type === "detail").length,
      purchased: ITEMS.filter((i) => i.type === "purchased").length,
      inReview: ITEMS.filter((i) =>
        i.revisions.some((r) => r.state === "in_review" || r.state === "draft"),
      ).length,
      openChanges: ITEMS.filter((i) => openChangesFor(i, changes).length > 0).length,
    };
  }, [changes]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return ITEMS.filter((item) => {
      const typeOk =
        view === "all" ? true : item.type === view || (view === "detail" && item.type === "raw");
      const textOk =
        !q ||
        item.code.toLowerCase().includes(q) ||
        item.name.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.productCode.toLowerCase().includes(q);
      const lifecycleOk = lifecycle === "all" || item.lifecycle === lifecycle;
      const siteOk = site === "all" || item.site === site;
      return typeOk && textOk && lifecycleOk && siteOk;
    }).sort((a, b) => {
      const order: Record<ItemType, number> = {
        assembly: 0,
        detail: 1,
        purchased: 2,
        raw: 3,
      };
      return order[a.type] - order[b.type] || a.code.localeCompare(b.code);
    });
  }, [view, query, lifecycle, site]);

  const sites = Array.from(new Set(ITEMS.map((i) => i.site))).sort();
  const hasFilters = query !== "" || lifecycle !== "all" || site !== "all";

  return (
    <div className="fade-up">
      <PageHeader
        kicker="Item register"
        title="Item master"
        description="Released parts, assemblies, and purchased standards. Each item keeps its revision history, bill of materials, where-used record, and open engineering changes."
        actions={
          <>
            <Button>
              <Download size={13} />
              Export register
            </Button>
            <Button variant="primary" onClick={() => navigate("/changes/new")}>
              <GitBranch size={13} />
              New change
            </Button>
          </>
        }
      />

      <Panel className="mb-4 overflow-hidden">
        <div className="grid grid-cols-2 divide-x divide-line md:grid-cols-5">
          <SummaryStat
            label="Items"
            value={counts.all}
            meta="in item master"
            onClick={() => setView("all")}
          />
          <SummaryStat
            label="Assemblies"
            value={counts.assembly}
            meta="make items"
            onClick={() => setView("assembly")}
          />
          <SummaryStat
            label="Details"
            value={counts.detail}
            meta="machined parts"
            onClick={() => setView("detail")}
          />
          <SummaryStat
            label="Revisions in review"
            value={counts.inReview}
            tone="warn"
            meta="unreleased"
          />
          <SummaryStat
            label="With open changes"
            value={counts.openChanges}
            tone="info"
            meta="linked records"
            onClick={() => setView("all")}
          />
        </div>
      </Panel>

      <Panel className="overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3">
          <Segmented
            value={view}
            onChange={setView}
            options={[
              { value: "all", label: "All", count: counts.all },
              { value: "assembly", label: "Assemblies", count: counts.assembly },
              { value: "detail", label: "Details", count: counts.detail },
              { value: "purchased", label: "Purchased", count: counts.purchased },
            ]}
          />
          <div className="flex flex-wrap items-center gap-2">
            <SearchInput
              value={query}
              onChange={setQuery}
              placeholder="Search part number, name, product…"
              className="w-[250px]"
            />
            <Select
              value={lifecycle}
              onChange={(e) => setLifecycle(e.target.value as ItemLifecycle | "all")}
              className="h-[32px] w-[132px] text-dense"
              aria-label="Filter by lifecycle"
            >
              <option value="all">All lifecycle</option>
              {Object.entries(LIFECYCLE_LABEL).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </Select>
            <Select
              value={site}
              onChange={(e) => setSite(e.target.value)}
              className="h-[32px] w-[104px] text-dense"
              aria-label="Filter by site"
            >
              <option value="all">All sites</option>
              {sites.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </Select>
            {hasFilters && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setQuery("");
                  setLifecycle("all");
                  setSite("all");
                }}
              >
                <FilterX size={12} />
                Clear
              </Button>
            )}
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 px-4 py-2 text-meta text-ink-3">
          <span>{plural(filtered.length, "item")}</span>
          <span className="flex items-center gap-1.5">
            <Search size={11} />
            Released revision is the effectivity baseline.
          </span>
        </div>

        <div className="overflow-x-auto border-t border-line">
          <table className="table-wrap">
            <thead>
              <tr>
                <th>Item</th>
                <th>Type</th>
                <th>Rev</th>
                <th>Lifecycle</th>
                <th>Where used</th>
                <th>Open changes</th>
                <th>Owner</th>
                <th className="w-8" />
              </tr>
            </thead>
            <tbody>
              {filtered.map((item) => {
                const owner = users.find((u) => u.id === item.ownerId);
                const open = openChangesFor(item, changes);
                const inReview = item.revisions.some(
                  (r) => r.state === "in_review" || r.state === "draft",
                );
                return (
                  <tr
                    key={item.code}
                    data-clickable="true"
                    onClick={() => navigate(`/components/${item.code}`)}
                  >
                    <td className="max-w-[340px]">
                      <div className="flex items-center gap-2">
                        <span className="id font-medium text-ink">{item.code}</span>
                        {inReview && <Chip tone="warn">Rev in review</Chip>}
                      </div>
                      <div className="mt-0.5 truncate text-body font-medium">
                        {item.name}
                      </div>
                      <div className="mt-0.5 truncate text-meta text-ink-3">
                        {item.productCode} · {item.product}
                      </div>
                    </td>
                    <td className="whitespace-nowrap">
                      <Chip tone={typeTone(item.type)}>{ITEM_TYPE_LABEL[item.type]}</Chip>
                    </td>
                    <td>
                      <span className="font-mono text-body font-semibold">
                        {item.revision}
                      </span>
                    </td>
                    <td className="whitespace-nowrap text-dense text-ink-2">
                      {LIFECYCLE_LABEL[item.lifecycle]}
                    </td>
                    <td>
                      <span className="font-mono text-dense text-ink-2">
                        {item.whereUsed.length}
                      </span>
                    </td>
                    <td>
                      {open.length > 0 ? (
                        <span className="inline-flex items-center gap-1.5 text-dense">
                          <span className="size-[5px] rounded-full bg-accent" />
                          <span className="font-mono">{open.length}</span>
                          <span className="text-ink-3">open</span>
                        </span>
                      ) : (
                        <span className="text-dense text-ink-3">None</span>
                      )}
                    </td>
                    <td>
                      <UserCell user={owner} />
                    </td>
                    <td className="text-ink-3">
                      <ArrowRight size={13} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {filtered.length === 0 && (
          <EmptyState
            icon={<Boxes size={15} />}
            title="No items match these filters"
            description="Try a different part number, type, or lifecycle state."
            action={
              <Button
                variant="default"
                size="sm"
                onClick={() => {
                  setQuery("");
                  setLifecycle("all");
                  setSite("all");
                  setView("all");
                }}
              >
                Clear filters
              </Button>
            }
          />
        )}
      </Panel>

      <div className="mt-3 flex items-center justify-between px-1 text-meta text-ink-3">
        <span className="flex items-center gap-1.5">
          <Boxes size={11} />
          Open changes affect the proposed revision, not the released baseline.
        </span>
        <Link
          to="/changes"
          className="flex items-center gap-1 font-medium text-ink-2 hover:text-accent-ink"
        >
          Open change register <ArrowRight size={11} />
        </Link>
      </div>
    </div>
  );
}
