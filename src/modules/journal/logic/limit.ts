import { useState } from 'react';

const LIMIT_KEY = 'journal.dailyloss.foxpipo';

const read = () => {
  try {
    return localStorage.getItem(LIMIT_KEY) ?? '';
  } catch {
    return '';
  }
};

/** The person's daily loss limit, kept in this browser. */
export function useDailyLimit(): [string, (value: string) => void] {
  const [limit, setLimit] = useState(read);
  const save = (value: string) => {
    setLimit(value);
    try {
      localStorage.setItem(LIMIT_KEY, value);
    } catch {
      /* Private mode: kept until the page is closed. */
    }
  };
  return [limit, save];
}
