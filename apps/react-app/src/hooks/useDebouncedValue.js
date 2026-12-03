import { useEffect, useState } from 'react';

/**
 * Returns the value after it has stopped changing for the given delay.
 *
 * Used to debounce the catalogue search so a request is only sent once the
 * customer stops typing.
 */
export function useDebouncedValue(value, delay) {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(value), delay);

    return () => window.clearTimeout(timer);
  }, [value, delay]);

  return debounced;
}
