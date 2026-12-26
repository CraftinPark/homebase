import { useEffect, useState } from 'react';

// Minutes from midnight, kept up to date.
export function useTime() {
  const read = () => new Date().getHours() * 60 + new Date().getMinutes();
  const [time, setTime] = useState(read);
  useEffect(() => {
    const timer = setInterval(() => setTime(read()), 15_000);
    return () => clearInterval(timer);
  }, []);
  return time;
}
