/**
 * Marks a fact that is not known yet. Dev builds render it visibly,
 * and `bun run build:release` fails while any marker remains.
 */
export interface TodoMarker {
  readonly __todo: true;
  readonly label: string;
}

export const Todo = (label: string): TodoMarker => ({ __todo: true, label });

export const isTodo = (value: unknown): value is TodoMarker =>
  typeof value === "object" && value !== null && (value as { __todo?: unknown }).__todo === true;

export interface TodoFinding {
  path: string;
  label: string;
}

/** Walks any content tree and lists every unresolved marker with its path. */
export function findTodos(value: unknown, path = "content"): TodoFinding[] {
  if (isTodo(value)) return [{ path, label: value.label }];
  if (Array.isArray(value)) return value.flatMap((item, i) => findTodos(item, `${path}[${i}]`));
  if (typeof value === "object" && value !== null) {
    return Object.entries(value).flatMap(([key, child]) => findTodos(child, `${path}.${key}`));
  }
  return [];
}
