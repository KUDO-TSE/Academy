// A trainee's first name, the same rule everywhere (KUDOG, Home, the binder, messages): "Lena Moreau (test)" is Lena;
// the built-in test trainees ("Test Trainee (Halfway)") go by the word in brackets.
export function firstName(name) {
  const raw = String(name || '').trim(), tag = raw.match(/\(([^)]+)\)/)?.[1];
  if (/^test trainee\b/i.test(raw) && tag) return tag;
  return raw.replace(/\s*\([^)]*\)\s*/g, ' ').trim().split(/\s+/)[0] || '';
}
