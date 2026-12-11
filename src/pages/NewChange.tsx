import { useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  FileText,
  Info,
  Link2,
  Sparkles,
  UploadCloud,
  X,
} from "lucide-react";
import { useCurrentUser, useDemo } from "../lib/store";
import type { ChangeClass, Priority } from "../lib/types";
import { CHANGE_CLASS_LABEL, PRIORITY_LABEL } from "../lib/types";
import { ITEMS, getItem } from "../lib/items";
import { cn, inDaysInput, todayInput } from "../lib/utils";
import {
  Button,
  Callout,
  Checkbox,
  Field,
  FileGlyph,
  Input,
  Panel,
  Select,
  Textarea,
  UploadButton,
} from "../components/ui";

const PRODUCTS = ITEMS.filter((i) => i.type === "assembly").map((p) => ({
  name: p.name,
  code: p.code,
  components: ITEMS.filter(
    (c) => c.productCode === p.code && c.type !== "assembly",
  ).map((c) => c.name),
}));

function nextRevision(revision: string | undefined): string {
  if (!revision) return "";
  const last = revision.slice(-1);
  return /[A-Z]/.test(last)
    ? `${revision.slice(0, -1)}${String.fromCharCode(last.charCodeAt(0) + 1)}`
    : revision;
}

interface Errors {
  title?: string;
  description?: string;
  component?: string;
  componentCode?: string;
  product?: string;
  reason?: string;
  targetDate?: string;
  revision?: string;
}

