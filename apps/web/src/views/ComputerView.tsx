import { parseBackup, type Data } from '@homebase/core';
import { useRef } from 'react';
import { closeView } from '../navigation';
import { store } from '../store';
import { Dialog } from './Dialog';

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

export function ComputerView() {
  const input = useRef<HTMLInputElement>(null);
  return (
    <Dialog title="Your data" onClose={closeView}>
      <p className="muted">Your data is kept only in this browser. Save a backup now and then.</p>
      <div className="row">
        <button type="button" onClick={saveFile}>Save backup</button>
        <button type="button" onClick={() => input.current?.click()}>Restore</button>
        <input ref={input} type="file" accept=".json,application/json" hidden onChange={e => {
          const file = e.target.files?.[0];
          e.target.value = ''; // so that the same file can be picked again
          if (file) restore(file);
        }} />
      </div>
    </Dialog>
  );
}
