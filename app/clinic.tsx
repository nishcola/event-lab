"use client";

import { useEffect, useId, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import {
  ArrowDown, ArrowDownRight, ArrowLeft, ArrowRight, BookOpen, Boxes, Check, ChevronRight,
  CircleAlert, ClipboardCheck, Coffee, FlaskConical, HandCoins, LayoutGrid, Minus, Plus, Printer, ReceiptText,
  Flag, MapPin, RotateCcw, Search, Shirt, Table2, Ticket, Trophy, UserCheck, Users, Wallet, X, type LucideIcon,
} from "lucide-react";
import {
  SHIRT_PRICE, matches, missions, runFixture, runTest,
  scenario, scenarioKey, verifyMission, type Mission,
} from "../lib/cases";
import { columnLabel, copiedFormula } from "../lib/formula";
import { newAttempt, resetProgress, updateAttempt, useProgress, type Attempt } from "../lib/progress";
import { ScrollEffects, ThemeToggle } from "./experience";
import { walkthroughs } from "../lib/walkthroughs";

const glyphs: Record<string, LucideIcon> = {
  order: Shirt, kits: Boxes, tickets: Ticket, snacks: Coffee, printing: Printer, refunds: Wallet,
  checkin: UserCheck, seating: LayoutGrid, volunteers: Users, sponsors: HandCoins, closeout: ClipboardCheck,
};
const phases = ["Setup", "Purchasing", "Event operations", "Closeout"] as const;
const inspectLabels: Record<string, string> = { order: "Inspect quote", kits: "Inspect count", tickets: "Inspect forecast" };
const currency = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
const quantity = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 });

function format(value: number, money: boolean) {
  return money ? currency.format(value) : quantity.format(value);
}

function focusStep(element: HTMLElement | null) {
  element?.focus({ preventScroll: true });
  element?.scrollIntoView({ block: "start" });
}

function Modal({ title, children, onClose, alert = false }: { title: string; children: ReactNode; onClose: () => void; alert?: boolean }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const titleRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    if (alert) element?.querySelector<HTMLButtonElement>("[data-cancel]")?.focus();
    else titleRef.current?.focus();
    return () => element?.close();
  }, [alert]);
  return (
    <dialog ref={dialog} className="modal" role={alert ? "alertdialog" : undefined} aria-labelledby={titleId} aria-describedby={alert ? `${titleId}-description` : undefined} onCancel={(event) => { event.preventDefault(); onClose(); }}>
      <div className="flex items-center justify-between gap-4">
        <h2 ref={titleRef} id={titleId} tabIndex={-1}>{title}</h2>
        <button type="button" className="icon-button" aria-label="Close dialog" onClick={onClose}><X size={20} /></button>
      </div>
      <div id={`${titleId}-description`}>{children}</div>
    </dialog>
  );
}

function subscribeToRoute(listener: () => void) {
  window.addEventListener("hashchange", listener);
  window.addEventListener("eventlab:navigate", listener);
  return () => {
    window.removeEventListener("hashchange", listener);
    window.removeEventListener("eventlab:navigate", listener);
  };
}

function readRoute() {
  return window.location.hash.slice(1);
}

