/** Fetches a file from public/data. The messages are shown to the user as they are. */
export async function fetchJson(name: string, what: string): Promise<unknown> {
  const response = await fetch(new URL(`./data/${name}`, document.baseURI)).catch(() => {
    throw new Error(`The ${what} could not be downloaded. Check your connection, then try again.`);
  });
  if (!response.ok) throw new Error(`The server could not send the ${what} (HTTP ${response.status}). Try again in a moment.`);
  return response.json().catch(() => {
    throw new Error(badFile(what));
  });
}

export const badFile = (what: string) => `The ${what} file is damaged or in an unexpected format, so it could not be read.`;
