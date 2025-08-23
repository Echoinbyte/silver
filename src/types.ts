export interface Note {
  id: string;
  name: string;
  title: string;
  priority: "low" | "medium" | "high";
  reviewDays: string[];
  labels: string[];
  status: "ACTIVE" | "ARCHIVED";
  content?: string;
  createdAt?: string;
  updatedAt?: string;
}
