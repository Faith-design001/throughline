import { useMemo } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  Boxes,
  CalendarDays,
  Download,
  FileText,
  GitBranch,
  History,
  Layers,
  Package,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import { useDemo } from "../lib/store";
import type { Change } from "../lib/types";
import { CHANGE_CLASS_LABEL } from "../lib/types";
import {
  ITEMS,
  ITEM_TYPE_LABEL,
  LIFECYCLE_LABEL,
  REVISION_STATE_LABEL,
  getItem,
  type Item,
  type ItemType,
  type RevisionState,
} from "../lib/items";
import type { Tone } from "../lib/utils";
import { cn, formatDate, plural } from "../lib/utils";
import {
  ChangeStatusChip,
  PageHeader,
  SummaryStat,
  UserCell,
} from "../components/pieces";
import {
  Button,
  Callout,
  Chip,
  EmptyState,
  FileGlyph,
  Panel,
  PanelHead,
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

function typeTone(type: ItemType): Tone {
  return type === "assembly"
    ? "info"
    : type === "detail"
      ? "neutral"
      : type === "purchased"
        ? "accent"
        : "warn";
}

function revisionTone(state: RevisionState): Tone {
  if (state === "released") return "good";
  if (state === "in_review") return "warn";
  if (state === "superseded") return "neutral";
  return "info";
}

function ItemCodeLink({ code, name }: { code: string; name?: string }) {
  const target = getItem(code);
  if (!target) {
    return (
      <span className="inline-flex min-w-0 items-baseline gap-2">
        <span className="font-mono text-dense text-ink-2">{code}</span>
        {name && <span className="truncate text-dense">{name}</span>}
      </span>
    );
  }
  return (
    <Link
      to={`/components/${code}`}
      className="group inline-flex min-w-0 items-baseline gap-2"
    >
      <span className="font-mono text-dense font-medium text-ink group-hover:text-accent-ink group-hover:underline">
        {code}
      </span>
      {(name ?? target.name) && (
        <span className="truncate text-dense text-ink-2">
          {name ?? target.name}
        </span>
      )}
    </Link>
  );
}

export function ComponentDetailPage({ code }: { code: string }) {
  const item = getItem(code);
  const changes = useDemo((s) => s.changes);
  const users = useDemo((s) => s.users);
  const navigate = useNavigate();

  const openChanges = useMemo(
    () => (item ? openChangesFor(item, changes) : []),
    [item, changes],
  );

  if (!item) {
    return (
      <div className="fade-up">
        <PageHeader kicker="Item master" title="Item not found" />
        <Panel className="p-8">
          <EmptyState
            icon={<Boxes size={16} />}
            title={`No item record for ${code}`}
            description="The part number does not exist in the item master. Return to the register and pick a released item."
            action={
              <Button variant="primary" onClick={() => navigate("/components")}>
                <ArrowLeft size={13} />
                Back to item master
              </Button>
            }
          />
        </Panel>
      </div>
    );
  }

  const owner = users.find((u) => u.id === item.ownerId);
  const released = item.revisions.find((r) => r.rev === item.revision);
  const product = getItem(item.productCode);
  const assemblyOptions = ITEMS.filter((i) => i.type === "assembly");
  const siblings = ITEMS.filter(
    (i) => i.productCode === item.productCode && i.code !== item.code,
  );
  const latestRevision = item.revisions[item.revisions.length - 1];
  const inReview = item.revisions.filter(
    (r) => r.state === "in_review" || r.state === "draft",
  );

  return (
    <div className="fade-up">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <Link
          to="/components"
          className="inline-flex items-center gap-1.5 text-dense font-medium text-ink-3 hover:text-ink"
        >
          <ArrowLeft size={13} />
          Item master
        </Link>
        <span className="flex items-center gap-1.5 text-meta text-ink-3">
          <History size={11} />
          Last revision {formatDate(latestRevision?.date ?? released?.date ?? "")}
        </span>
      </div>

      <Panel className="mb-4 overflow-hidden">
        <div className="flex flex-wrap items-start justify-between gap-4 px-5 py-4">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="id text-dense font-medium text-ink">
                {item.code}
              </span>
              <Chip tone={typeTone(item.type)}>{ITEM_TYPE_LABEL[item.type]}</Chip>
              <Chip tone="neutral" dot>
                {LIFECYCLE_LABEL[item.lifecycle]}
              </Chip>
              <Chip tone="good">Rev {item.revision}</Chip>
              {inReview.length > 0 && (
                <Chip tone="warn">
                  Rev {inReview[inReview.length - 1].rev} in review
                </Chip>
              )}
              <Chip tone="neutral">{item.makeBuy}</Chip>
            </div>
            <h1 className="mt-2 max-w-[760px] text-page font-semibold">
              {item.name}
            </h1>
            <p className="mt-2 max-w-[720px] text-body leading-relaxed text-ink-3">
              {item.description}
            </p>
            <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-dense text-ink-3">
              {product ? (
                <Link
                  to={`/components/${product.code}`}
                  className="inline-flex items-center gap-1 font-medium text-ink-2 hover:text-accent-ink"
                >
                  <Layers size={11} />
                  {product.code} · {product.name}
                </Link>
              ) : (
                <span>{item.product}</span>
              )}
              <span className="text-ink-3">·</span>
              <span className="inline-flex items-center gap-1">
                <Package size={11} />
                Site {item.site}
              </span>
              <span className="text-ink-3">·</span>
              <span>{item.unit}</span>
              {item.drawing && (
                <>
                  <span className="text-ink-3">·</span>
                  <span className="inline-flex items-center gap-1 font-mono text-meta">
                    <FileText size={10} />
                    {item.drawing}
                  </span>
                </>
              )}
            </div>
          </div>
          <div className="flex flex-none items-center gap-2">
            <Button>
              <Download size={13} />
              Export record
            </Button>
            <Button
              variant="primary"
              onClick={() => navigate(`/changes/new?item=${item.code}`)}
            >
              <GitBranch size={13} />
              Raise change
            </Button>
          </div>
        </div>
        <div className="grid grid-cols-2 divide-x divide-line border-t border-line bg-raised/40 md:grid-cols-4">
          <SummaryStat
            label="Released revision"
            value={item.revision}
            meta={released ? formatDate(released.date) : undefined}
          />
          <SummaryStat
            label="BOM lines"
            value={item.bom.length}
            meta={item.bom.length === 0 ? "purchased part" : "structured"}
          />
          <SummaryStat
            label="Where used"
            value={item.whereUsed.length}
            meta={plural(item.whereUsed.length, "assembly", "assemblies")}
          />
          <SummaryStat
            label="Open changes"
            value={openChanges.length}
            tone={openChanges.length > 0 ? "accent" : "neutral"}
            meta={openChanges.length > 0 ? "linked records" : "none"}
          />
        </div>
      </Panel>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0 space-y-4">
          <Panel>
            <PanelHead
              title="Configuration attributes"
              caption="Released values for the current effectivity baseline."
              action={<Chip tone="good">Rev {item.revision}</Chip>}
            />
            <dl className="grid grid-cols-1 gap-x-6 gap-y-0 px-5 py-2 sm:grid-cols-2 lg:grid-cols-3">
              {item.attributes.map((attr) => (
                <div
                  key={attr.label}
                  className="flex items-baseline justify-between gap-3 border-b border-line/60 py-2 last:border-0"
                >
                  <dt className="text-meta text-ink-3">{attr.label}</dt>
                  <dd
                    className={cn(
                      "text-right text-dense font-medium text-ink-2",
                      attr.mono && "font-mono tabular-nums",
                    )}
                  >
                    {attr.value}
                  </dd>
                </div>
              ))}
            </dl>
            <div className="flex flex-wrap gap-x-6 gap-y-2 border-t border-line bg-raised/40 px-5 py-2.5 text-meta text-ink-3">
              {item.material && (
                <span>
                  Material{" "}
                  <span className="font-medium text-ink-2">{item.material}</span>
                </span>
              )}
              {item.finish && (
                <span>
                  Finish{" "}
                  <span className="font-medium text-ink-2">{item.finish}</span>
                </span>
              )}
              {item.mass && (
                <span>
                  Mass{" "}
                  <span className="font-mono text-ink-2">{item.mass}</span>
                </span>
              )}
              <span>
                Item class{" "}
                <span className="font-medium text-ink-2">{item.itemClass}</span>
              </span>
            </div>
          </Panel>

          <Panel className="overflow-hidden">
            <PanelHead
              title="Bill of materials"
              caption={
                item.bom.length === 0
                  ? "Purchased item with no lower-level structure."
                  : `${plural(item.bom.length, "line")} on the released revision.`
              }
              action={
                item.bom.length > 0 ? (
                  <Chip tone="neutral">{item.makeBuy}</Chip>
                ) : undefined
              }
            />
            {item.bom.length === 0 ? (
              <div className="px-5 py-6 text-dense text-ink-3">
                No bill of materials. This item is procured as a standard part or
                raw material.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="table-wrap">
                  <thead>
                    <tr>
                      <th className="w-[56px]">Ref</th>
                      <th>Item</th>
                      <th className="w-[86px] text-right">Qty</th>
                      <th className="w-[58px]">UoM</th>
                      <th className="w-[92px]">Source</th>
                    </tr>
                  </thead>
                  <tbody>
                    {item.bom.map((line) => (
                      <tr key={`${line.ref}-${line.code}`}>
                        <td className="font-mono text-meta text-ink-3">
                          {line.ref}
                        </td>
                        <td className="max-w-[340px]">
                          <ItemCodeLink code={line.code} name={line.name} />
                        </td>
                        <td className="text-right font-mono text-dense tabular-nums">
                          {line.qty}
                        </td>
                        <td className="font-mono text-meta text-ink-3">
                          {line.uom}
                        </td>
                        <td>
                          <Chip
                            tone={
                              line.source === "Make"
                                ? "info"
                                : line.source === "Process"
                                  ? "warn"
                                  : "neutral"
                            }
                          >
                            {line.source}
                          </Chip>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Panel>

          <Panel className="overflow-hidden">
            <PanelHead
              title="Where used"
              caption={
                item.whereUsed.length === 0
                  ? "Not consumed by a higher-level assembly."
                  : "Parent assemblies that consume this item."
              }
            />
            {item.whereUsed.length === 0 ? (
              <div className="px-5 py-6 text-dense text-ink-3">
                This is a top-level assembly. It is not used on another item.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="table-wrap">
                  <thead>
                    <tr>
                      <th>Assembly</th>
                      <th className="w-[90px] text-right">Qty per</th>
                      <th className="w-[90px]">Ref</th>
                      <th className="w-8" />
                    </tr>
                  </thead>
                  <tbody>
                    {item.whereUsed.map((line) => (
                      <tr
                        key={`${line.code}-${line.ref}`}
                        data-clickable="true"
                        onClick={() => navigate(`/components/${line.code}`)}
                      >
                        <td>
                          <ItemCodeLink code={line.code} name={line.name} />
                        </td>
                        <td className="text-right font-mono text-dense tabular-nums">
                          {line.qty}
                        </td>
                        <td className="font-mono text-meta text-ink-3">
                          {line.ref}
                        </td>
                        <td className="text-ink-3">
                          <ArrowRight size={13} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Panel>

          <Panel className="overflow-hidden">
            <PanelHead
              title="Open engineering changes"
              caption={
                openChanges.length === 0
                  ? "No open change affects this item."
                  : `${plural(openChanges.length, "change")} ${openChanges.length === 1 ? "affects" : "affect"} the proposed revision.`
              }
              action={
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => navigate(`/changes/new?item=${item.code}`)}
                >
                  <GitBranch size={11} />
                  Raise change
                </Button>
              }
            />
            {openChanges.length === 0 ? (
              <div className="px-5 py-6 text-dense text-ink-3">
                Nothing in assessment, readiness, or implementation points at this
                item.
              </div>
            ) : (
              <div className="divide-y divide-line-soft">
                {openChanges.map((change) => (
                  <Link
                    key={change.id}
                    to={`/changes/${change.id}`}
                    className="group block px-5 py-3 hover:bg-raised"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-dense font-medium text-ink group-hover:text-accent-ink">
                        {change.code}
                      </span>
                      <ChangeStatusChip status={change.status} />
                      <Chip
                        tone={change.changeClass === "major" ? "warn" : "neutral"}
                      >
                        {CHANGE_CLASS_LABEL[change.changeClass]}
                      </Chip>
                      <span className="ml-auto inline-flex items-center gap-1 font-mono text-meta text-ink-3">
                        Rev {change.previousRevision || "—"} →{" "}
                        {change.proposedRevision || "—"}
                      </span>
                    </div>
                    <div className="mt-1 max-w-[640px] text-dense font-medium leading-snug text-ink-2">
                      {change.title}
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-meta text-ink-3">
                      <span className="inline-flex items-center gap-1">
                        <CalendarDays size={10} />
                        Effectivity {formatDate(change.targetDate)}
                      </span>
                      <span>·</span>
                      <span>{plural(change.impacts.length, "impact")}</span>
                      <span>·</span>
                      <span>{plural(change.tasks.length, "action")}</span>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </Panel>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.85fr)]">
            <Panel className="overflow-hidden">
              <PanelHead
                title="Revision history"
                caption="Released, superseded, and proposed revisions."
              />
              <div className="overflow-x-auto">
                <table className="table-wrap">
                  <thead>
                    <tr>
                      <th className="w-[52px]">Rev</th>
                      <th className="w-[112px]">State</th>
                      <th className="w-[92px]">Date</th>
                      <th>Note</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[...item.revisions].reverse().map((rev) => (
                      <tr key={rev.rev}>
                        <td className="font-mono text-dense font-semibold">
                          {rev.rev}
                        </td>
                        <td>
                          <Chip tone={revisionTone(rev.state)}>
                            {REVISION_STATE_LABEL[rev.state]}
                          </Chip>
                        </td>
                        <td className="whitespace-nowrap font-mono text-meta text-ink-3">
                          {formatDate(rev.date)}
                        </td>
                        <td className="max-w-[300px] text-dense text-ink-2">
                          <div>{rev.note}</div>
                          <div className="mt-0.5 text-meta text-ink-3">
                            {users.find((u) => u.id === rev.authorId)?.name ?? "—"}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Panel>

            <Panel className="overflow-hidden">
              <PanelHead
                title="Documents"
                caption={plural(item.documents.length, "controlled file")}
              />
              {item.documents.length === 0 ? (
                <div className="px-5 py-6 text-dense text-ink-3">
                  No controlled documents attached.
                </div>
              ) : (
                <ul className="divide-y divide-line-soft">
                  {item.documents.map((doc) => (
                    <li
                      key={doc.name}
                      className="flex items-center gap-3 px-5 py-2.5"
                    >
                      <FileGlyph kind={doc.kind} size={26} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-dense font-medium">
                          {doc.name}
                        </span>
                        <span className="mt-0.5 block text-meta capitalize text-ink-3">
                          {doc.kind} · {formatDate(doc.date)}
                        </span>
                      </span>
                      {doc.revision && (
                        <span className="font-mono text-meta text-ink-3">
                          Rev {doc.revision}
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </Panel>
          </div>
        </div>

        <aside className="min-w-0">
          <div className="sticky top-[124px] space-y-4">
            <Panel>
              <PanelHead title="Released configuration" />
              <div className="px-4 py-3">
                <div className="flex items-baseline justify-between gap-3">
                  <span className="text-meta text-ink-3">Current revision</span>
                  <span className="font-mono text-title font-semibold">
                    {item.revision}
                  </span>
                </div>
                <div className="mt-1 flex items-baseline justify-between gap-3">
                  <span className="text-meta text-ink-3">Effective</span>
                  <span className="font-mono text-dense text-ink-2">
                    {released ? formatDate(released.date) : "—"}
                  </span>
                </div>
                <div className="mt-1 flex items-baseline justify-between gap-3">
                  <span className="text-meta text-ink-3">Lifecycle</span>
                  <span className="text-dense font-medium text-ink-2">
                    {LIFECYCLE_LABEL[item.lifecycle]}
                  </span>
                </div>
                <div className="mt-1 flex items-baseline justify-between gap-3">
                  <span className="text-meta text-ink-3">Owner</span>
                  <span className="text-dense font-medium text-ink-2">
                    {owner?.name ?? "Unassigned"}
                  </span>
                </div>
                {inReview.length > 0 && (
                  <div className="mt-3 rounded-[4px] border border-risk-line bg-risk-soft px-2.5 py-2 text-meta leading-relaxed text-risk">
                    <span className="font-semibold">
                      Rev {inReview[inReview.length - 1].rev} is not released.
                    </span>{" "}
                    It stays proposed until the linked change clears readiness.
                  </div>
                )}
              </div>
            </Panel>

            {item.note && (
              <Callout tone="warn" icon={<ShieldCheck size={13} />}>
                {item.note}
              </Callout>
            )}

            <Panel>
              <PanelHead title="Record summary" />
              <dl className="px-4 py-2">
                <SummaryRow label="Item class" value={item.itemClass} />
                <SummaryRow label="Make / buy" value={item.makeBuy} />
                <SummaryRow label="Unit" value={item.unit} />
                <SummaryRow label="Site" value={item.site} />
                <SummaryRow
                  label="Revisions"
                  value={plural(item.revisions.length, "revision")}
                />
                <SummaryRow
                  label="Documents"
                  value={plural(item.documents.length, "file")}
                />
              </dl>
            </Panel>

            <Panel className="p-4">
              <div className="kicker mb-2">Owner</div>
              <UserCell user={owner} meta={owner?.title} />
              <div className="mt-3 flex items-center gap-1.5 border-t border-line pt-2.5 text-meta text-ink-3">
                <UserRound size={11} />
                Accountable for revision and document control.
              </div>
            </Panel>

            <Panel className="p-4">
              <div className="kicker mb-2">Related items</div>
              <div className="space-y-1.5">
                {product && product.code !== item.code && (
                  <Link
                    to={`/components/${product.code}`}
                    className="flex items-center justify-between gap-2 text-dense text-ink-2 hover:text-accent-ink"
                  >
                    <span className="truncate">
                      <span className="font-mono text-meta text-ink-3">
                        {product.code}
                      </span>{" "}
                      {product.name}
                    </span>
                    <ArrowRight size={11} />
                  </Link>
                )}
                {siblings.slice(0, 5).map((sibling) => (
                  <Link
                    key={sibling.code}
                    to={`/components/${sibling.code}`}
                    className="flex items-center justify-between gap-2 text-dense text-ink-2 hover:text-accent-ink"
                  >
                    <span className="truncate">
                      <span className="font-mono text-meta text-ink-3">
                        {sibling.code}
                      </span>{" "}
                      {sibling.name}
                    </span>
                    <ArrowRight size={11} />
                  </Link>
                ))}
              </div>
              {assemblyOptions.length > 0 && (
                <Link
                  to="/components"
                  className="mt-3 inline-flex items-center gap-1 border-t border-line pt-2.5 text-dense font-medium text-ink-2 hover:text-accent-ink"
                >
                  Full item register <ArrowRight size={11} />
                </Link>
              )}
            </Panel>
          </div>
        </aside>
      </div>
    </div>
  );
}

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-3 border-b border-line/60 py-2 last:border-0">
      <dt className="flex-none text-meta text-ink-3">{label}</dt>
      <dd className="min-w-0 text-right text-dense leading-snug">{value}</dd>
    </div>
  );
}
