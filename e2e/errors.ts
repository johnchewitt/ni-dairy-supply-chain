import type { Page } from '@playwright/test';

/** Hosts a restricted network cannot reach, comma separated. Empty on a normal machine. */
const blocked = (process.env.E2E_BLOCKED_HOSTS ?? '').split(',').filter(Boolean);

export function collectErrors(page: Page) {
  const errors: string[] = [];
  page.on('console', (m) => {
    if (m.type() === 'error' && !blocked.some((host) => m.location().url.includes(host))) errors.push(`${m.text()} @ ${m.location().url}`);
  });
  page.on('pageerror', (e) => errors.push(`${e.name} ${e.message} ${String(e.stack).slice(0, 600)}`));
  return errors;
}