export function Clinic() {
  const { progress, storage } = useProgress();
  const route = useSyncExternalStore(subscribeToRoute, readRoute, () => "");
  const [modal, setModal] = useState<"formula" | "how" | "reset" | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const completeCount = missions.filter((mission) => progress.attempts[mission.id]?.completed).length;
  const firstIncomplete = missions.find((mission) => !progress.attempts[mission.id]?.completed);
  const resume = missions.find((mission) => {
    const attempt = progress.attempts[mission.id];
    return attempt && !attempt.completed;
  }) ?? firstIncomplete;
  const active = missions.find((mission) => route === `station/${mission.id}`);
  const showReport = route === "report";

  function go(destination: string) {
    const hash = destination ? "#" + destination : "";
    if (window.location.hash !== hash) {
      window.history.pushState(null, "", window.location.pathname + window.location.search + hash);
      window.dispatchEvent(new Event("eventlab:navigate"));
    }
    window.scrollTo(0, 0);
    if (!destination.startsWith("station/")) requestAnimationFrame(() => heading.current?.focus({ preventScroll: true }));
  }

  return (
    <>
      <a className="skip-link" href="#main" onClick={(event) => {
        event.preventDefault();
        document.getElementById("main")?.focus();
      }}>Skip to content</a>
      <header className="topbar">
        <div className="shell topbar-inner">
          <button type="button" className="wordmark" onClick={() => go("")} aria-label="Event Lab home">
            <span className="mark"><FlaskConical size={21} strokeWidth={2.25} /></span>
            Event<span>Lab</span>
          </button>
          <span className="topbar divider" aria-hidden="true" />
          <span className="event-name">Spring fundraiser</span>
          <div className="topbar-actions">
            <button type="button" className="toolbar-button formula-guide-button" onClick={() => setModal("formula")} aria-label="Formula guide"><BookOpen size={16} /><span>Formula guide</span></button>
            <ThemeToggle />
            <button type="button" className="toolbar-button reset-button" onClick={() => setModal("reset")} aria-label="Reset progress"><RotateCcw size={16} /><span>Reset progress</span></button>
          </div>
        </div>
      </header>

      <main className={`shell main${!active && !showReport ? " home-screen" : ""}`} id="main" tabIndex={-1}>
        {storage === "session" && <p className="storage-alert" role="status"><CircleAlert size={16} /> Progress lasts for this session.</p>}
        {active ? (
          <>
            <nav className="backbar" aria-label="Station navigation">
              <button className="text-button" type="button" onClick={() => go("")}><ArrowLeft size={16} /> All stations</button>
              <span>{active.phase} <ChevronRight size={14} /> {active.location}</span>
            </nav>
            <MissionWorkspace key={active.id} mission={active} attempt={progress.attempts[active.id] ?? newAttempt(active)} heading={heading}
              advance={() => {
                const next = missions[missions.indexOf(active) + 1];
                go(next ? `station/${next.id}` : "report");
              }} />
          </>
        ) : showReport ? (
          <>
            <nav className="backbar" aria-label="Report navigation">
              <button className="text-button" type="button" onClick={() => go("")}><ArrowLeft size={16} /> All stations</button>
            </nav>
            <section className="opening-report" aria-labelledby="event-ready">
              <div className="opening-icon"><Ticket size={29} /></div>
              <h1 id="event-ready" tabIndex={-1} ref={heading}>{firstIncomplete ? "Your event report" : "The event is ready"}</h1>
              <p>{firstIncomplete ? `${completeCount} of ${missions.length} stations verified. Return to any station to keep working on the event.`
                : "Your recorded tests show which mistakes you caught and how the numbers held up."}</p>
              <div className="report-grid">
                {missions.map((mission) => {
                  const attempt = progress.attempts[mission.id];
                  const report = attempt?.completed ? verifyMission(mission, attempt.formula, attempt.tests) : null;
                  const eventTotal = report?.eventCheck.outputs.reduce((total, item) => total + item.expected, 0);
                  const Icon = glyphs[mission.id];
                  return (
                    <article key={mission.id}>
                      <Icon size={22} /><h2>{mission.location}</h2>
                      {report && eventTotal !== undefined ? <>
                        <p className="event-total"><strong>{format(eventTotal, mission.currency)}</strong> {mission.metric.toLowerCase()}</p>
                        <p>{report.caught.size} of {mission.faults.length} faulty formulas exposed</p>
                        <p>{attempt.firstCheck === "passed" ? "Verified on the first check" : "Verified after revision"}</p>
                      </> : <p>{attempt ? "In progress" : "Ready to start"}</p>}
                      <button type="button" className="text-button" aria-label={`${report ? "Review" : "Open"} ${mission.location}`} onClick={() => go(`station/${mission.id}`)}>
                        {report ? "Review tests" : "Open station"} <ArrowRight size={15} />
                      </button>
                    </article>
                  );
                })}
              </div>
            </section>
          </>
        ) : (
          <>
            <section className="home-hero" aria-labelledby="home-title">
              <div className="home-copy" data-reveal>
                <span className="home-kicker"><Flag size={15} /> One fundraiser. You’re in charge.</span>
                <h1 id="home-title" tabIndex={-1} ref={heading}>Your path to<br /><em>opening day.</em></h1>
                <p>A shirt order that costs too much. Tickets that don’t add up. Fix the spreadsheets at each stop and get your school fundraiser ready to open.</p>
                <div className="home-actions">
                  <button type="button" className="button primary" onClick={() => go(resume ? `station/${resume.id}` : "report")}>
                    {completeCount === missions.length ? "View event report" : Object.keys(progress.attempts).length ? "Continue fundraiser" : "Start the fundraiser"} <ArrowRight size={17} />
                  </button>
                  <button type="button" className="button home-help" onClick={() => setModal("how")}>How to play <BookOpen size={16} /></button>
                </div>
                <div className="hero-facts"><span>11 hands-on stations</span><span>No spreadsheet experience needed</span></div>
              </div>
              <aside className="event-pass" data-reveal aria-label="Your fundraiser journey">
                <div className="pass-top"><span><Ticket size={18} /> Spring fundraiser</span><span>YOUR EVENT PASS</span></div>
                <div className="pass-destination"><span>Destination</span><strong>Opening day</strong><Flag size={37} strokeWidth={1.5} /></div>
                <div className="pass-progress"><span>Stations verified</span><strong>{completeCount} <small>/ {missions.length}</small></strong></div>
                <div className="pass-stamps" aria-hidden="true">{missions.map((mission, index) => <span key={mission.id} data-complete={progress.attempts[mission.id]?.completed || undefined}>{progress.attempts[mission.id]?.completed ? <Check size={13} /> : index + 1}</span>)}</div>
                <div className="pass-next"><MapPin size={17} /><div><span>{resume ? "Your next stop" : "Destination reached"}</span><strong>{resume?.location ?? "Fundraiser ready!"}</strong></div><ArrowDownRight size={23} /></div>
              </aside>
            </section>

            <section className="station-catalog" aria-labelledby="stations-title">
              <div className="catalog-heading" data-reveal>
                <div><span className="eyebrow">The route</span><h2 id="stations-title">Small fixes. Big opening day.</h2><p>Follow the numbered path, or explore any stop. Every verified repair gets you closer.</p></div>
              </div>
              <div className="journey-layout">
                <aside className="journey-overview" aria-label="Journey overview">
                  <div className="overview-heading"><span className="mark"><FlaskConical size={19} /></span><strong>Your event plan</strong></div>
                  <p>Try a change. Find the mistake. Fix the math. Test your repair.</p>
                  <label htmlFor="journey-progress">{completeCount} of {missions.length} verified <span>{Math.round(completeCount / missions.length * 100)}%</span></label>
                  <progress id="journey-progress" value={completeCount} max={missions.length} />
                  <nav aria-label="Fundraiser stages">{phases.map((phase, index) => <a key={phase} href={`#phase-${index}`} onClick={(event) => {
                    event.preventDefault();
                    document.getElementById(`phase-${index}`)?.focus({ preventScroll: true });
                    document.getElementById(`phase-${index}`)?.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth", block: "start" });
                  }}><span>{index + 1}</span>{phase}{missions.filter((mission) => mission.phase === phase).every((mission) => progress.attempts[mission.id]?.completed) && <Check size={15} />}</a>)}</nav>
                  <button type="button" className="text-button" onClick={() => go("report")}>View event report <ArrowRight size={15} /></button>
                </aside>
                <div className="journey-track">
                  {phases.map((phase, index) => {
                    const stations = missions.filter((mission) => mission.phase === phase);
                    const done = stations.filter((mission) => progress.attempts[mission.id]?.completed).length;
                    return <section className="station-group" key={phase} aria-labelledby={`phase-${index}`}>
                      <div className="phase-heading" data-reveal><h3 id={`phase-${index}`} tabIndex={-1}><span>Stage {index + 1}</span>{phase}</h3><span>{done}/{stations.length} verified</span></div>
                      <ol className="station-path" start={missions.indexOf(stations[0]) + 1}>
                        {stations.map((mission) => {
                          const Icon = glyphs[mission.id];
                          const attempt = progress.attempts[mission.id];
                          const position = missions.indexOf(mission);
                          const isNext = resume?.id === mission.id;
                          return <li className="journey-stop" key={mission.id} data-side={position % 2 ? "right" : "left"} data-complete={attempt?.completed || undefined} data-next={isNext || undefined}>
                            <span className="stop-number" aria-hidden="true">{attempt?.completed ? <Check size={19} /> : String(position + 1).padStart(2, "0")}</span>
                            <article className="station-card" data-reveal aria-label={`Station ${position + 1}: ${mission.location}`}>
                              <div className="station-card-top"><span className="path-icon"><Icon size={22} /></span>
                                {attempt?.completed ? <span className="station-complete"><Check size={14} /> Verified</span> : isNext ? <span className="station-next">Your next stop</span> : attempt ? <span className="station-draft">In progress</span> : <span className="station-draft">Station {position + 1}</span>}</div>
                              <h4>{mission.location}</h4>
                              <p>{mission.title}</p><span className="station-skill">{mission.skill}</span>
                              <button type="button" className="card-action" aria-label={`Open ${mission.location}`} aria-current={isNext ? "step" : undefined} onClick={() => go(`station/${mission.id}`)}>
                                {attempt?.completed ? "Review station" : attempt ? "Resume station" : "Open station"} <ArrowRight size={16} />
                              </button>
                            </article>
                          </li>;
                        })}
                      </ol>
                    </section>;
                  })}
                  <section className="journey-goal" data-reveal aria-labelledby="goal-title">
                    <span className="goal-icon"><Trophy size={28} /></span><span className="eyebrow">The finish line</span>
                    <h3 id="goal-title">{firstIncomplete ? "A fundraiser ready to open." : "You made opening day happen!"}</h3>
                    <p>{firstIncomplete ? `Verify all ${missions.length} stations to complete your event plan. Your report brings every repair and test together.` : "Every station verified. Every repair tested. Take a look at what you accomplished."}</p>
                    <button type="button" className={`button ${firstIncomplete ? "secondary" : "primary"}`} onClick={() => go(firstIncomplete && resume ? `station/${resume.id}` : "report")}>{firstIncomplete ? "Keep the fundraiser moving" : "View event report"}<ArrowRight size={16} /></button>
                  </section>
                </div>
              </div>
            </section>
          </>
        )}

        <footer className="footer">
          <span><i aria-hidden="true" /> {completeCount} of {missions.length} stations verified</span>
          <span>{storage === "session" ? "Session progress" : "Progress saved on this device"}</span>
        </footer>
      </main>

      {modal === "formula" && <Modal title="Formula guide" onClose={() => setModal(null)}>
        <p>Formulas begin with <code>=</code>. Use <code>*</code> to multiply, <code>/</code> to divide, and parentheses to choose what happens first.</p>
        <dl className="guide-terms">
          <div><dt><code>=B2*C2+D2</code></dt><dd>Multiply B2 by C2, then add D2 once.</dd></div>
          <div><dt><code>=SUM(B2:C4)</code></dt><dd>Add all the numeric cells in the rectangle from B2 to C4.</dd></div>
          <div><dt><code>D$2</code></dt><dd>Keep row 2 fixed when copying a formula down. A reference without the dollar sign can move to the next row.</dd></div>
          <div><dt><code>=D2/100</code></dt><dd>Convert a percentage entered as a whole number into a decimal.</dd></div>
        </dl>
        <button type="button" className="button primary" onClick={() => setModal(null)}>Done</button>
      </Modal>}
      {modal === "how" && <Modal title="How to play Event Lab" onClose={() => setModal(null)}>
        <ol className="instructions">
          <li><strong>Change a number.</strong> See what happens to the spreadsheet’s answer.</li>
          <li><strong>Find the mistake.</strong> Compare the spreadsheet’s answer with what it should be.</li>
          <li><strong>Fix the math.</strong> A formula is the rule the spreadsheet uses to calculate an answer.</li>
          <li><strong>Test your fix.</strong> Save an example that shows the old mistake. Then check whether your fix works with other numbers.</li>
        </ol>
        <button type="button" className="button primary" onClick={() => setModal(null)}>Done</button>
      </Modal>}
      {modal === "reset" && <Modal title="Start the event again?" alert onClose={() => setModal(null)}>
        <p>This clears all Event Lab repairs, saved tests, and verified stations on this device. This cannot be undone. Your theme preference will stay the same.</p>
        <div className="flex flex-wrap gap-3">
          <button type="button" className="button ghost" data-cancel onClick={() => setModal(null)}>Cancel</button>
          <button type="button" className="button primary" onClick={() => { resetProgress(); setModal(null); go(""); }}>Start over</button>
        </div>
      </Modal>}
      <ScrollEffects route={route} />
    </>
  );
}

