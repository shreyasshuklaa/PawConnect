import "./ApplicationTimeline.css";

function timestamp(value) {
  if (!value || Number.isNaN(Date.parse(value))) return null;
  return <time dateTime={value}>{new Date(value).toLocaleString("en-IN", {
    day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit",
  })}</time>;
}

export default function ApplicationTimeline({ application }) {
  const { status, submittedAt, createdAt, reviewedAt } = application;
  const pending = status === "pending";
  const cancelled = status === "cancelled";
  const outcome = { approved: "Approved", rejected: "Rejected", cancelled: "Cancelled" }[status];
  const steps = [
    ["Submitted", timestamp(submittedAt || createdAt), "done"],
    ...cancelled ? [] : [[pending ? "Awaiting review" : "Reviewed by shelter", null, pending ? "current" : "done"]],
    [outcome || "Decision", pending ? "Not yet decided" : !cancelled && timestamp(reviewedAt), pending ? "future" : status],
  ];
  return <ol className="adoption-track" aria-label="Application progress">
    {steps.map(([label, detail, state]) => (
      <li key={label} data-step={state} aria-current={state === "current" || state === status ? "step" : undefined}>
        <span aria-hidden="true">{({ current: "…", future: "○", rejected: "×", cancelled: "–" })[state] || "✓"}</span>
        <div><b>{label}</b>{detail && <small>{detail}</small>}</div>
      </li>
    ))}
  </ol>;
}
