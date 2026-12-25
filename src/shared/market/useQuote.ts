import { useCallback, useSyncExternalStore } from 'react';
import { getQuote, subscribeQuote } from './quotes';
import type { Quote, SymbolId } from './quotes';

/** The live quote of one symbol; polling runs only while a component uses it. */
export function useQuote(symbol: SymbolId): Quote {
  const subscribe = useCallback((listener: () => void) => subscribeQuote(symbol, listener), [symbol]);
  const read = () => getQuote(symbol);
  return useSyncExternalStore(subscribe, read, read);
}
