import { useState } from 'react';
import { deleteAccount, explain, hasUnsent, resetPassword, signIn, signOut, signUp, useAccount, type Status } from '../cloud/account';
import { onSubmit } from './fields';

const STATUS: Record<Status, string> = {
  out: '', starting: 'Connecting…', saving: 'Saving…', saved: 'Everything is saved in your account.',
  offline: 'You are offline. Changes are kept here, and saved in your account later.', elsewhere: 'Another tab is keeping your data in sync.',
};

export function AccountSection() {
  const { email, status, problem } = useAccount();
  const [making, setMaking] = useState(false), [busy, setBusy] = useState(false), [message, setMessage] = useState('');

  async function run(action: () => Promise<unknown>, done = '') {
    setBusy(true);
    setMessage('');
    try {
      await action();
      setMessage(done);
    } catch (e) {
      setMessage(explain(e));
    }
    setBusy(false);
  }

  if (status !== 'out') return (
    <section className="account">
      <h2>Account</h2>
      <p>{email}</p>
      <p className="muted" role="status">{STATUS[status]}{problem && <><br />{problem}</>}</p>
      <button type="button" disabled={busy} onClick={() => {
        if (hasUnsent() && !confirm('Some changes are not in your account yet and would be lost. Sign out anyway?')) return;
        void run(signOut);
      }}>Sign out</button>
      <details>
        <summary>Delete account</summary>
        <p className="muted">Deletes the account and everything in it. This device keeps its copy; other devices keep theirs until you sign out there.</p>
        <form onSubmit={onSubmit(f => { void run(() => deleteAccount(String(f.get('password'))), 'Your account is deleted.'); })}>
          <label>Password<input name="password" type="password" required autoComplete="current-password" /></label>
          <button disabled={busy}>Delete account</button>
        </form>
      </details>
      <p className="muted" role="alert">{message}</p>
    </section>
  );

  return (
    <section className="account">
      <h2>{making ? 'Create an account' : 'Sign in'}</h2>
      <p className="muted">With an account, your books, health, routines, room and cat are the same on all your devices. They are then stored online, with Google Firebase.</p>
      <form onSubmit={onSubmit(f => {
        const email = String(f.get('email')).trim(), password = String(f.get('password'));
        void run(() => (making ? signUp : signIn)(email, password));
      })}>
        <label>Email<input name="email" type="email" required autoComplete="username" /></label>
        <label>Password<input name="password" type="password" required minLength={making ? 8 : undefined} autoComplete={making ? 'new-password' : 'current-password'} /></label>
        <button className="primary" disabled={busy}>{making ? 'Create account' : 'Sign in'}</button>
      </form>
      <p className="muted" role="alert">{message}</p>
      <div className="row">
        <button type="button" onClick={() => { setMaking(!making); setMessage(''); }}>{making ? 'I have an account' : 'Create an account'}</button>
        {!making && <button type="button" disabled={busy} onClick={() => {
          const email = document.querySelector<HTMLInputElement>('.account [name=email]')!.value.trim();
          if (!email) setMessage('Fill in your email first.');
          else void run(() => resetPassword(email), 'If there is an account with this email, a link to set a new password is on its way.');
        }}>Forgot password</button>}
      </div>
    </section>
  );
}