type Output = ReturnType<typeof runFixture>[number];

function readResult(output: Output, money: boolean) {
  return "value" in output.result ? format(output.result.value, money) : "Formula error";
}

function describeInputs(mission: Mission, values: readonly number[]) {
  return mission.inputs.map((input, index) => {
    const matching = input.options?.find((option) => option.value === values[index]);
    const value = input.unit === "percent" ? `${values[index]}%` : format(values[index], input.unit === "money" || Boolean(input.options));
    return `${input.label}: ${matching?.label ?? value}`;
  }).join(" · ");
}

function ScenarioControls({ mission, attempt, onChange }: { mission: Mission; attempt: Attempt; onChange: (values: readonly number[]) => void }) {
  const { values } = attempt;
  return (
    <div className="scenario-controls">
      {mission.inputs.map((input, index) => {
        const value = values[index];
        const change = (next: number) => {
          const valid = Math.min(input.max, Math.max(input.min, Math.round(next)));
          onChange(values.map((old, i) => i === index ? valid : old));
        };
        if (input.options) {
          return <fieldset className="control-field" key={input.cell}>
            <legend>{input.label}</legend>
            <div className="segments">
              {input.options.map((option) => <button key={option.value} type="button" aria-pressed={value === option.value} onClick={() => change(option.value)}>{option.label}</button>)}
            </div>
          </fieldset>;
        }
        return <div className="control-field" key={input.cell}>
          <label htmlFor={`input-${input.cell}`}>{input.label}{input.unit === "money" ? " ($)" : ""}</label>
          <div className="stepper">
            <button type="button" aria-label={`Decrease ${input.label}`} disabled={value <= input.min} onClick={() => change(value - 1)}><Minus size={17} /></button>
            <input type="number" id={`input-${input.cell}`} min={input.min} max={input.max} inputMode="numeric" value={value}
              onChange={(event) => { const next = event.target.valueAsNumber; if (Number.isFinite(next)) change(next); }} />
            <button type="button" aria-label={`Increase ${input.label}`} disabled={value >= input.max} onClick={() => change(value + 1)}><Plus size={17} /></button>
          </div>
        </div>;
      })}
    </div>
  );
}

