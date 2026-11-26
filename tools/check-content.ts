import { locales } from "../src/content";
import { findTodos } from "../src/content/todo";

let failed = false;
for (const [lang, content] of Object.entries(locales)) {
  const todos = findTodos(content, lang);
  for (const todo of todos) {
    console.error(`TODO  ${todo.path}  ->  ${todo.label}`);
    failed = true;
  }
}

if (failed) {
  console.error("\nUnresolved content markers remain. Fill them in before a release build.");
  process.exit(1);
}
console.log("Content check passed: no unresolved Todo markers.");
