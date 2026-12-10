export type WorldVisibility = "private" | "unlisted" | "public";
export type WorldStatus = "draft" | "processing" | "published" | "archived";

export interface WorldSummary {
  id: string;
  creatorId: string;
  title: string;
  description?: string;
  thumbnailUrl?: string;
  visibility: WorldVisibility;
  status: WorldStatus;
  updatedAt: string;
}
