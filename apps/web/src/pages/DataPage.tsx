import { PAGE_ART, parseBackup, type Data } from '@homebase/core';
import { useRef } from 'react';
import { useAccount } from '../cloud/account';
import { Pixels } from '../Pixels';
import { store } from '../store';
import { AccountSection } from './AccountSection';

declare const BUILT_AT: number; // from vite.config.ts
const version = new Date(BUILT_AT).toLocaleString('en', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });

function saveFile() {
  const url = URL.createObjectURL(new Blob([JSON.stringify(store.get(), null, 2)], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'homebase-backup.json';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

async function restore(file: File) {
  let data: Data;
  try {
    data = parseBackup(await file.text());
  } catch {
    alert('That is not a Homebase backup.');
    return;
  }
  if (confirm('Replace everything in Homebase with this backup?')) store.update(() => data);
}

export function DataPage() {
  const input = useRef<HTMLInputElement>(null);
  const { status } = useAccount();
  return (
    <div className="page">
      <header className="data-title"><Pixels art={PAGE_ART.data} size={5} /><h1>DATA</h1></header>
      <AccountSection />
      <h2>Backup</h2>
      <p className="muted">{status === 'out' ? 'Your data is kept only in this browser. Save a backup now and then.' : 'A copy of your data in a file, without the cat.'}</p>
      <div className="row">
        <button type="button" onClick={saveFile}>Save backup</button>
        <button type="button" onClick={() => input.current?.click()}>Restore</button>
        <input ref={input} type="file" accept=".json,application/json" hidden onChange={e => {
          const file = e.target.files?.[0];
          e.target.value = ''; // so that the same file can be picked again
          if (file) restore(file);
        }} />
      </div>
      <h2>Version</h2>
      <p className="muted">Updated {version}</p>
    </div>
  );
}
