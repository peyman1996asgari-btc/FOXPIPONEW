export type Strength = 'weak' | 'medium' | 'strong';

const classesOf = (pw: string): number =>
  [/[a-z]/, /[A-Z]/, /[0-9]/, /[^A-Za-z0-9]/].filter((re) => re.test(pw)).length;

/**
 * A hint for the person, never a security check (the server and the length rule decide).
 * weak: shorter than 10, or only one kind of character. strong: 14 or more with three kinds, or 12 or more with all four.
 * Kinds: lowercase a-z, uppercase A-Z, digits, symbols.
 */
export function passwordStrength(pw: string): Strength | null {
  if (!pw) return null;
  const classes = classesOf(pw);
  if (pw.length < 10 || classes < 2) return 'weak';
  if ((pw.length >= 14 && classes >= 3) || (pw.length >= 12 && classes === 4)) return 'strong';
  return 'medium';
}
