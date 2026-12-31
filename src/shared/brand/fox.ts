// Pipo avatars. The id is the recipe: "fox-" plus one digit per trait, so the same id always draws the same Pipo and a
// different id always differs in at least one visible trait. The database lets only one person hold an id. The prefix
// and length are the ones the database already accepts, and ids chosen before 0.18.0.4 still draw a Pipo.

/** How many choices each trait has, in the order they are written into the id. */
export const FOX_TRAITS = {
  /** The expression, one of the drawings from Pipo's character sheets. */
  face: 16,
  color: 8,
  back: 12,
  wear: 9,
} as const;
export type FoxTrait = keyof typeof FOX_TRAITS;
export type FoxRecipe = Record<FoxTrait, number>;

const KEYS = Object.keys(FOX_TRAITS) as FoxTrait[];
const BASE = 36;
/** No trait of any version had more choices than this. */
const HIGHEST = 16;

export const foxId = (recipe: FoxRecipe): string =>
  `fox-${KEYS.map((k) => recipe[k].toString(BASE)).join('')}0000`;

/** The recipe of an id, or null when it is not a fox id. */
export function parseFox(id: string | null | undefined): FoxRecipe | null {
  if (!id || !/^fox-[0-9a-f]{8}$/.test(id)) return null;
  const out = {} as FoxRecipe;
  for (const [i, k] of KEYS.entries()) out[k] = parseInt(id[4 + i]!, HIGHEST) % FOX_TRAITS[k];
  return out;
}

/** Small seeded generator (mulberry32), so one person sees the same choices until asking for new ones. */
function random(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), a | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const hash = (text: string): number => {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
};

/** `count` different foxes for this person. A new `round` gives a new set. */
export function foxChoices(userId: string, round: number, count = 12): string[] {
  const next = random(hash(`${userId}:${round}`));
  const found = new Set<string>();
  for (let tries = 0; found.size < count && tries < count * 20; tries++) {
    const recipe = {} as FoxRecipe;
    for (const k of KEYS) recipe[k] = Math.floor(next() * FOX_TRAITS[k]);
    found.add(foxId(recipe));
  }
  return [...found];
}
