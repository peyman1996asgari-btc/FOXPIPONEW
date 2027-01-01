/** The videos shipped in public/fox. "green" ones have their background removed while they play. */
export const CLIPS = {
  journal: { file: 'fox/journal.mp4', green: true },
  education: { file: 'fox/education.mp4', green: true },
  analysis: { file: 'fox/analysis.mp4', green: true },
  mission: { file: 'fox/mission.mp4', green: false, poster: 'fox/mission.jpg' },
} as const;

export const clipUrl = (file: string): string => `${import.meta.env.BASE_URL}${file}`;
