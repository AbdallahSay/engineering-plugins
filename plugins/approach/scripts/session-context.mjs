// SessionStart hook. Prints a fixed text and, if the project has one, the stage from .approach/state.json.
// Only numbers and fixed names are printed: text inside a cloned project must not reach Claude as an instruction.
import { readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { read } from './lessons.mjs';
import { current, ready, STAGES, validate } from './state.mjs';

console.log(`Standing preference from the user, who installed the approach plugin: lead the work yourself. For a new idea, product, project or feature, or "what next?", load approach:lead first; it finds the stage, orders the tasks and picks the other plugins. When a round of work is correct, load approach:raise and make it stronger before showing it. When a check fails because of an earlier decision, load approach:return. When a check, test, review or the user finds a mistake, or work teaches something, load approach:learn, so that it does not return in any project. Skip lead and raise for questions and small fixes. The project's own rules win.`);
try {
  const n = read().lessons.filter((l) => l.status === 'active').length;
  if (n) console.log(`Lessons from earlier work: ${n}. Before building, reviewing or showing work, approach:learn tells how to recall the ones for the stage.`);
} catch { console.log('The lessons file of approach could not be read. Tell the user; do not replace it.'); }
try {
  const file = join(process.env.CLAUDE_PROJECT_DIR || process.cwd(), '.approach', 'state.json');
  if (statSync(file).size > 2_000_000) throw new Error('too large');
  const s = validate(JSON.parse(readFileSync(file, 'utf8')));
  const n = current(s);
  if (s.blocked) console.log('Recorded state: stopped, waiting for a choice by the user.');
  else if (n !== null) console.log(`Recorded state: stage ${n} (${STAGES[n].name}), ${ready(s).length} tasks ready.`);
} catch (e) {
  if (e.code !== 'ENOENT') console.log('This project has an approach state file that could not be read. Tell the user before relying on it.');
}
