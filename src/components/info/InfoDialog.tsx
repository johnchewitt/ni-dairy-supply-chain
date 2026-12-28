import { useEffect, useRef } from 'react';
import { useUiStore, type InfoDialogName } from '../../state/uiStore';
import { AboutContent } from './AboutContent';
import { DataContent } from './DataContent';

const TITLES = { about: 'About: what is assumed', data: 'Data: where the figures come from' };

/** About and Data. A native dialog keeps focus, closes on Escape and returns focus to where it was. */
export function InfoDialog({ name }: { name: InfoDialogName }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const closeDialog = useUiStore((s) => s.closeDialog);
  useEffect(() => {
    if (dialog.current && !dialog.current.open) dialog.current.showModal();
  }, []);
  return (
    <dialog ref={dialog} className="sources info" aria-labelledby="info-title" data-testid={`dialog-${name}`} onClose={closeDialog}>
      <h2 id="info-title">{TITLES[name]}</h2>
      {name === 'about' ? <AboutContent /> : <DataContent />}
      <form method="dialog"><button className="sources__close">Close</button></form>
    </dialog>
  );
}
