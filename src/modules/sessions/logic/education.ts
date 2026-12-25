/** Order and grouping of the educational notes (texts live in the locale files). */
export const EDUCATION: { id: string; group: string; estimate: boolean }[] = [
  { id: 'v1', group: 'volume', estimate: true },
  { id: 'v2', group: 'volume', estimate: true },
  { id: 'v3', group: 'volume', estimate: true },
  { id: 'v4', group: 'volume', estimate: false },
  { id: 'b1', group: 'behavior', estimate: false },
  { id: 'b2', group: 'behavior', estimate: false },
  { id: 'b3', group: 'behavior', estimate: false },
  { id: 'b4', group: 'behavior', estimate: false },
  { id: 't1', group: 'tips', estimate: false },
  { id: 't2', group: 'tips', estimate: false },
  { id: 't3', group: 'tips', estimate: false },
  { id: 't4', group: 'tips', estimate: false },
];
