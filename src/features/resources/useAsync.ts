import { useCallback, useEffect, useRef, useState } from 'react';

/** The state of one asynchronous load. */
export type AsyncState<T> =
  | { status: 'loading' }
  | { status: 'success'; data: T }
  | { status: 'error'; error: unknown };

/**
 * Runs load on mount and again whenever key changes, and tracks its state.
 * key stands for everything load reads (build it with loadKey). Results that
 * arrive after a newer load started, or after unmount, are dropped. reload
 * runs the latest load again.
 */
export const useAsync = <T>(load: () => Promise<T>, key: string) => {
  const [state, setState] = useState<AsyncState<T>>({ status: 'loading' });
  const latestLoad = useRef(load);
  latestLoad.current = load;
  const generation = useRef(0);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const reload = useCallback(() => {
    generation.current += 1;
    const mine = generation.current;
    setState({ status: 'loading' });
    latestLoad.current().then(
      (data) => {
        if (mounted.current && mine === generation.current) setState({ status: 'success', data });
      },
      (error) => {
        if (mounted.current && mine === generation.current) setState({ status: 'error', error });
      }
    );
  }, []);

  useEffect(() => {
    reload();
  }, [reload, key]);

  return { state, reload, setState };
};

/** Builds a useAsync key from the plain values a load depends on. */
export const loadKey = (...parts: Array<string | number | boolean | null | undefined>): string =>
  JSON.stringify(parts);
