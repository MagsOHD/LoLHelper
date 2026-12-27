import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react';
import { Modal } from './Modal';

interface ConfirmOptions { title: string; text?: ReactNode; confirmLabel: string }
type Ask = (o: ConfirmOptions) => Promise<boolean>;

const ConfirmContext = createContext<Ask>(async () => false);

/** `const confirm = useConfirm(); if (await confirm({...})) …` */
export const useConfirm = () => useContext(ConfirmContext);

export function ConfirmProvider({ children }: { children: ReactNode }) {
  const [options, setOptions] = useState<ConfirmOptions | null>(null);
  const resolver = useRef<((ok: boolean) => void) | null>(null);
  const ask = useCallback<Ask>((o) => new Promise((resolve) => {
    resolver.current?.(false);
    resolver.current = resolve;
    setOptions(o);
  }), []);
  const answer = (ok: boolean) => {
    resolver.current?.(ok);
    resolver.current = null;
    setOptions(null);
  };
  return (
    <ConfirmContext.Provider value={ask}>
      {children}
      <Modal open={!!options} onClose={() => answer(false)} title={options?.title ?? ''}>
        <div className="stack">
          {options?.text && <p className="lead">{options.text}</p>}
          <div className="row row--end">
            <button type="button" className="btn btn--ghost" onClick={() => answer(false)} autoFocus>Annuler</button>
            <button type="button" className="btn btn--danger-solid" onClick={() => answer(true)}>{options?.confirmLabel}</button>
          </div>
        </div>
      </Modal>
    </ConfirmContext.Provider>
  );
}