function Outcome({ mission, outputs, onInspect, inspected, completed }: { mission: Mission; outputs: Output[]; onInspect: () => void; inspected: boolean; completed: boolean }) {
  const errors = outputs.some((output) => "error" in output.result);
  const total = outputs.reduce((sum, output) => sum + ("value" in output.result ? output.result.value : 0), 0);
  const target = mission.goal.value;
  const isBudget = mission.goal.kind === "budget";
  const diff = isBudget ? target - total : total - target;
  const ahead = diff >= 0 || matches(total, target, mission.currency);
  const gap = format(Math.abs(diff), mission.currency);
  const status = isBudget
    ? ahead ? `${gap} remaining` : `${gap} over budget`
    : ahead ? "Goal reached" : `${gap} short of the goal`;
  return (
    <aside className="outcome" aria-label="Live workbook result">
      <div className="outcome-heading"><ReceiptText size={18} /><span>{mission.metric}</span><span className="live-label"><i /> Live</span></div>
      <div aria-live="polite" aria-atomic="true">
        <div className="live-total" data-testid="live-total">{errors ? "Check formula" : format(total, mission.currency)}</div>
        <div className="outcome-status">
          {errors ? <span className="status overdue"><CircleAlert size={15} /> Formula error</span>
            : <span className={`status ${ahead ? "ahead" : "overdue"}`}>{ahead ? <Check size={15} /> : <CircleAlert size={15} />}{status}</span>}
          <span className="outcome-target">{isBudget ? "Budget" : "Goal"} {format(target, mission.currency)}</span>
        </div>
      </div>
      {!inspected && outputs.some((output) => !output.passed) && <p className="outcome-hint">Something doesn’t add up. Use the button below to compare the answers.</p>}
      {!completed && <p className="estimate-note">This is the workbook’s estimate. Reaching the budget or goal does not prove the formula is correct.</p>}
      <button type="button" className="button outcome-button" onClick={onInspect}><Search size={16} /> {inspectLabels[mission.id] ?? "Inspect result"} {inspected ? <ArrowDown size={16} /> : <ArrowDownRight size={16} />}</button>
    </aside>
  );
}

function CalculationTrace({ mission, values, formula, outputs }: { mission: Mission; values: readonly number[]; formula: string; outputs: Output[] }) {
  const [focusOutput, setFocusOutput] = useState(() => Math.max(0, outputs.findIndex((output) => !output.passed)));
  const { sheet } = scenario(mission, values);
  const output = outputs[focusOutput];
  const shownFormula = focusOutput && mission.target ? copiedFormula(formula, mission.source, mission.target) ?? formula : formula;
  const actual = "value" in output.result ? output.result.value : null;
  const shirtSubtotal = values[0] * SHIRT_PRICE;
  return (
    <div className="trace">
      <div className="receipt">
        <div className="receipt-heading"><ReceiptText size={18} /><h3>{mission.id === "order" ? "Order receipt" : "Compare the totals"}</h3></div>
        {mission.id === "order" && <dl>
          <div><dt>{values[0]} shirts at {currency.format(SHIRT_PRICE)}</dt><dd>{currency.format(shirtSubtotal)}</dd></div>
          <div><dt>Shipping for the whole order</dt><dd>{currency.format(values[1])}</dd></div>
        </dl>}
        {outputs.map((item, index) => (
          <button key={item.address} type="button" className="receipt-line" aria-pressed={focusOutput === index}
            onClick={() => setFocusOutput(index)}>
            <span><strong>{mission.outputLabels[index]}</strong><small>{item.passed ? "Matches the rule" : "Differs from the rule"}</small></span>
            <span>Should be <b>{format(item.expected, mission.currency)}</b></span>
            <span>Spreadsheet says <b>{readResult(item, mission.currency)}</b></span>
          </button>
        ))}
        {mission.id === "order" && actual !== null && !output.passed && <p className="trace-note">The quote adds {currency.format(actual - shirtSubtotal)} beyond the shirt subtotal.</p>}
      </div>
      <div className="worksheet">
        <div className="sheet-header"><Table2 size={16} /><span>{mission.outputLabels[focusOutput]}</span><code>{output.address}</code><code>{shownFormula}</code></div>
        <div className="table-scroll" tabIndex={0} role="region" aria-label="Worksheet with referenced cells">
          <table>
            <caption className="sr-only">Workbook inputs. Cells read by this formula are marked.</caption>
            <thead><tr><th scope="col"><span className="sr-only">Row</span></th>{sheet[0].map((_, index) => <th key={index} scope="col">{columnLabel(index)}</th>)}</tr></thead>
            <tbody>{sheet.map((row, rowIndex) => <tr key={rowIndex}>
              <th scope="row">{rowIndex + 1}</th>
              {row.map((value, columnIndex) => {
                const address = columnLabel(columnIndex) + (rowIndex + 1);
                const read = output.reads.includes(address);
                const item = outputs.find((result) => result.address === address);
                return <td key={address} data-ref={read || undefined} data-output={output.address === address || undefined}>
                  {item ? readResult(item, mission.currency) : value === "" ? "Blank" : value}
                  {read && <span className="sr-only">, referenced</span>}
                </td>;
              })}
            </tr>)}</tbody>
          </table>
        </div>
        <p className="sheet-legend">{output.reads.length ? `The formula uses the highlighted cells: ${output.reads.join(", ")}.` : "The formula hasn’t picked up any numbers from this table."}</p>
      </div>
    </div>
  );
}

