import type { EventMap, EventType } from '@/contracts/events';
import { reportError } from '@/core/errors/report';

type Handler<T extends EventType> = (payload: EventMap[T]) => void;

const handlers = new Map<EventType, Set<Handler<EventType>>>();

/** Synchronous, typed event bus. The only allowed channel between modules. A throwing handler is reported and the others still run. */
export const bus = {
  emit<T extends EventType>(type: T, payload: EventMap[T]): void {
    for (const handler of [...(handlers.get(type) ?? [])]) {
      try {
        handler(payload);
      } catch (error) {
        reportError(error, { code: `EVENT_HANDLER_${type}` });
      }
    }
  },
  /** Returns the function that removes this listener. */
  on<T extends EventType>(type: T, handler: Handler<T>): () => void {
    const set = handlers.get(type) ?? new Set();
    set.add(handler as Handler<EventType>);
    handlers.set(type, set);
    return () => {
      set.delete(handler as Handler<EventType>);
    };
  },
};

/** Test helper: removes every listener. */
export function clearBusForTests(): void {
  handlers.clear();
}
