export type Listener<T> = (value: T) => void;
export type Unsubscribe = () => void;

/** Read-only view of a store. This is what other layers receive. */
export interface ReadableStore<T> {
  get(): T;
  /** Calls `listener` on every change. Returns an unsubscribe function. */
  subscribe(listener: Listener<T>): Unsubscribe;
}

export interface WritableStore<T> extends ReadableStore<T> {
  set(value: T): void;
}

/** Minimal typed observable. Equal primitive values do not notify. */
export function createStore<T>(initial: T): WritableStore<T> {
  let value = initial;
  const listeners = new Set<Listener<T>>();
  return {
    get: () => value,
    set(next) {
      if (Object.is(next, value)) return;
      value = next;
      for (const listener of listeners) listener(value);
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}
