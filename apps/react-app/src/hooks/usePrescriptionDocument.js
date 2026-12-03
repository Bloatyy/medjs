import { useEffect, useRef, useState } from 'react';

import { fetchPrescriptionDocument } from '../services/prescriptions';

/**
 * Loads the private document of a prescription.
 *
 * The file is fetched with the credentials of the session and is shown from
 * an object URL, so the document is never addressed by a public link.
 */
export function usePrescriptionDocument(id) {
  const [status, setStatus] = useState('loading');
  const [url, setUrl] = useState(null);
  const [error, setError] = useState(null);
  const objectUrlRef = useRef(null);

  useEffect(() => {
    if (!id) {
      return;
    }

    const controller = new AbortController();

    setStatus('loading');
    setError(null);

    fetchPrescriptionDocument(id, controller.signal)
      .then((blob) => {
        if (controller.signal.aborted) {
          return;
        }

        const objectUrl = URL.createObjectURL(blob);

        if (objectUrlRef.current) {
          URL.revokeObjectURL(objectUrlRef.current);
        }

        objectUrlRef.current = objectUrl;
        setUrl(objectUrl);
        setStatus('success');
      })
      .catch((cause) => {
        if (controller.signal.aborted) {
          return;
        }

        setUrl(null);
        setError(
          cause instanceof Error ? cause.message : 'The prescription document could not be loaded.',
        );
        setStatus('error');
      });

    return () => {
      controller.abort();
    };
  }, [id]);

  useEffect(() => {
    return () => {
      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current);
        objectUrlRef.current = null;
      }
    };
  }, []);

  return { status, url, error };
}
