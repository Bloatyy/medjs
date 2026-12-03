'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { ArrowRight, FileText, Loader2, Search, TrendingUp } from 'lucide-react';

import { formatCurrency } from '@medicare/shared';

import { useRouter } from 'next/navigation';

import { suggestMedicines } from '../../lib/catalogClient';
import { MedicineVisual } from '../MedicineVisual';

/** Typing pause before suggestions are requested. */
const SUGGEST_DEBOUNCE_MS = 200;
/** Shorter terms match too much of the catalogue to be useful. */
const MIN_TERM_LENGTH = 2;
const MAX_SUGGESTIONS = 6;

/** Shown while the box is focused and empty. */
const POPULAR_SEARCHES = ['Paracetamol', 'Vitamin D3', 'Cetirizine', 'Thermometer', 'ORS'];

/** The catalogue page filtered by a search term. */
function catalogSearchPath(term) {
  return term ? '/catalog?search=' + encodeURIComponent(term) : '/catalog';
}

/** Wraps the matched part of a name in <mark>, case-insensitively. */
function highlight(text, term) {
  const index = text.toLowerCase().indexOf(term.toLowerCase());

  if (!term || index === -1) {
    return text;
  }

  return (
    <>
      {text.slice(0, index)}
      <mark>{text.slice(index, index + term.length)}</mark>
      {text.slice(index + term.length)}
    </>
  );
}

/**
 * The header search with live suggestions. It mirrors
 * apps/react-app/src/components/layout/SearchBox.jsx; only the navigation
 * (the App Router instead of hash routes) differs.
 *
 * It follows the ARIA combobox pattern: the input owns a listbox of options,
 * the arrow keys move the active option (announced through
 * aria-activedescendant), Enter opens it and Escape closes the list. The
 * suggestions come from the normal catalogue endpoint, so the API stays the
 * single source of names, prices and stock.
 */