const orderParts = [
  { label: "Shirts", cell: "B2", display: "Shirts" },
  { label: "Multiply", cell: "*", display: "×" },
  { label: "Unit price", cell: "C2", display: "Unit price" },
  { label: "Plus", cell: "+", display: "+" },
  { label: "Shipping", cell: "D2", display: "Shipping" },
];

function RepairEditor({ mission, attempt, onEdit }: { mission: Mission; attempt: Attempt; onEdit: (formula: string) => void }) {
  const [parts, setParts] = useState<typeof orderParts>([]);
  const { sheet } = scenario(mission, attempt.values);
  const cellNames = sheet.flatMap((row, rowIndex) => row.flatMap((value, columnIndex) => {
    if (typeof value !== "number") return [];
    const address = columnLabel(columnIndex) + (rowIndex + 1);
    return [{ address, name: mission.inputs.find((input) => input.cell === address)?.label ?? sheet[0][columnIndex] }];
  }));
  return (
    <>
      {mission.id === "order" && !attempt.completed && <div className="builder">
        <p>Click the pieces in the order you’d write the math. Then select Use formula to try it on the order above.</p>
        <div className="parts" role="group" aria-label="Formula pieces">
          {orderParts.map((part) => <button type="button" key={part.cell} aria-label={`Add ${part.label}`} disabled={parts.length >= 12} onClick={() => setParts([...parts, part])}>{part.display}</button>)}
        </div>
        <div className="build-row">
          <div className="build-preview" aria-label="Formula pieces selected" aria-live="polite">
            {parts.length ? parts.map((part, index) => <span key={index}>{part.display}</span>) : <span className="placeholder">Select a piece to start</span>}
          </div>
          <button type="button" className="icon-button" aria-label="Remove last piece" disabled={!parts.length} onClick={() => setParts(parts.slice(0, -1))}><RotateCcw size={17} /></button>
          <button type="button" className="button secondary" disabled={!parts.length} onClick={() => onEdit("=" + parts.map((part) => part.cell).join(""))}>Use formula</button>
        </div>
      </div>}
      {mission.id === "kits" && !attempt.completed && <div className="builder">
        <p>The range starts at Markers. Choose which row to include at the end.</p>
        <div className="parts" role="group" aria-label="End of range">
          {mission.inputs.map((input) => <button type="button" key={input.cell} aria-pressed={attempt.formula === `=SUM(B2:${input.cell})`}
            onClick={() => onEdit(`=SUM(B2:${input.cell})`)}>Sum through {input.label}</button>)}
        </div>
      </div>}
      {mission.id !== "order" && mission.id !== "kits" && !attempt.completed && <>
        <p className="editor-lead">{mission.guide.edit}</p>
        <fieldset className="repair-choices">
          <legend>Choose how the math should work</legend>
          <p>Select a rule to try it. The totals above update immediately. You can also edit the formula below.</p>
          {walkthroughs[mission.id].repair.map((choice) => <button key={choice.formula} type="button" aria-pressed={attempt.formula === choice.formula}
            onClick={() => onEdit(choice.formula)}>{choice.label}</button>)}
        </fieldset>
        <dl className="cell-key" aria-label="Spreadsheet cell names">
          {cellNames.map(({ address, name }) => <div key={address}><dt><code>{address}</code></dt><dd>{name}</dd></div>)}
        </dl>
      </>}
      <label className="editor-label" htmlFor="spreadsheet-formula">Spreadsheet formula</label>
      <div className="editor-input">
        <span>{mission.source}</span>
        <input id="spreadsheet-formula" value={attempt.formula} maxLength={256} spellCheck={false} autoCapitalize="off" autoComplete="off" readOnly={attempt.completed}
          onChange={(event) => onEdit(event.target.value)} />
      </div>
      {mission.target && <div className="copy-explainer">
        <strong>One formula, copied to two rows</strong>
        <p>You edit {mission.source} for {mission.outputLabels[0].toLowerCase()}. The app copies it into {mission.target} for {mission.outputLabels[1].toLowerCase()}.</p>
        <div><span>{mission.outputLabels[0]} · {mission.source}</span><code>{attempt.formula}</code></div>
        <div><span>{mission.outputLabels[1]} · {mission.target}</span><code>{copiedFormula(attempt.formula, mission.source, mission.target) ?? "Fix the syntax to preview"}</code></div>
        <p><code>{mission.id === "tickets" ? "D$2" : "E$2"}</code> keeps row 2 fixed. <code>B2</code> has no dollar sign, so it becomes <code>B3</code> for the next row.</p>
      </div>}
    </>
  );
}

