// Drafts written by Claude for an admin to review: recap takeaways, release items from a product recording.
// Only when a person has added ANTHROPIC_API_KEY in Railway. Without it, or when the call fails, the callers fall back to
// the Academy's own drafts. Nothing drafted here reaches a trainee before an admin edits and approves it.

/** True when drafts can use Claude. */
export const claudeOn = () => !!process.env.ANTHROPIC_API_KEY && process.env.AUTO_REVIEW !== 'off';

/** Ask for a JSON answer. Returns the parsed object, or null (no key, error, or no JSON in the answer). */
export async function claudeJSON(system, user, { maxTokens = 2500, timeout = 60000 } = {}) {
  if (!claudeOn()) return null;
  try {
    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST', headers: { 'content-type': 'application/json', 'x-api-key': process.env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01' },
      body: JSON.stringify({ model: process.env.COACH_MODEL || 'claude-sonnet-5-5', max_tokens: maxTokens, system, messages: [{ role: 'user', content: user }] }),
      signal: AbortSignal.timeout(timeout),
    });
    if (!r.ok) { console.error(`Draft with Claude failed (${r.status})`); return null; }
    const j = await r.json();
    const raw = (j.content || []).filter((b) => b.type === 'text').map((b) => b.text).join('\n');
    const m = raw.match(/\{[\s\S]*\}/);
    return m ? JSON.parse(m[0]) : null;
  } catch (e) { console.error(`Draft with Claude failed (${e.message})`); return null; }
}

/** House rules shared by every draft. */
export const STYLE = 'Write in American English with plain words, contractions and short sentences. Never use em dashes. Always write "KUDO" in capitals. '
  + 'Never name the company behind the KUDO bot, and say streaming is YouTube and Facebook only. No client names, personal emails, links or keys. Keep real KUDO screen labels word for word. '
  + 'Only state what the transcript says: never invent product facts. When something is unclear, leave it out.';
