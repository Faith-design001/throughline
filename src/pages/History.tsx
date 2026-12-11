import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Download, History, Search } from "lucide-react";
import { useDemo } from "../lib/store";
import { formatDateFull, timeAgo } from "../lib/utils";
import { ActivityFeed, PageHeader } from "../components/pieces";
import { Button, Panel, PanelHead, SearchInput, Select } from "../components/ui";

export function HistoryPage() {
  const changes = useDemo((s) => s.changes);
  const users = useDemo((s) => s.users);
  const [query, setQuery] = useState("");
  const [changeId, setChangeId] = useState("all");
  const [actorId, setActorId] = useState("all");

  const events = useMemo(() => {
    const q = query.trim().toLowerCase();
    return changes
      .flatMap((c) => c.events)
      .filter((e) => {
        const change = changes.find((c) => c.id === e.changeId);
        const actor = users.find((u) => u.id === e.actorId);
        const textOk =
          !q ||
          e.summary.toLowerCase().includes(q) ||
          (e.detail ?? "").toLowerCase().includes(q) ||
          (change?.code ?? "").toLowerCase().includes(q) ||
          (change?.title ?? "").toLowerCase().includes(q) ||
          (actor?.name ?? "").toLowerCase().includes(q);
        const changeOk = changeId === "all" || e.changeId === changeId;
        const actorOk = actorId === "all" || e.actorId === actorId;
        return textOk && changeOk && actorOk;
      })
      .sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime());
  }, [changes, users, query, changeId, actorId]);

  return (
    <div className="fade-up">
      <PageHeader
        kicker="Audit trail"
        title="Change history"
        description="An append-only record of submissions, validations, decisions, evidence, and releases. History is preserved even when a change is rejected or closed."
        actions={
          <Button>
            <Download size={13} />
            Export audit log
          </Button>
        }
      />

      <Panel className="overflow-hidden">
        <div className="flex flex-wrap items-center gap-2 border-b border-line px-4 py-3">
          <SearchInput
            value={query}
            onChange={setQuery}
            placeholder="Search events, people, changes…"
            className="w-[280px]"
          />
          <Select value={changeId} onChange={(e) => setChangeId(e.target.value)} className="h-[32px] w-[220px] text-dense" aria-label="Filter by change">
            <option value="all">All changes</option>
            {changes.map((c) => (
              <option key={c.id} value={c.id}>{c.code} · {c.title.slice(0, 36)}{c.title.length > 36 ? "…" : ""}</option>
            ))}
          </Select>
          <Select value={actorId} onChange={(e) => setActorId(e.target.value)} className="h-[32px] w-[180px] text-dense" aria-label="Filter by person">
            <option value="all">All people</option>
            {users.map((u) => (
              <option key={u.id} value={u.id}>{u.name}</option>
            ))}
          </Select>
          <div className="ml-auto text-meta text-ink-3">
            {events.length} events
          </div>
        </div>

        <PanelHead
          title="Activity"
          caption="Most recent first. Every event includes who acted and when."
          action={<span className="chip bg-sunken text-ink-2"><History size={10} />Append-only</span>}
        />
        <ActivityFeed events={events} showChange />
        {events.length === 0 && (
          <div className="px-4 py-10 text-center text-dense text-ink-3">
            No events match these filters.
          </div>
        )}
      </Panel>

      <div className="mt-3 px-1 text-meta leading-relaxed text-ink-3">
        Export in the real product would produce a signed CSV/PDF with change IDs, actors, timestamps, and decision rationale. This prototype shows the record structure.
      </div>
    </div>
  );
}