export function NewChangePage() {
  const navigate = useNavigate();
  const user = useCurrentUser();
  const changes = useDemo((s) => s.changes);
  const org = useDemo((s) => s.org);
  const createChange = useDemo((s) => s.createChange);
  const addDocument = useDemo((s) => s.addDocument);
  const [params] = useSearchParams();
  const seedItem = getItem(params.get("item") ?? undefined);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [type, setType] = useState("design");
  const [changeClass, setChangeClass] = useState<ChangeClass>("major");
  const [priority, setPriority] = useState<Priority>("high");
  const [productCode, setProductCode] = useState(
    seedItem?.productCode ?? PRODUCTS[0].code,
  );
  const [component, setComponent] = useState(seedItem?.name ?? "");
  const [componentCode, setComponentCode] = useState(seedItem?.code ?? "");
  const [previousRevision, setPreviousRevision] = useState(
    seedItem?.revision ?? "",
  );
  const [proposedRevision, setProposedRevision] = useState(
    nextRevision(seedItem?.revision),
  );
  const [reason, setReason] = useState("");
  const [targetDate, setTargetDate] = useState(inDaysInput(14));
  const [sites, setSites] = useState<string[]>([
    org.sites[0].id,
    org.sites[1].id,
  ]);
  const [files, setFiles] = useState<File[]>([]);
  const [errors, setErrors] = useState<Errors>({});
  const [submitted, setSubmitted] = useState(false);

  const product = PRODUCTS.find((p) => p.code === productCode) ?? PRODUCTS[0];

  const duplicate = useMemo(() => {
    if (!componentCode.trim()) return undefined;
    return changes.find(
      (c) =>
        c.componentCode.toLowerCase() === componentCode.trim().toLowerCase() &&
        !["closed", "rejected", "cancelled"].includes(c.status),
    );
  }, [componentCode, changes]);

  const validate = (): Errors => {
    const e: Errors = {};
    if (!title.trim()) e.title = "A short, specific title is required.";
    if (!description.trim() || description.trim().length < 20)
      e.description = "Describe what is changing (at least 20 characters).";
    if (!product) e.product = "Select the affected product.";
    if (!component.trim()) e.component = "Name the affected item.";
    if (!componentCode.trim())
      e.componentCode = "An item identifier is required.";
    if (!previousRevision.trim() || !proposedRevision.trim())
      e.revision = "Record the current and proposed revision.";
    if (!reason.trim() || reason.trim().length < 20)
      e.reason = "Explain why the change is required (at least 20 characters).";
    if (!targetDate) e.targetDate = "Set a requested effectivity date.";
    if (sites.length === 0) e.targetDate = "Select at least one affected site.";
    return e;
  };

  const checklist = [
    { label: "Change title and description", done: !validate().title && !validate().description },
    { label: "Affected product and item", done: !validate().component && !validate().componentCode },
    { label: "Revision identifiers", done: !validate().revision },
    { label: "Reason for change", done: !validate().reason },
    { label: "Effectivity date and sites", done: !validate().targetDate },
    { label: "Supporting document", done: files.length > 0, optional: true },
  ];

  const complete = checklist.filter((c) => c.done).length;

  const persist = (isDraft: boolean) => {
    setSubmitted(true);
    const e = validate();
    setErrors(e);
    if (!isDraft && Object.keys(e).length > 0) return;
    if (isDraft && (!title.trim() || !componentCode.trim())) {
      setErrors({
        title: !title.trim() ? "Give the draft a title before saving." : undefined,
        componentCode: !componentCode.trim()
          ? "A draft still needs an item identifier."
          : undefined,
        ...e,
      });
      return;
    }
    const code = createChange({
      title: title.trim() || "Untitled change",
      description: description.trim(),
      type: type as "design",
      changeClass,
      priority,
      product: product.name,
      productCode: product.code,
      component: component.trim(),
      componentCode: componentCode.trim(),
      previousRevision: previousRevision.trim(),
      proposedRevision: proposedRevision.trim(),
      reason: reason.trim(),
      targetDate,
      sites,
      submit: !isDraft,
      attachmentName: files[0]?.name,
    });
    for (const f of files.slice(1)) {
      addDocument(code, {
        name: f.name,
        kind: "drawing",
        sizeLabel: `${Math.max(1, Math.round(f.size / 1024))} KB`,
      });
    }
    navigate(`/changes/${code}`);
  };

  return (
    <div className="fade-up">
      <button
        type="button"
        onClick={() => navigate("/changes")}
        className="mb-4 inline-flex items-center gap-1.5 text-dense text-ink-3 hover:text-ink"
      >
        <ArrowLeft size={12} />
        Engineering changes
      </button>

      <div className="mb-5 flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="kicker mb-2">New change record</div>
          <h1 className="text-page font-semibold">
            Register an engineering change
          </h1>
          <p className="mt-1.5 max-w-[620px] text-body leading-relaxed text-ink-3">
            Capture the proposed modification and the configuration it affects.
            Submitting starts a mandatory impact assessment — it does not
            approve implementation.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-meta text-ink-3">
            Record owner · {user.name}
          </span>
        </div>
      </div>

      {seedItem && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-[4px] border border-accent-line bg-accent-soft px-4 py-2.5 text-dense text-accent-ink">
          <span className="flex items-center gap-2">
            <Info size={13} />
            <span>
              Raising a change against{" "}
              <span className="font-mono font-semibold">{seedItem.code}</span>{" "}
              {seedItem.name} at rev {seedItem.revision}.
            </span>
          </span>
          <Link
            to={`/components/${seedItem.code}`}
            className="font-medium underline underline-offset-2"
          >
            Open item record
          </Link>
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_336px]">
        <div className="min-w-0 space-y-4">
          <Panel className="p-5">
            <SectionHeading
              index="01"
              title="Change definition"
              caption="What is changing, and how significant is it?"
            />
            <div className="space-y-4">
              <Field
                label="Change title"
                required
                htmlFor="title"
                error={submitted ? errors.title : undefined}
              >
                <Input
                  id="title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Increase mounting bracket thickness from 5 mm to 7 mm"
                  maxLength={120}
                />
              </Field>
              <Field
                label="Description"
                required
                htmlFor="description"
                error={submitted ? errors.description : undefined}
                hint="Describe the physical or procedural modification. Avoid conclusions about downstream impact here."
              >
                <Textarea
                  id="description"
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="What is being modified, on which product, and what is the intended effect?"
                />
              </Field>
              <div className="grid gap-4 sm:grid-cols-3">
                <Field label="Change type" htmlFor="type">
                  <Select
                    id="type"
                    value={type}
                    onChange={(e) => setType(e.target.value)}
                  >
                    <option value="design">Design</option>
                    <option value="material">Material</option>
                    <option value="process">Process</option>
                    <option value="supplier">Supplier</option>
                    <option value="documentation">Documentation</option>
                  </Select>
                </Field>
                <Field
                  label="Change class"
                  htmlFor="change-class"
                  hint="Major changes alter form, fit, function, or compliance."
                >
                  <Select
                    id="change-class"
                    value={changeClass}
                    onChange={(e) =>
                      setChangeClass(e.target.value as ChangeClass)
                    }
                  >
                    {(["major", "minor"] as ChangeClass[]).map((c) => (
                      <option key={c} value={c}>
                        {CHANGE_CLASS_LABEL[c]}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field
                  label="Priority"
                  htmlFor="priority"
                  hint="Drives escalation, not approval shortcuts."
                >
                  <Select
                    id="priority"
                    value={priority}
                    onChange={(e) => setPriority(e.target.value as Priority)}
                  >
                    {(["critical", "high", "medium", "low"] as Priority[]).map(
                      (p) => (
                        <option key={p} value={p}>
                          {PRIORITY_LABEL[p]}
                        </option>
                      ),
                    )}
                  </Select>
                </Field>
              </div>
            </div>
          </Panel>

          <Panel className="p-5">
            <SectionHeading
              index="02"
              title="Affected configuration"
              caption="Tie the change to a product, item, and revision pair."
            />
            <div className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field
                  label="Affected product"
                  required
                  htmlFor="product"
                  error={submitted ? errors.product : undefined}
                >
                  <Select
                    id="product"
                    value={productCode}
                    onChange={(e) => setProductCode(e.target.value)}
                  >
                    {PRODUCTS.map((p) => (
                      <option key={p.code} value={p.code}>
                        {p.name} · {p.code}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field label="Product code" htmlFor="product-code">
                  <Input id="product-code" value={product.code} readOnly className="bg-raised text-ink-2" />
                </Field>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field
                  label="Affected item"
                  required
                  htmlFor="component"
                  error={submitted ? errors.component : undefined}
                >
                  <Input
                    id="component"
                    value={component}
                    onChange={(e) => setComponent(e.target.value)}
                    placeholder="e.g. Mounting bracket"
                    list="component-options"
                  />
                  <datalist id="component-options">
                    {product.components.map((c) => (
                      <option key={c} value={c} />
                    ))}
                  </datalist>
                </Field>
                <Field
                  label="Item identifier"
                  required
                  htmlFor="component-code"
                  error={submitted ? errors.componentCode : undefined}
                  hint={duplicate ? "An active change already touches this part." : undefined}
                >
                  <Input
                    id="component-code"
                    value={componentCode}
                    onChange={(e) => setComponentCode(e.target.value.toUpperCase())}
                    placeholder="e.g. BRK-2041"
                    className="font-mono text-dense"
                  />
                </Field>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field
                  label="Previous revision"
                  required
                  htmlFor="prev-rev"
                  error={submitted ? errors.revision : undefined}
                >
                  <Input
                    id="prev-rev"
                    value={previousRevision}
                    onChange={(e) => setPreviousRevision(e.target.value.toUpperCase())}
                    placeholder="C"
                    maxLength={12}
                  />
                </Field>
                <Field label="Proposed revision" required htmlFor="new-rev">
                  <Input
                    id="new-rev"
                    value={proposedRevision}
                    onChange={(e) => setProposedRevision(e.target.value.toUpperCase())}
                    placeholder="D"
                    maxLength={12}
                  />
                </Field>
              </div>
              <Field
                label="Reason for change"
                required
                htmlFor="reason"
                error={submitted ? errors.reason : undefined}
              >
                <Textarea
                  id="reason"
                  rows={3}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Technical, regulatory, or commercial justification. Reference evidence where possible."
                />
              </Field>
            </div>

            {duplicate && (
              <Callout
                tone="warn"
                title="Possible overlapping change"
                className="mt-4"
                icon={<Link2 size={14} />}
              >
                {duplicate.code} already affects {duplicate.componentCode} (
                {duplicate.status.replace(/_/g, " ")}).{" "}
                <Link to={`/changes/${duplicate.id}`} className="underline">
                  Review it
                </Link>{" "}
                before submitting — overlapping changes can produce conflicting
                requirements.
              </Callout>
            )}
          </Panel>

          <Panel className="p-5">
            <SectionHeading
              index="03"
              title="Implementation scope"
              caption="When and where should the revised design take effect?"
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <Field
                label="Requested effectivity date"
                required
                htmlFor="target"
                error={submitted ? errors.targetDate : undefined}
                hint="The date production should start using the revision. Release approval confirms actual effectivity."
              >
                <Input
                  id="target"
                  type="date"
                  min={todayInput()}
                  value={targetDate}
                  onChange={(e) => setTargetDate(e.target.value)}
                />
              </Field>
              <div>
                <div className="field-label">Affected production sites</div>
                <div className="space-y-1.5">
                  {org.sites.map((s) => {
                    const checked = sites.includes(s.id);
                    return (
                      <label
                        key={s.id}
                        className={cn(
                          "flex cursor-pointer items-center gap-2 rounded-[6px] border px-2.5 py-2 text-dense transition-colors",
                          checked
                            ? "border-accent/50 bg-accent-soft/60"
                            : "border-line hover:bg-raised",
                        )}
                      >
                        <span
                          className={cn(
                            "flex size-[14px] items-center justify-center rounded-[4px] border",
                            checked
                              ? "border-accent bg-accent text-white"
                              : "border-line-strong",
                          )}
                        >
                          {checked && <Check size={9} strokeWidth={3} />}
                        </span>
                        <input
                          type="checkbox"
                          className="sr-only"
                          checked={checked}
                          onChange={() =>
                            setSites((prev) =>
                              checked
                                ? prev.filter((id) => id !== s.id)
                                : [...prev, s.id],
                            )
                          }
                        />
                        <span className="flex-1">{s.name}</span>
                        <span className="font-mono text-micro text-ink-3">
                          {s.code}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>
            </div>
          </Panel>

          <Panel className="p-5">
            <SectionHeading
              index="04"
              title="Supporting documents"
              caption="Drawings, specifications, analysis, or customer evidence."
            />
            {files.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-[8px] border border-dashed border-line-strong bg-raised px-4 py-8 text-center">
                <UploadCloud size={20} className="text-ink-3" />
                <div className="mt-2 text-dense font-medium">
                  Attach the change request or revised drawing
                </div>
                <div className="mt-0.5 text-meta text-ink-3">
                  PDF, STEP, DWG, XLSX, DOCX · prototype validates file names
                  only
                </div>
                <div className="mt-3">
                  <UploadButton
                    label="Choose files"
                    onPick={(f) => setFiles((prev) => [...prev, f])}
                  />
                </div>
              </div>
            ) : (
              <div className="space-y-1.5">
                {files.map((f, i) => (
                  <div
                    key={`${f.name}-${i}`}
                    className="flex items-center gap-2.5 rounded-[6px] border border-line bg-surface px-2.5 py-2"
                  >
                    <FileGlyph kind="drawing" />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-dense font-medium">
                        {f.name}
                      </div>
                      <div className="text-meta text-ink-3">
                        {Math.max(1, Math.round(f.size / 1024))} KB · attached by{" "}
                        {user.name}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setFiles((prev) => prev.filter((_, idx) => idx !== i))
                      }
                      className="text-ink-3 hover:text-blocked"
                      aria-label={`Remove ${f.name}`}
                    >
                      <X size={13} />
                    </button>
                  </div>
                ))}
                <div className="pt-1">
                  <UploadButton
                    label="Add another"
                    onPick={(f) => setFiles((prev) => [...prev, f])}
                  />
                </div>
              </div>
            )}
            <p className="mt-3 flex items-start gap-1.5 text-meta leading-relaxed text-ink-3">
              <Info size={11} className="mt-0.5 flex-none" />
              Throughline references documents; it does not replace CAD or the
              engineering document system of record.
            </p>
          </Panel>
        </div>

        <div className="min-w-0">
          <div className="sticky top-[124px] space-y-4">
            <Panel className="overflow-hidden">
              <div className="border-b border-line px-4 py-3.5">
                <div className="text-body font-semibold">Submission</div>
                <div className="mt-1 flex items-center gap-2">
                  <div className="h-1 flex-1 overflow-hidden rounded-full bg-sunken">
                    <div
                      className="h-full rounded-full bg-accent transition-all"
                      style={{ width: `${(complete / checklist.length) * 100}%` }}
                    />
                  </div>
                  <span className="font-mono text-meta text-ink-3">
                    {complete}/{checklist.length}
                  </span>
                </div>
              </div>
              <ul className="px-4 py-2">
                {checklist.map((item) => (
                  <li
                    key={item.label}
                    className="flex items-center gap-2 py-[5px] text-dense"
                  >
                    <span
                      className={cn(
                        "flex size-[14px] flex-none items-center justify-center rounded-full",
                        item.done
                          ? "bg-ready-soft text-ready"
                          : "bg-sunken text-ink-3",
                      )}
                    >
                      {item.done ? <Check size={9} strokeWidth={3} /> : <span className="size-[4px] rounded-full bg-ink-3/50" />}
                    </span>
                    <span className={item.done ? "text-ink-2" : "text-ink-3"}>
                      {item.label}
                      {item.optional && (
                        <span className="ml-1 text-micro">optional</span>
                      )}
                    </span>
                  </li>
                ))}
              </ul>
              <div className="space-y-2 border-t border-line px-4 py-3.5">
                <Button
                  variant="primary"
                  className="w-full"
                  size="lg"
                  onClick={() => persist(false)}
                >
                  Submit for impact assessment
                  <ArrowRight size={14} />
                </Button>
                <Button
                  variant="default"
                  className="w-full"
                  onClick={() => persist(true)}
                >
                  Save as draft
                </Button>
                <p className="pt-1 text-center text-meta leading-relaxed text-ink-3">
                  Submitted changes are timestamped and attributed to{" "}
                  {user.name}.
                </p>
              </div>
            </Panel>

            <Panel className="p-4">
              <div className="kicker mb-2.5">What happens next</div>
              <ol className="space-y-2.5">
                {[
                  {
                    title: "Impact assessment",
                    body: "A change manager identifies affected documents, processes, materials, and sites.",
                  },
                  {
                    title: "Human validation",
                    body: "Each suggested impact is confirmed or rejected with a recorded reason.",
                  },
                  {
                    title: "Cross-department actions",
                    body: "Confirmed impacts become owned actions with evidence requirements.",
                  },
                  {
                    title: "Readiness & release",
                    body: "Release is blocked until mandatory gates are clear — or an exception is signed.",
                  },
                ].map((step, i) => (
                  <li key={step.title} className="flex gap-2.5">
                    <span className="mt-[1px] flex size-[18px] flex-none items-center justify-center rounded-full border border-line bg-raised font-mono text-micro text-ink-3">
                      {i + 1}
                    </span>
                    <span>
                      <span className="block text-dense font-medium">
                        {step.title}
                      </span>
                      <span className="mt-0.5 block text-meta leading-relaxed text-ink-3">
                        {step.body}
                      </span>
                    </span>
                  </li>
                ))}
              </ol>
            </Panel>

            <Callout tone="neutral" icon={<Sparkles size={13} />}>
              Suggested impacts will be labeled and require human confirmation.
              AI never authorizes release.
            </Callout>
          </div>
        </div>
      </div>
    </div>
  );
}

function SectionHeading({
  index,
  title,
  caption,
}: {
  index: string;
  title: string;
  caption: string;
}) {
  return (
    <div className="mb-4 flex items-start gap-3">
      <span className="mt-[1px] font-mono text-meta text-ink-3">{index}</span>
      <div>
        <h2 className="text-body font-semibold tracking-[-0.01em]">{title}</h2>
        <p className="mt-0.5 text-dense text-ink-3">{caption}</p>
      </div>
    </div>
  );
}
