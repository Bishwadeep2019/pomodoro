import { useCallback, useEffect, useState } from 'react';

export const ROUTES = ['today', 'board', 'focus', 'vision', 'insights'];
const read = () => {
  const name = window.location.hash.replace(/^#\/?/, '');
  return ROUTES.includes(name) ? name : 'today';
};

/** Hash routing: works on any static host, and Back works. */
export function useRoute() {
  const [route, setRoute] = useState(read);
  useEffect(() => {
    const onHash = () => setRoute(read());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);
  const go = useCallback((name) => {
    window.location.hash = `#/${name}`;
  }, []);
  return [route, go];
}