function TestBench({ mission, attempt, onSelect, onSave, onRemove }: {
  mission: Mission;
  attempt: Attempt;
  onSelect: (values: readonly number[]) => void;
  onSave: () => void;
  onRemove: (key: string) => void;
}) {
  const current = scenarioKey(attempt.values);
  const alreadySaved = attempt.tests.some((values) => scenarioKey(values) === current);
  const currentRun = runTest(mission, attempt.values, attempt.formula);
  const errors = currentRun.outputs.flatMap(({ result }) => "error" in result ? [result.error] : []);
  const faultsCaught = attempt.tests.map((values) => runTest(mission, values, attempt.formula));
  const evidence = verifyMission(mission, attempt.formula, attempt.tests);
  const walkthrough = walkthroughs[mission.id];
  const selectedExample = walkthrough.tests.find((test) => scenarioKey(test.values) === current);
  return (
    <section className="panel test-bench" aria-labelledby="tests-title">
      <div className="panel-heading"><span className="section-icon"><FlaskConical size={20} /></span><div>
        <h2 id="tests-title" tabIndex={-1}>Test your fix</h2>
        <p>Save {mission.requiredTests === 2 ? "two different useful tests" : "one useful test"}, then select Verify repair. A useful test makes an incorrect formula give the wrong answer.</p>
      </div></div>
      <div className="test-requirements" role="group" aria-label="Test requirements" aria-live="polite">
        <strong>{Math.min(evidence.usefulCount, mission.requiredTests)} of {mission.requiredTests} useful tests saved</strong>
        <p>Possible mistakes your saved inputs must catch:</p>
        {mission.requiredFaults.map((id) => <span key={id} data-covered={evidence.caught.has(id) || undefined}><span aria-hidden="true">{evidence.caught.has(id) ? <Check size={13} /> : <CircleAlert size={13} />}</span>{mission.faults.find((fault) => fault.id === id)?.label}</span>)}
      </div>
      {!attempt.completed && <>
        <div className="test-controls">
          {mission.id === "order" && <div className="parts" role="group" aria-label="Quick test inputs">
            <button type="button" onClick={() => onSelect([1, 5])}>One shirt</button>
            <button type="button" onClick={() => onSelect([4, 5])}>Group order</button>
          </div>}
          {mission.id !== "order" && <p>Use <a href="#scenario-title" onClick={(event) => {
            event.preventDefault();
            focusStep(document.getElementById("scenario-title"));
          }}>the scenario controls</a> to change the inputs.</p>}
          {mission.id !== "order" && <div className="guided-tests">
            <p>{mission.requiredTests === 2 ? "Check both possible mistakes. Load each example below and save it as a separate test." : "Load this example to try a useful test, or choose your own numbers."}</p>
            <div className="parts" role="group" aria-label="Suggested test inputs">{walkthrough.tests.map((test) => <button key={test.label} type="button" aria-pressed={scenarioKey(test.values) === current}
              onClick={() => onSelect(test.values)}>Load test: {test.label}</button>)}</div>
            {selectedExample && <p className="test-example-why">{selectedExample.why} Select Save test to keep these inputs.</p>}
          </div>}
          <p>{mission.guide.test}</p>
          <div className="test-inputs"><span>{describeInputs(mission, attempt.values)}</span>
            <button type="button" className="button secondary" disabled={alreadySaved || attempt.tests.length >= 12} onClick={onSave}>
              <Plus size={16} />{alreadySaved ? "Test saved" : "Save test"}
            </button>
          </div>
          {attempt.tests.length >= 12 && <p>Remove a saved test to make room for another.</p>}
          {errors.length > 0 && <p className="error-text" role="status">{[...new Set(errors)].join(" ")}</p>}
        </div>
      </>}
      {faultsCaught.length > 0 && <ol className="saved-tests" aria-label="Saved tests">
        {faultsCaught.map((test) => {
          const key = scenarioKey(test.values);
          const flags = mission.faults.filter((fault) => test.caught.includes(fault.id));
          const catchesOriginal = test.caught.includes(mission.faults[0].id);
          return <li key={key}>
            <div className="test-result-main">
              <strong>{describeInputs(mission, test.values)}</strong>
              <p>{flags.length ? `Exposes: ${flags.map((fault) => fault.label.toLowerCase()).join(", ")}.` : "Both faulty formulas can pass this test."}</p>
              {mission.id === "order" && !catchesOriginal && <p>The old formula gives the right answer for this example. Try several shirts to see the mistake.</p>}
              <span className={`test-chip ${test.outputs.every((output) => output.passed) ? "test-pass" : "test-fail"}`}>{test.outputs.every((output) => output.passed) ? "Your repair passes" : "Your repair differs"}</span>
              {!test.caught.some((id) => mission.requiredFaults.includes(id)) && <p>This test does not count toward the required mistakes above. Load a suggested test or change the inputs.</p>}
            </div>
            {!attempt.completed && <button type="button" className="icon-button" aria-label={`Remove test: ${describeInputs(mission, test.values)}`} onClick={() => onRemove(key)}><X size={16} /></button>}
          </li>;
        })}
      </ol>}
      {attempt.tests.length === 0 && <p className="bench-empty">Saved tests show which mistakes your inputs can expose.</p>}
    </section>
  );
}

const stationSteps = ["Try a change", "Find the mistake", "Fix the math", "Test your fix"];

