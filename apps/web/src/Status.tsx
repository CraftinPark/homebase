import { TITLES, WAYS_TO_EARN, coinsOf, levelOf, titleAt, xpOf } from '@homebase/core';
import { useRef } from 'react';
import { CoinIcon } from './CoinIcon';
import { useOnTheWay } from './rewards';
import { useData } from './store';

function Bar({ into, needed }: { into: number; needed: number }) {
  return <span className="xp-bar" aria-hidden="true"><i style={{ width: `${into / needed * 100}%` }} /></span>;
}

// The level and the coins, on every page. The level opens the list of titles.
export function Status() {
  const data = useData(), way = useOnTheWay();
  const titles = useRef<HTMLDialogElement>(null);
  const { level, into, needed } = levelOf(xpOf(data) - way.xp);
  return (
    <div className="status">
      <button type="button" className="level" onClick={() => {
        titles.current!.showModal();
        titles.current!.querySelector('.window')!.scrollTop = 0; // the focus on Close scrolls down
      }} title="Your level and titles"
        aria-label={`Level ${level}, ${titleAt(level)}, ${into} of ${needed} XP`}>
        <b>Lv {level}</b><span className="own-title">{titleAt(level)}</span>
        <span className="xp" data-counter="xp"><Bar into={into} needed={needed} /></span>
      </button>
      <span className="count" data-counter="coins"><CoinIcon />{(coinsOf(data) - way.coins).toLocaleString('en')}<span className="sr-only"> coins</span></span>
      <div className="level-up" popover="manual" role="status">{way.levelUp !== null && <p><b>Level {way.levelUp}!</b>{titleAt(way.levelUp)}</p>}</div>
      <dialog ref={titles} className="titles" aria-label="Level and titles" onClick={e => { if (e.target === e.currentTarget) titles.current!.close(); }}>
        <div className="window">
          <header><h1>Level {level}</h1><p>{titleAt(level)}</p></header>
          <div className="to-next"><Bar into={into} needed={needed} /><small>{into} / {needed} XP to level {level + 1}</small></div>
          <ol>{TITLES.map(t => (
            <li key={t.level} className={t.level > level ? 'locked' : t.title === titleAt(level) ? 'current' : undefined}>
              <span>{t.title}</span><small>{t.level > level ? `Level ${t.level}` : t.title === titleAt(level) ? 'Yours now' : 'Earned'}</small>
            </li>
          ))}</ol>
          <h2>What earns what</h2>
          <p className="muted">Coins are for showing up, and buy things for your room. XP is for what you get done: it is never spent, and raises your level.</p>
          <ul className="ways">{WAYS_TO_EARN.map(w => (
            <li key={w.what}><span>{w.what}</span>{w.coins ? <b className="coins">+{w.coins}<CoinIcon /></b> : <b className="xp-amount">+{w.xp} XP</b>}</li>
          ))}</ul>
          <button type="button" onClick={() => titles.current!.close()}>Close</button>
        </div>
      </dialog>
    </div>
  );
}
