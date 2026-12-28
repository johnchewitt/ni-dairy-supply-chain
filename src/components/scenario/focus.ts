/** Puts keyboard focus on an element once the screen has redrawn. Used when the control in use goes away. */
export function focusSoon(id: string) {
  requestAnimationFrame(() => {
    const element = document.getElementById(id) as (HTMLElement & { setFocus?: () => Promise<void> }) | null;
    if (element?.setFocus) void element.setFocus();
    else element?.focus();
  });
}
