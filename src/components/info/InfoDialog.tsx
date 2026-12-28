import { useEffect, useRef } from 'react';
import { useUiStore, type InfoDialogName } from '../../state/uiStore';
import { CalculatorContent } from '../calculator/CalculatorContent';
import { AboutContent } from './AboutContent';
import { DataContent } from './DataContent';

const PAGES = {
  about: { title: 'About: what is assumed', Content: AboutContent },
  data: { title: 'Data: where the figures come from', Content: DataContent },
  calculator: { title: 'What does a price change mean for me?', Content: CalculatorContent },
};

/** About, Data and the price calculator. A native dialog keeps focus, closes on Escape and returns focus to where it was. */
export function InfoDialog({ name }: { name: InfoDialogName }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const closeDialog = useUiStore((s) => s.closeDialog);
  const { title, Content } = PAGES[name];
  useEffect(() => {
    if (dialog.current && !dialog.current.open) dialog.current.showModal();
  }, []);
  return (
    <dialog ref={dialog} className="sources info" aria-labelledby="info-title" data-testid={`dialog-${name}`} onClose={closeDialog}>
      <h2 id="info-title">{title}</h2>
      <Content />
      <form method="dialog"><button className="sources__close">Close</button></form>
    </dialog>
  );
}
