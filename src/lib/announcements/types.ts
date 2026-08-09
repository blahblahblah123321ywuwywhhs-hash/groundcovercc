export type AnnouncementKind = "video" | "live";

export interface Announcement {
  id: string;
  kind: AnnouncementKind;
  title: string;
  body?: string;
  mediaUrl: string;
  authorUserId: string;
  authorName: string;
  authorImage?: string | null;
  isLive: boolean;
  createdAt: number;
  updatedAt: number;
}

export interface CreateAnnouncementInput {
  kind: AnnouncementKind;
  title: string;
  body?: string;
  mediaUrl: string;
  isLive?: boolean;
}
