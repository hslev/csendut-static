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

if (!process.env.SITE_URL) {
  console.error("SITE_URL is not set. The canonical link and link previews need the live address.");
  failed = true;
}

if (failed) {
  console.error("\nFix the problems above before a release build.");
  process.exit(1);
}
console.log("Content check passed: no unresolved Todo markers.");
