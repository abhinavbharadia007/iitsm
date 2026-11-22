import { useEffect, useState } from 'react';

const DONE = ['RESOLVED', 'VERIFIED', 'CLOSED'];

function formatDuration(ms) {
  const s = Math.floor(Math.abs(ms) / 1000);
  const d = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  if (d > 0) return `${d}d ${h}h ${m}m`;
  if (h > 0) return `${h}h ${m}m ${sec}s`;
  return `${m}m ${sec}s`;
}

function SlaCountdown({ incident }) {
  const done = DONE.includes(incident.status);
  const deadlineIso = incident.resolutionDeadline;
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (done || !deadlineIso) return undefined;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [done, deadlineIso]);

  if (!deadlineIso) return null;
  const deadline = new Date(deadlineIso).getTime();

  if (done) {
    if (!incident.resolvedAt) return <span className="sla-countdown sla-countdown-done">Resolved</span>;
    const met = new Date(incident.resolvedAt).getTime() <= deadline;
    return (
      <span className={`sla-countdown ${met ? 'sla-countdown-ok' : 'sla-countdown-late'}`}>
        {met ? 'Resolved within SLA' : 'Resolved after SLA deadline'}
      </span>
    );
  }

  const remaining = deadline - now;
  if (remaining <= 0) {
    return <span className="sla-countdown sla-countdown-late">Overdue by {formatDuration(remaining)}</span>;
  }

  const windowMs = deadline - new Date(incident.createdAt).getTime();
  const ratio = windowMs > 0 ? remaining / windowMs : 0;
  const tone = ratio > 0.5 ? 'sla-countdown-ok' : 'sla-countdown-warn';
  return <span className={`sla-countdown ${tone}`}>Resolve in {formatDuration(remaining)}</span>;
}

export default SlaCountdown;
