import { Suspense, lazy } from 'react';
import type { ComponentType, LazyExoticComponent } from 'react';
import type { Loader, SlotId } from './types';
import { useSlotEntries } from './hooks';

const cache = new WeakMap<Loader, LazyExoticComponent<ComponentType>>();
const lazyOf = (load: Loader) => {
  let c = cache.get(load);
  if (!c) cache.set(load, (c = lazy(load)));
  return c;
};

/** Renders what modules put into a named slot, in their `order`. Renders nothing when no module uses the slot. */
export function Slot({ id }: { id: SlotId }) {
  const entries = useSlotEntries(id);
  if (entries.length === 0) return null;
  return (
    <>
      {entries.map(({ moduleId, entry }) => {
        const Entry = lazyOf(entry.load);
        return (
          <span key={moduleId} data-compact={entry.compact ?? 'bar'} style={{ display: 'contents' }}>
            <Suspense fallback={null}>
              <Entry />
            </Suspense>
          </span>
        );
      })}
    </>
  );
}
