import { z } from "zod";
import { transitionApplication, type ApplicationStatus } from "./status";

export const applicationInputSchema = z.object({
  company: z.string().trim().min(1).max(160),
  roleTitle: z.string().trim().min(1).max(160),
  jobUrl: z.string().url().optional(),
  notes: z.string().max(5000).optional(),
});
export type ApplicationInput = z.infer<typeof applicationInputSchema>;

export type ApplicationRecord = {
  id: string; company: string; roleTitle: string; status: ApplicationStatus;
  jobUrl?: string; nextAction?: string; nextActionAt?: Date;
};
export type ApplicationEventRecord = {
  applicationId: string; fromStatus: ApplicationStatus; toStatus: ApplicationStatus;
  note?: string; occurredAt: Date;
};

/** Pure domain operation; persist the returned record and event together in one DB transaction. */
export function moveApplication(
  application: ApplicationRecord,
  nextStatus: ApplicationStatus,
  note?: string,
): { application: ApplicationRecord; event: ApplicationEventRecord } {
  const transition = transitionApplication(application.status, nextStatus);
  const occurredAt = new Date();
  return {
    application: { ...application, status: transition.to },
    event: {
      applicationId: application.id, fromStatus: transition.from,
      toStatus: transition.to, note: note?.slice(0, 1000), occurredAt,
    },
  };
}

export function applicationBoard(records: ApplicationRecord[]) {
  const columns: Record<ApplicationStatus, ApplicationRecord[]> = {
    SAVED: [], PLANNING: [], APPLIED: [], ASSESSMENT: [],
    INTERVIEW: [], OFFER: [], REJECTED: [], WITHDRAWN: [],
  };
  for (const record of records) columns[record.status].push(record);
  return columns;
}
