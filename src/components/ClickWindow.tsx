import { useEffect, useRef, useState } from 'react';
import config from '../data/config.json';

interface Props {
  statValue: number;
  onComplete: (earned: number) => void;
  onCancel: () => void;
}

export function ClickWindow({ statValue, onComplete, onCancel }: Props) {
  const [clicks, setClicks] = useState(0);
  const [timeLeft, setTimeLeft] = useState(config.clickWindowSeconds);
  const lastClickRef = useRef<number>(0);
  const minClickInterval = 1000 / config.maxClicksPerSecond;

  useEffect(() => {
    if (timeLeft <= 0) {
      onComplete(clicks * statValue * config.moneyPerClickPerStat);
      return;
    }
    const t = setTimeout(() => setTimeLeft(timeLeft - 1), 1000);
    return () => clearTimeout(t);
  }, [timeLeft, clicks, statValue, onComplete]);

  function handleClick() {
    const now = Date.now();
    if (now - lastClickRef.current < minClickInterval) return;
    lastClickRef.current = now;
    setClicks(c => c + 1);
  }

  const earnedSoFar = clicks * statValue * config.moneyPerClickPerStat;

  return (
    <div className="click-window">
      <h2>Working...</h2>
      <p>Time left: {timeLeft}s</p>
      <p>Clicks: {clicks}</p>
      <p>Earned: ${earnedSoFar}</p>
      <button className="big-click" onClick={handleClick}>WORK</button>
      <br />
      <button onClick={onCancel}>Cancel</button>
      <p className="hint">Max {config.maxClicksPerSecond} clicks/sec. Stat × clicks = pay.</p>
    </div>
  );
}
