import { useState } from 'react';
import { Copy, ShieldCheck } from 'lucide-react';
import { Button, Dialog, Field, TextInput } from './ui.jsx';
import { api } from '../lib/api.js';
import { copyText } from '../lib/contact.js';
import { switchProfile } from '../lib/storage.js';

export default function ProfileDialog({ open, onClose, profile, rename, mine }) {
  if (!open) return null;
  return <Dialog open onClose={onClose} title="Your profile">
    <ProfileSettings {...{ profile, rename, mine, onClose }} />
  </Dialog>;
}

function ProfileSettings({ profile, rename, mine, onClose }) {
  const [name, setName] = useState(profile.name);
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);
  const confirmSwitch = () => !mine.length || window.confirm(
    'Save your current recovery code first. Switching clears local access, including older posts without a backup. Continue?'
  );
  async function restore() {
    setBusy(true);
    try {
      const key = code.trim();
      const { entries } = await api.profile(key);
      if (!entries.length) return setError('No saved posts or claims found for that code.');
      if (confirmSwitch()) switchProfile({ key, name: entries[0].displayName }, entries);
    } catch {
      setError('Could not restore this profile. Check your code and connection.');
    } finally { setBusy(false); }
  }
  return <div className="space-y-5 text-sm">
    <p className="text-ink-2">This browser remembers one profile. Your name is public on posts. Changing it only affects future posts and claims.</p>
    <Field label="Display name">
      <TextInput value={name} onChange={e => setName(e.target.value)} maxLength={40} placeholder="Your campus name" />
    </Field>
    <Button className="w-full" disabled={name.trim().length < 2} onClick={() => { rename(name); onClose(); }}>Save name</Button>
    <div className="space-y-3 rounded-2xl border border-line bg-surface p-4">
      <p className="flex items-center gap-2 font-medium"><ShieldCheck size={17} /> Private recovery code</p>
      <p className="text-xs text-muted">After your first post or claim, use this code on another device to reopen recent posts and chats. Anyone with the code can access them. Keep it private. Older posts created before profiles stay on this browser.</p>
      <Button size="sm" variant="secondary" onClick={async () => {
        const ok = await copyText(profile.key);
        setCopied(ok);
        if (!ok) setError('Clipboard unavailable. Reveal your code below to copy it manually.');
      }}><Copy size={14} /> {copied ? 'Copied' : 'Copy recovery code'}</Button>
      <details><summary className="cursor-pointer text-xs text-muted">Reveal my code</summary>
        <code className="block select-all break-all py-2">{profile.key}</code>
      </details>
    </div>
    <details>
      <summary className="cursor-pointer font-medium">Use an existing profile</summary>
      <div className="mt-3 space-y-3">
        <TextInput type="password" autoComplete="off" placeholder="Paste your private code" value={code} onChange={e => setCode(e.target.value)} />
        <Button disabled={busy || !code.trim()} onClick={restore}>Restore profile</Button>
      </div>
    </details>
    {error && <p role="alert" className="text-ember">{error}</p>}
    <button className="text-ember underline" onClick={() => { if (confirmSwitch()) switchProfile(null); }}>Sign out on this browser</button>
  </div>;
}
