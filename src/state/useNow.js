import { useEffect, useState } from 'react';
import { dayKey } from '../lib/tasks.js';

const read = () => {
  const d = new Date();
  return { today: dayKey(d), now: d.getHours() * 60 + d.getMinutes() };
};

/** Today's key and the minute of the day. Rolls over at midnight and when the tab comes back. */
export function useNow() {
  const [time, setTime] = useState(read);
  useEffect(() => {
    const check = () => setTime((t) => {
      const next = read();
      return next.now === t.now && next.today === t.today ? t : next;
    });
    const id = setInterval(check, 5000);
    document.addEventListener('visibilitychange', check);
    return () => {
      clearInterval(id);
      document.removeEventListener('visibilitychange', check);
    };
  }, []);
  return time;
}
