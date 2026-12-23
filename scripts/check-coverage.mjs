import { readFileSync } from "node:fs";

function readSummary(path) {
  return JSON.parse(readFileSync(path, "utf8")).total;
}

const backend = readSummary("backend/coverage/coverage-summary.json");
const frontend = readSummary("frontend/coverage/coverage-summary.json");
const covered = backend.statements.covered + frontend.statements.covered;
const total = backend.statements.total + frontend.statements.total;
const percent = total === 0 ? 0 : (covered / total) * 100;

console.log(`Backend statements: ${backend.statements.pct}%`);
console.log(`Frontend statements: ${frontend.statements.pct}%`);
console.log(`Whole application statements: ${percent.toFixed(2)}%`);

if (backend.statements.pct < 95 || frontend.statements.pct < 95 || percent < 95) {
  console.error("Coverage must stay above 95% for backend, frontend, and the whole application.");
  process.exit(1);
}
