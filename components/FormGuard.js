'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

import { ELAPSED_FIELD, STARTED_FIELD, TRAP_FIELD } from '@/lib/formGuard';

// The invisible half of the spam guard (lib/formGuard.js): a field no
// person sees, kept out of the tab order and away from screen readers, that
// form-filling bots fill anyway; and the moment the form appeared, so the
// handler can tell a person from something that posted in a millisecond or
// never loaded the page at all.
const OFF_SCREEN = { position: 'absolute', left: '-10000px', top: 'auto', width: '1px', height: '1px', overflow: 'hidden' };

function Trap({ inputRef }) {
  return (
    <div style={OFF_SCREEN} aria-hidden="true">
      <label htmlFor={`${TRAP_FIELD}-input`}>Leave this field empty</label>
      <input id={`${TRAP_FIELD}-input`} ref={inputRef} type="text" name={TRAP_FIELD} tabIndex={-1} autoComplete="off" defaultValue="" />
    </div>
  );
}

// For a plain HTML form that posts itself (the contact form).
export default function FormGuard() {
  const [started, setStarted] = useState('');
  const elapsedRef = useRef(null);
  useEffect(() => {
    setStarted(String(Date.now()));
    // Counted by the page, not read from the computer's clock, which can be wrong.
    const opened = performance.now();
    const field = elapsedRef.current;
    const form = field.form;
    const fill = () => { field.value = String(Math.round(performance.now() - opened)); };
    form?.addEventListener('submit', fill);
    return () => form?.removeEventListener('submit', fill);
  }, []);
  return (
    <>
      <Trap />
      <input type="hidden" name={STARTED_FIELD} value={started} />
      <input type="hidden" name={ELAPSED_FIELD} ref={elapsedRef} defaultValue="" />
    </>
  );
}

// For a form that sends JSON: render `fields` inside the form and put
// `values()` in the request body as `guard`.
export function useFormGuard() {
  const trapRef = useRef(null);
  const startedRef = useRef(0);
  const openedRef = useRef(null);
  useEffect(() => {
    startedRef.current = Date.now();
    openedRef.current = performance.now();
  }, []);
  const values = useCallback(() => ({
    [TRAP_FIELD]: trapRef.current ? trapRef.current.value : '',
    [STARTED_FIELD]: startedRef.current || null,
    [ELAPSED_FIELD]: openedRef.current === null ? null : Math.round(performance.now() - openedRef.current),
  }), []);
  return { fields: <Trap inputRef={trapRef} />, values };
}