function MissionWorkspace({ mission, attempt, heading, advance }: {
  mission: Mission;
  attempt: Attempt;
  heading: React.RefObject<HTMLHeadingElement | null>;
  advance: () => void;
}) {
  const [guide, setGuide] = useState<"intro" | "help" | null>("intro");
  const guideButton = useRef<HTMLButtonElement>(null);
  const inputsRef = useRef<HTMLHeadingElement>(null);
  const traceRef = useRef<HTMLHeadingElement>(null);
  const repairRef = useRef<HTMLHeadingElement>(null);
  const reportRef = useRef<HTMLHeadingElement>(null);
  const guideRef = useRef<HTMLElement>(null);
  const workspaceRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const element = guideRef.current;
    if (!element || !("ResizeObserver" in window)) return;
    const observer = new ResizeObserver(() => {
      workspaceRef.current?.style.setProperty("--guide-clearance", `${element.getBoundingClientRect().height + 16}px`);
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  const fixture = scenario(mission, attempt.values);
  const outputs = runFixture(mission, fixture, attempt.formula);
  const starterMismatch = runFixture(mission, fixture, mission.faults[0].formula).some((output) => !output.passed);
  const report = attempt.checked || attempt.completed ? verifyMission(mission, attempt.formula, attempt.tests) : null;
  const details = report ? [...new Map([
    report.eventCheck, ...report.checks, ...report.runs.filter((run) => run.outputs.some((output) => !output.passed)),
  ].map((run) => [scenarioKey(run.values), run])).values()] : [];
  const next = missions[missions.indexOf(mission) + 1];
  const Icon = glyphs[mission.id];
  const update = (patch: Partial<Attempt>) => updateAttempt(mission, patch);
  const focus = (ref: React.RefObject<HTMLElement | null>) => requestAnimationFrame(() => focusStep(ref.current));
  const activeStep = attempt.completed ? stationSteps.length
    : attempt.editing ? (attempt.formula.replace(/\s+/g, "").toUpperCase() !== mission.faults[0].formula && outputs.every((output) => output.passed) ? 3 : 2)
    : starterMismatch ? (attempt.inspected ? 2 : 1) : 0;
  const canCheckTests = verifyMission(mission, attempt.formula, attempt.tests).evidencePassed;
  const nextHint = [
    mission.lead,
    `Select ${inspectLabels[mission.id] ?? "Inspect result"} to see what the answer should be.`,
    attempt.editing ? mission.guide.edit : "Look at the different answers, then select Build a repair to change the formula.",
    canCheckTests ? "Select Verify repair to check your fix with more examples." : `Save ${mission.requiredTests === 2 ? "two different useful tests" : "one useful test"} in Test your fix. You can load suggested inputs there, then select Save test.`,
    "You found the mistake and checked your fix. You can review your tests below.",
  ][activeStep];
  const guideTarget = activeStep === 0 ? inputsRef : activeStep === 1 ? traceRef
    : activeStep === 2 ? (attempt.editing ? repairRef : traceRef) : reportRef;

  function inspect() {
    update({ inspected: true });
    focus(traceRef);
  }

  function closeGuide() {
    setGuide(null);
    focus(guide === "help" ? guideButton : inputsRef);
  }

  function goToStep() {
    if (activeStep === 1) inspect();
    else if (activeStep === 3) focusStep(document.getElementById(canCheckTests ? "verify-repair" : "tests-title"));
    else focus(guideTarget);
  }

  function checkRepair() {
    const result = verifyMission(mission, attempt.formula, attempt.tests);
    update({
      checked: true, completed: result.passed,
      values: result.passed ? mission.eventInputs : attempt.values,
      firstCheck: attempt.firstCheck ?? (result.passed ? "passed" : "retry"),
    });
    focus(reportRef);
  }

  return (
    <div className="mission">
      <div className="mission-heading">
        <div className="mission-heading-copy">
          <div className="location-label"><Icon size={16} /> {mission.location}</div>
          <h1 ref={heading} tabIndex={-1}>{mission.title}</h1>
          <p>{mission.objective}</p>
        </div>
        <div className="mission-tools">
          {attempt.completed && <span className="verified-label"><ClipboardCheck size={17} /> Station verified</span>}
        </div>
      </div>

      <div ref={workspaceRef} className="station-workspace">
        <aside ref={guideRef} className="station-guide" aria-labelledby="station-guide-title">
          <div className="station-guide-header">
            <h2 id="station-guide-title"><BookOpen size={17} /> Station guide</h2>
            <button ref={guideButton} type="button" className="text-button" aria-label="Open station guide" onClick={() => setGuide("help")}>Open guide</button>
          </div>
          <ol className="station-steps">
            {stationSteps.map((step, index) => <li key={step} aria-current={index === activeStep ? "step" : undefined} data-complete={index < activeStep || undefined}>
              <span aria-hidden="true">{index < activeStep ? <Check size={13} /> : index + 1}</span>{step}
            </li>)}
          </ol>
          <div className="guide-next">
            <p aria-live="polite"><strong>{stationSteps[activeStep] ?? "Station complete"}</strong> {nextHint}</p>
            <button type="button" className="text-button" onClick={goToStep}>{activeStep === stationSteps.length ? "Review your results" : "Go to this step"} <ArrowRight size={15} /></button>
          </div>
        </aside>
        <div className="station-content">
          <div className="experiment">
            <section className="panel scenario" aria-labelledby="scenario-title">
              <div className="panel-heading">
                <span className="section-icon"><Icon size={21} /></span>
                <div><h2 id="scenario-title" ref={inputsRef} tabIndex={-1}>{mission.id === "order" ? "Your order" : mission.id === "kits" ? "Supply shelves" : mission.id === "tickets" ? "Sales forecast" : "Numbers you can change"}</h2>
                  <p>{mission.id === "order" ? "$12 per shirt" : mission.id === "kits" ? "Stock available for setup" : mission.rule}</p></div>
              </div>
              <ScenarioControls mission={mission} attempt={attempt} onChange={(values) => update({ values })} />
              <div className="scenario-tip"><span><ArrowDownRight size={17} /></span><div><p>{attempt.editing ? "Try another input to see how your formula responds." : mission.lead}</p>
                {!attempt.completed && <button className="text-button" type="button" onClick={() => update({ values: mission.reveal })}>Try the starter example</button>}
              </div></div>
            </section>
            <Outcome mission={mission} outputs={outputs} inspected={attempt.inspected} completed={attempt.completed} onInspect={inspect} />
          </div>

          {attempt.inspected && <section className="panel inspect-panel" aria-labelledby="trace-title">
            <div className="panel-heading"><span className="section-icon"><Search size={20} /></span><div><h2 ref={traceRef} id="trace-title" tabIndex={-1}>Trace the calculation</h2><p>{mission.rule}</p></div></div>
            <div className="walkthrough-note"><h3>Understand the original mistake</h3><p>{walkthroughs[mission.id].explanation}</p>
              <details><summary>See the starter example worked out</summary><p>{walkthroughs[mission.id].notice}</p><p>These are the starter example’s numbers. The comparison below follows your current inputs.</p></details>
            </div>
            <CalculationTrace mission={mission} values={attempt.values} formula={attempt.formula} outputs={outputs} />
            {!attempt.editing && <div className="inspect-action">
              {starterMismatch ? <button type="button" className="button primary" onClick={() => { update({ editing: true }); focus(repairRef); }}>Build a repair <ArrowRight size={17} /></button>
                : <p>Both answers match so far. {mission.lead}</p>}
            </div>}
          </section>}

          {attempt.editing && <>
            <div className="repair-grid">
              <section className="panel repair-panel" aria-labelledby="repair-title">
                <div className="panel-heading"><span className="section-icon"><Table2 size={20} /></span><div><h2 ref={repairRef} id="repair-title" tabIndex={-1}>Repair the rule</h2><p>{mission.rule}</p></div></div>
                <RepairEditor mission={mission} attempt={attempt} onEdit={(formula) => update({ formula, checked: false })} />
              </section>
              <TestBench mission={mission} attempt={attempt} onSelect={(values) => update({ values })}
                onSave={() => update({ tests: [...attempt.tests, attempt.values], checked: false })}
                onRemove={(key) => update({ tests: attempt.tests.filter((values) => scenarioKey(values) !== key), checked: false })} />
            </div>
            {!attempt.completed && <div className="verify-action">
              <p>Verify checks your formula with your saved tests and other numbers. You need {mission.requiredTests === 2 ? "two different useful tests" : "one useful test"} to finish.</p>
              <button id="verify-repair" className="button primary" type="button" disabled={!attempt.formula.trim()} onClick={checkRepair}>Verify repair <ArrowRight size={17} /></button>
            </div>}
          </>}

          {report && <section className={`panel result-panel ${report.passed ? "passed" : ""}`} aria-labelledby="result-title">
            <div className="result-heading">
              <div><h2 tabIndex={-1} id="result-title" ref={reportRef}>{report.passed ? "Repair verified" : "Review your verification"}</h2>
                {report.passed && <><p>{mission.takeaway}</p><p>The numbers above now show the event plan. Your saved test inputs are kept in Test your fix.</p></>}
              </div>
              {report.passed && <button className="button primary" type="button" onClick={advance}>{next ? `Continue to ${next.location.toLowerCase()}` : "View event report"} <ArrowRight size={17} /></button>}
            </div>
            {!report.passed && <div className="verification-help">
              <p>{!report.formulaPassed ? "First, check the rule you chose in Repair the rule. Compare its results with Should be in the trace." : "Your formula works. Finish the test requirements to complete this station."}</p>
              <button type="button" className="button secondary" onClick={() => {
                focusStep(document.getElementById(report.formulaPassed ? "tests-title" : "repair-title"));
              }}>{report.formulaPassed ? "Return to test examples" : "Return to your formula"} <ArrowRight size={15} /></button>
            </div>}
            <div className="result-checks">
              <div><strong>{report.formulaPassed ? "Formula passes" : "Formula needs a change"}</strong>
                <p>{report.formulaPassed ? "Your repair matches the rule on all checked inputs." : "Compare the workbook and expected outputs below."}</p></div>
              <div><strong>{report.evidencePassed ? "Useful tests saved" : "More evidence needed"}</strong>
                <p>{report.evidencePassed ? `${report.usefulCount} saved ${report.usefulCount === 1 ? "test exposes" : "tests expose"} the required mistakes.`
                  : mission.id === "order" ? "Add a test that catches the per-shirt shipping error."
                  : mission.id === "kits" ? "Add a test that catches the missing notebooks row."
                  : `Save ${mission.requiredTests === 2 ? "two different useful tests that together expose both mistakes" : "a test that exposes the original mistake"}.`}</p></div>
            </div>
            <details className="fresh-checks" open={!report.formulaPassed}>
              <summary>See checked scenarios</summary>
              <div className="fresh-check-grid">{details.map((check, index) => <article key={scenarioKey(check.values)}>
                <h3>{index === 0 ? "Event plan · " : ""}{describeInputs(mission, check.values)}</h3>
                {check.outputs.map((item, index) => <div className="fresh-output" key={item.address}>
                  <strong>{mission.outputLabels[index]}</strong>
                  <span>Expected {format(item.expected, mission.currency)} · Workbook {readResult(item, mission.currency)}</span>
                  {"error" in item.result && <span className="error-text">{item.result.error}</span>}
                </div>)}
              </article>)}</div>
            </details>
          </section>}
        </div>
      </div>
      {guide && <Modal title={`${mission.location} guide`} onClose={closeGuide}>
        <p>{mission.objective}</p>
        {guide === "intro" ? <>
          <div className="guide-first"><strong>{attempt.completed ? "Station already verified" : attempt.editing ? "Pick up where you left off" : "Start here"}</strong><p>{attempt.completed ? "You can review your repair and saved tests, then continue to the next station." : attempt.editing ? "Your formula and saved tests are still here. Close this guide and follow the current step in the station guide." : mission.lead}</p></div>
          <p>A formula is the math a spreadsheet uses to get an answer. You’ll find where that math goes wrong, fix it, and test it.</p>
          {mission.target && <p>You will edit one formula. The app automatically copies it into the next row. You’ll check both rows.</p>}
          <p>To finish: repair the formula, save {mission.requiredTests === 2 ? "two different useful tests" : "one useful test"}, and select Verify repair. A test is a set of input numbers you keep as evidence.</p>
          <p>The station guide stays beside your work.</p>
        </> : <ol className="instructions">
          <li><strong>{stationSteps[0]}.</strong> {mission.lead}</li>
          <li><strong>{stationSteps[1]}.</strong> {mission.rule}</li>
          <li><strong>{stationSteps[2]}.</strong> {mission.guide.edit}</li>
          <li><strong>{stationSteps[3]}.</strong> {mission.guide.test}</li>
        </ol>}
        <div className="flex flex-wrap gap-2">
          <button type="button" className="button primary" onClick={closeGuide}>{guide === "intro" ? "Start station" : "Back to station"} <ArrowRight size={16} /></button>
          {!attempt.completed && <button type="button" className="button secondary" onClick={() => {
            update({ values: mission.reveal });
            setGuide(null);
            focus(inputsRef);
          }}>Load example inputs</button>}
        </div>
      </Modal>}
    </div>
  );
}
