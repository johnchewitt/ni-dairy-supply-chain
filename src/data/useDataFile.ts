import { useCallback, useEffect, useState } from 'react';
import type { ZodType } from 'zod';
import { badFile, fetchJson } from './fetchJson';

export type DataFile<T> = { status: 'loading' } | { status: 'ready'; data: T } | { status: 'error'; error: string };

// One request for each file, shared by whatever shows it. A failure is forgotten so that it can be tried again.
const requests = new Map<string, Promise<unknown>>();

function load<T>(name: string, schema: ZodType<T>, what: string): Promise<T> {
  let request = requests.get(name) as Promise<T> | undefined;
  if (!request) {
    request = fetchJson(name, what).then((json) => {
      const parsed = schema.safeParse(json);
      if (!parsed.success) throw new Error(badFile(what));
      return parsed.data;
    });
    requests.set(name, request);
    request.catch(() => requests.delete(name));
  }
  return request;
}

const LOADING = { status: 'loading' } as const;

/** A file from public/data that the app can do without, read when something first needs it. */
export function useDataFile<T>(name: string, schema: ZodType<T>, what: string) {
  const [attempt, setAttempt] = useState(0);
  // The answer is kept with the request it answers, so an old one is never shown for a new request.
  const key = `${name}#${attempt}`;
  const [answer, setAnswer] = useState<{ key: string; file: DataFile<T> } | null>(null);
  useEffect(() => {
    let current = true;
    load(name, schema, what).then(
      (data) => current && setAnswer({ key, file: { status: 'ready', data } }),
      (cause: unknown) => current && setAnswer({ key, file: { status: 'error', error: cause instanceof Error ? cause.message : 'Unknown error' } }),
    );
    return () => {
      current = false;
    };
  }, [key, name, schema, what]);
  const retry = useCallback(() => setAttempt((n) => n + 1), []);
  const file: DataFile<T> = answer?.key === key ? answer.file : LOADING;
  return [file, retry] as const;
}
