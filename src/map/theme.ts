/** Map symbols take their colours from the same CSS tokens as the rest of the app. */
export const token = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
export const seriesColour = (index: number) => token(`--series-${Math.min(index, 6)}`);
