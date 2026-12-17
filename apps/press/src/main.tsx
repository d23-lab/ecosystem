import { createRoot } from 'react-dom/client';
import '@d23/design-system/tokens.css';
import '@d23/design-system/fonts.css';
import App from './App';
import { recover, type Session } from './recovery';
import './style.css';

const root = createRoot(document.getElementById('root')!);
root.render(<p role="status">Checking for a local copy…</p>);
// Do not let a delayed database open replace edits made in a new session.
const timeout = new Promise<Session>((resolve) =>
  setTimeout(
    () =>
      resolve({
        warning: 'Local recovery timed out. Export your work or reload to try again.',
      }),
    4000,
  ),
);
void Promise.race([recover(), timeout]).then((session) => root.render(<App session={session} />));
