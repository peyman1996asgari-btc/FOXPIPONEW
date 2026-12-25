import { useState } from 'react';
import { DEFAULTS } from '../logic/plan';
import type { Form } from '../logic/plan';

const KEY = 'calculator.foxpipo';

function read(): Form {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Record<string, unknown>;
    const form = { ...DEFAULTS } as Record<string, unknown>;
    for (const key of Object.keys(DEFAULTS))
      if (typeof saved[key] === typeof form[key]) form[key] = saved[key];
    return form as Form;
  } catch {
    return { ...DEFAULTS };
  }
}

/** The person's inputs, kept on this device. */
export function useSettings() {
  const [form, setForm] = useState<Form>(read);
  const set = <K extends keyof Form>(key: K, value: Form[K]) =>
    setForm((old) => {
      const next = { ...old, [key]: value };
      try {
        localStorage.setItem(KEY, JSON.stringify(next));
      } catch {
        // Storage unavailable: the inputs last for this visit only.
      }
      return next;
    });
  return { form, set };
}
