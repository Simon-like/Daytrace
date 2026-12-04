export const categoryLabels = {
  tech: "技术",
  life: "生活",
  reflection: "随想",
} as const;

export type PostPreview = {
  id: string;
  title: string;
  category: keyof typeof categoryLabels;
  summary?: string;
  date: string;
  readingMinutes: number;
  hasRevisions: boolean;
};
