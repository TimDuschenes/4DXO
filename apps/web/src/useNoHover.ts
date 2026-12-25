import { useEffect, useState } from 'react';

/** Touch devices (no hover): nothing previews the layer under the finger, so picking needs a confirm. */
const NO_HOVER = '(hover: none)';
export function useNoHover(): boolean {
  const [noHover, setNoHover] = useState(() => window.matchMedia(NO_HOVER).matches);
  useEffect(() => {
    const mq = window.matchMedia(NO_HOVER);
    const on = () => setNoHover(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  return noHover;
}
