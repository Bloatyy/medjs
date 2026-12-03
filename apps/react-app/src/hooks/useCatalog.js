import { useCallback, useEffect, useRef, useState } from 'react';

import { listMedicineCategories, listMedicines } from '../services/catalog';

/**
 * Loads a page of the medicine catalogue.
 *
 * Every request is aborted when the query changes and each response carries a
 * request number, so a slow response can never replace the result of a newer
 * request.
 */
export function useCatalog(query) {
  const [status, setStatus] = useState('loading');
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [retryToken, setRetryToken] = useState(0);
  const requestId = useRef(0);

  useEffect(() => {
    const controller = new AbortController();
    const currentRequest = requestId.current + 1;
    requestId.current = currentRequest;

    setStatus('loading');
    setError(null);

    listMedicines(query, controller.signal)
      .then((payload) => {
        if (requestId.current !== currentRequest) {
          return;
        }

        setData(payload);
        setStatus('success');
      })
      .catch((cause) => {
        if (requestId.current !== currentRequest || controller.signal.aborted) {
          return;
        }

        setData(null);
        setError(
          cause instanceof Error
            ? cause.message
            : 'Something went wrong while loading the medicine catalogue.',
        );
        setStatus('error');
      });

    return () => controller.abort();
  }, [query, retryToken]);

  const retry = useCallback(() => {
    setRetryToken((token) => token + 1);
  }, []);

  return { status, data, error, retry };
}

/** Loads the catalogue categories together with their live counts. */
export function useCatalogCategories() {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    const controller = new AbortController();

    listMedicineCategories(controller.signal)
      .then((payload) => {
        setData(payload);
        setError(null);
      })
      .catch((cause) => {
        if (controller.signal.aborted) {
          return;
        }

        setError(cause instanceof Error ? cause.message : 'The categories could not be loaded.');
      });

    return () => controller.abort();
  }, []);

  return { data, error };
}
