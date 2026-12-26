// Постійний вхід у Google: ключ Диска живе годину, а новий без вікна Google дає бот — постійний ключ лежить у нього.
// Увійшли один раз на будь-якому пристрої («Увійти назавжди» в «Шмот-н-ролі») — решта з тим самим ключем бота беруть готове.
// Файл однаковий у всіх застосунках автора на github.io — правити всі разом.
import { current } from './bot-key.js';
import { sharedToken, shareToken } from './google-token.js';

const STAY = 'vitaliylobko:google-stay';
const stay = (on) => { try { if (on) localStorage.setItem(STAY, '1'); else localStorage.removeItem(STAY); } catch { /* приватний режим */ } };
/** Постійний вхід діє: вікно Google з випадкового дотику не потрібне. */
export const staying = () => { try { return localStorage.getItem(STAY) === '1'; } catch { return false; } };

/** null — бота немає або він цього ще не вміє. */
async function call(body) {
  const cfg = current(0);
  if (!cfg) return null;
  const r = await fetch(`${cfg.url}/api/google`, {
    method: 'POST', headers: { authorization: `Bearer ${cfg.key}`, 'content-type': 'application/json' },
    body: JSON.stringify(body), signal: AbortSignal.timeout(10_000),
  });
  return { status: r.status, ...await r.json().catch(() => ({})) };
}

let asking = null;

/** { token, expires, email }; { login: true } — вхід треба почати (startLogin); null — бот не допоможе; збій мережі — помилка. */
export function renew() {
  asking ??= call({}).then((r) => {
    if (r?.token) stay(true); else if (r?.status === 409) stay(false);
    if (r?.token) return { token: r.token, expires: Date.now() + r.expiresIn * 1000, email: r.email };
    if (r?.status === 409) return { login: true };
    if (r?.status >= 500 && r.error !== 'google-setup') throw new Error(`HTTP ${r.status}`);
    return null;
  }).finally(() => { asking = null; });
  return asking;
}

let failedAt = 0;

/**
 * Узяти в бота свіжий ключ і покласти в спільний (google-token.js), звідки його візьме застосунок. true — є.
 * conf — як у sharedToken: ключ чужого акаунта не підходить. now — з кнопки: питати, навіть якщо щойно не вийшло.
 */
export async function keep(conf, now = false) {
  if (!navigator.onLine || (!now && Date.now() - failedAt < 60_000)) return false;
  const r = await renew().catch(() => null);
  if (r?.token && !sharedToken({ email: r.email })) shareToken(r.token, r.expires, r.email);
  const ok = Boolean(r?.token && sharedToken(conf));
  failedAt = ok ? 0 : Date.now();
  return ok;
}

/** Піти на сторінку Google; звідти людина повернеться сюди вже з постійним входом. */
export async function startLogin(email) {
  const r = await call({ back: location.href, email });
  if (!r?.url) throw new Error(r?.error || 'no-bot');
  location.assign(r.url);
}
