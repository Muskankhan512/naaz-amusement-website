export const INQUIRY_STATUSES = [
  "New",
  "Pending",
  "Contacted",
  "Completed",
] as const;

export type InquiryStatus = (typeof INQUIRY_STATUSES)[number];
