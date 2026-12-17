import { APPLICATION_STAGES, canTransition, type ApplicationStage } from "./status";

export type ImportedApplicationEvent = {
  externalId?: string;
  fromStatus?: ApplicationStage;
  toStatus: ApplicationStage;
  occurredAt: string;
  note?: string;
};
export type ReconcileResult = {
  finalStatus: ApplicationStage;
  accepted: ImportedApplicationEvent[];
  duplicates: ImportedApplicationEvent[];
  conflicts: { event: ImportedApplicationEvent; reason: string }[];
};

/** Stable fallback identity for imports that do not provide a source event ID. */
export function applicationEventKey(event: ImportedApplicationEvent): string {
  if (event.externalId?.trim()) return "external:" + event.externalId.trim();
  return [
    event.fromStatus ?? "UNKNOWN", event.toStatus,
    new Date(event.occurredAt).toISOString(),
    (event.note ?? "").trim().toLowerCase(),
  ].join("|");
}

/**
 * Idempotently reconcile an imported event batch against an application.
 * The caller persists accepted events and final status in one DB transaction.
 * Invalid dates, duplicate IDs, illegal transitions and stale fromStatus values
 * are reported instead of silently mutating the application.
 */
export function reconcileApplicationEvents(
  initialStatus: ApplicationStage,
  incoming: ImportedApplicationEvent[],
  alreadyProcessedKeys: Iterable<string> = [],
): ReconcileResult {
  const seen = new Set(alreadyProcessedKeys);
  const accepted: ImportedApplicationEvent[] = [];
  const duplicates: ImportedApplicationEvent[] = [];
  const conflicts: ReconcileResult["conflicts"] = [];
  let current = initialStatus;
  const ordered = [...incoming].sort((a, b) => Date.parse(a.occurredAt) - Date.parse(b.occurredAt));

  for (const event of ordered) {
    const timestamp = Date.parse(event.occurredAt);
    if (!Number.isFinite(timestamp)) {
      conflicts.push({ event, reason: "Invalid event timestamp." });
      continue;
    }
    const key = applicationEventKey(event);
    if (seen.has(key)) {
      duplicates.push(event);
      continue;
    }
    if (event.fromStatus && event.fromStatus !== current) {
      conflicts.push({ event, reason: `Stale event: expected current status ${current}, received ${event.fromStatus}.` });
      continue;
    }
    if (!APPLICATION_STAGES.includes(event.toStatus) || !canTransition(current, event.toStatus)) {
      conflicts.push({ event, reason: `Illegal status transition: ${current} -> ${event.toStatus}.` });
      continue;
    }
    accepted.push(event);
    seen.add(key);
    current = event.toStatus;
  }
  return { finalStatus: current, accepted, duplicates, conflicts };
}
