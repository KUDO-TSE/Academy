// Writes PENDING.md from the Launch items in the code (server/launch.js, server/launch-q1.js), in full, so the two
// never drift: run `npm run pending` after changing a Launch item. Items closed in the code (a `closed` note) are left
// out. Items closed in the app (a note on the Launch page) live in the database only: the Launch page is the live list.
import { writeFileSync } from 'node:fs';
import { ITEMS, GROUPS, LAUNCH_DATE } from '../server/launch.js';

const WHO = { any: 'Any admin', nils: 'Nils or Jack', trainer: 'The KUDO Trainer', claude: 'Claude builds it' };
const title = new Map(ITEMS.map((i) => [i.key, i.title]));
const open = ITEMS.filter((i) => !i.closed);
const line = (i) => {
  const parts = [`- **${i.title}** (${WHO[i.who] || i.who}, due ${i.due})`];
  if (i.waits?.length) parts.push(`  Waits for: ${i.waits.map((k) => title.get(k) || k).join('; ')}.`);
  if (i.what) parts.push(`  ${i.what}`);
  if (i.how) parts.push(`  How: ${i.how}`);
  if (i.doneWhen) parts.push(`  Done when: ${i.doneWhen}`);
  if (i.questions) parts.push(`  Questions for ${i.to}:`, ...i.questions.map((q, n) => `  ${n + 1}. ${q}`));
  return parts.join('\n');
};
const out = [`# KUDO Academy: pending items`, '',
  `Generated from the Launch items in the code (\`npm run pending\`). Reveal: ${LAUNCH_DATE}. The live list is the **Launch** page in the Academy (admins): items closed there with a note may not show as closed here. Pasting "Copy the updates for Claude" from the Launch page gives the live state.`, '',
  `${open.length} open items in the code.`, ''];
for (const [key, label, about] of GROUPS) {
  const items = open.filter((i) => i.grp === key).sort((a, b) => a.due.localeCompare(b.due));
  if (!items.length) continue;
  out.push(`## ${label}`, '', about, '', ...items.map(line), '');
}
writeFileSync(new URL('../PENDING.md', import.meta.url), out.join('\n'));
console.log(`PENDING.md: ${open.length} open items`);