export function SearchBox() {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [status, setStatus] = useState('idle');
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const rootRef = useRef(null);
  const inputId = useId();
  const listId = useId();

  const term = query.trim();
  const hasTerm = term.length >= MIN_TERM_LENGTH;

  useEffect(() => {
    if (!hasTerm) {
      setResults([]);
      setStatus('idle');
      return;
    }

    const controller = new AbortController();
    setStatus('loading');

    const timer = window.setTimeout(() => {
      suggestMedicines(term, MAX_SUGGESTIONS, controller.signal)
        .then((medicines) => {
          setResults(medicines);
          setStatus('done');
          setActiveIndex(-1);
        })
        .catch(() => {
          if (!controller.signal.aborted) {
            setResults([]);
            setStatus('error');
          }
        });
    }, SUGGEST_DEBOUNCE_MS);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [term, hasTerm]);

  // A click anywhere outside the search closes the list.
  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const handlePointerDown = (event) => {
      if (rootRef.current && !rootRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };

    window.addEventListener('pointerdown', handlePointerDown);
    return () => window.removeEventListener('pointerdown', handlePointerDown);
  }, [isOpen]);

  // The options the keyboard moves through: medicines, then "see all", or
  // the popular searches while the box is empty.
  const options = hasTerm
    ? [
        ...results.map((medicine) => ({
          id: listId + '-m-' + medicine.id,
          go: () => router.push('/medicine/' + encodeURIComponent(medicine.slug)),
        })),
        { id: listId + '-all', go: () => router.push(catalogSearchPath(term)) },
      ]
    : POPULAR_SEARCHES.map((popular, index) => ({
        id: listId + '-p-' + index,
        go: () => {
          setQuery(popular);
          router.push(catalogSearchPath(popular));
        },
      }));

  const close = () => {
    setIsOpen(false);
    setActiveIndex(-1);
  };

  const choose = (index) => {
    options[index]?.go();
    close();
  };

  const handleSubmit = (event) => {
    event.preventDefault();

    if (activeIndex >= 0) {
      choose(activeIndex);
      return;
    }

    router.push(catalogSearchPath(term));
    close();
  };

  const handleKeyDown = (event) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      setIsOpen(true);

      if (options.length === 0) {
        return;
      }

      const step = event.key === 'ArrowDown' ? 1 : -1;
      setActiveIndex((current) => (current + step + options.length) % options.length);
    } else if (event.key === 'Escape') {
      close();
    }
  };

  const activeId = activeIndex >= 0 ? options[activeIndex]?.id : undefined;
  const showList = isOpen && (hasTerm ? status !== 'idle' : true);
  const announcement =
    hasTerm && status === 'done'
      ? results.length === 0
        ? 'No suggestions.'
        : results.length + ' suggestions available. Use the arrow keys to choose.'
      : '';

  return (
    <form
      ref={rootRef}
      className="mc-field mc-header__search mc-search"
      role="search"
      onSubmit={handleSubmit}
    >
      <Search size={18} aria-hidden="true" />
      <label className="mc-visually-hidden" htmlFor={inputId}>
        Search medicines and health products
      </label>
      <input
        id={inputId}
        className="mc-field__input"
        type="search"
        name="q"
        placeholder="Search medicines, brands, health products…"
        autoComplete="off"
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={showList}
        aria-controls={listId}
        aria-activedescendant={activeId}
        value={query}
        onChange={(event) => {
          setQuery(event.target.value);
          setIsOpen(true);
          setActiveIndex(-1);
        }}
        onFocus={() => setIsOpen(true)}
        onKeyDown={handleKeyDown}
      />
      {status === 'loading' ? (
        <Loader2 className="mc-search__spinner" size={16} aria-hidden="true" />
      ) : null}
      <button className="mc-field__submit" type="submit" aria-label="Search">
        <Search size={16} aria-hidden="true" />
      </button>

      <p className="mc-visually-hidden" role="status">
        {announcement}
      </p>

      {showList ? (
        <div className="mc-search__panel">
          {!hasTerm ? (
            <p className="mc-search__heading">
              <TrendingUp size={14} aria-hidden="true" /> Popular searches
            </p>
          ) : null}

          <ul className="mc-search__list" id={listId} role="listbox" aria-label="Suggestions">
            {hasTerm
              ? results.map((medicine, index) => (
                  <li
                    key={medicine.id}
                    id={options[index]?.id}
                    className={'mc-search__option' + (activeIndex === index ? ' is-active' : '')}
                    role="option"
                    aria-selected={activeIndex === index}
                    // mousedown keeps the focus in the input until navigation.
                    onMouseDown={(event) => {
                      event.preventDefault();
                      choose(index);
                    }}
                    onMouseEnter={() => setActiveIndex(index)}
                  >
                    <span className="mc-search__thumb">
                      <MedicineVisual
                        dosageForm={medicine.dosageForm}
                        imageUrl={medicine.imageUrl}
                        name={medicine.name}
                      />
                    </span>
                    <span className="mc-search__text">
                      <span className="mc-search__name">{highlight(medicine.name, term)}</span>
                      <span className="mc-search__meta">
                        {medicine.brand}
                        {medicine.requiresPrescription ? (
                          <span className="mc-search__rx">
                            <FileText size={11} aria-hidden="true" /> Rx
                          </span>
                        ) : null}
                      </span>
                    </span>
                    <span className="mc-search__price">{formatCurrency(medicine.price)}</span>
                  </li>
                ))
              : POPULAR_SEARCHES.map((popular, index) => (
                  <li
                    key={popular}
                    id={options[index]?.id}
                    className={
                      'mc-search__option mc-search__option--chip' +
                      (activeIndex === index ? ' is-active' : '')
                    }
                    role="option"
                    aria-selected={activeIndex === index}
                    onMouseDown={(event) => {
                      event.preventDefault();
                      choose(index);
                    }}
                    onMouseEnter={() => setActiveIndex(index)}
                  >
                    <Search size={13} aria-hidden="true" />
                    {popular}
                  </li>
                ))}

            {hasTerm && status !== 'loading' ? (
              <li
                id={options[results.length]?.id}
                className={
                  'mc-search__option mc-search__option--all' +
                  (activeIndex === results.length ? ' is-active' : '')
                }
                role="option"
                aria-selected={activeIndex === results.length}
                onMouseDown={(event) => {
                  event.preventDefault();
                  choose(results.length);
                }}
                onMouseEnter={() => setActiveIndex(results.length)}
              >
                {results.length === 0 && status === 'done'
                  ? 'No exact match — search the catalogue for “' + term + '”'
                  : status === 'error'
                    ? 'Suggestions are unavailable — search for “' + term + '”'
                    : 'See all results for “' + term + '”'}
                <ArrowRight size={15} aria-hidden="true" />
              </li>
            ) : null}
          </ul>
        </div>
      ) : null}
    </form>
  );
}
