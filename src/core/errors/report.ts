export interface ErrorContext {
  moduleId?: string;
  path?: string;
  code?: string;
}

/** The single reporting point (architecture 16). Version 1 writes to the console; an external service later only replaces this function. Never pass personal data in `context`. */
export function reportError(error: unknown, context: ErrorContext = {}): void {
  console.error('[foxpipo]', context, error);
}
