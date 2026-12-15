import { useEffect, useState, type AnchorHTMLAttributes, type MouseEvent } from 'react';

export type Route =
  | { name: 'home' }
  | { name: 'local' }
  | { name: 'about' }
  | { name: 'game'; code: string }
  | { name: 'notfound' };

/** Four lowercase words joined by hyphens, e.g. `brave-red-fox-lamp`. */
const GAME_CODE = /^[a-z]+(-[a-z]+){3}$/;

export function parseRoute(pathname: string): Route {
  const path = pathname.replace(/\/+$/, '').toLowerCase();
  if (path === '') return { name: 'home' };
  if (path === '/local') return { name: 'local' };
  if (path === '/about') return { name: 'about' };
  const code = path.slice(1);
  if (GAME_CODE.test(code)) return { name: 'game', code };
  return { name: 'notfound' };
}

export function navigate(to: string): void {
  history.pushState(null, '', to);
  window.dispatchEvent(new PopStateEvent('popstate'));
}

export function useRoute(): Route {
  const [path, setPath] = useState(() => window.location.pathname);
  useEffect(() => {
    const onPop = () => setPath(window.location.pathname);
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);
  return parseRoute(path);
}

/** In-app link: client-side navigation, but still a real href (open in new tab etc. works). */
export function Link({ to, onClick, ...rest }: AnchorHTMLAttributes<HTMLAnchorElement> & { to: string }) {
  const handle = (e: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(e);
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    navigate(to);
  };
  return <a href={to} onClick={handle} {...rest} />;
}
