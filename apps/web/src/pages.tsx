import { useState, type ReactNode } from 'react';
import about from '../../../content/about.md?raw';
import { renderMarkdown } from './markdown';
import { Link } from './router';
import { ThemeToggle } from './components/ThemeToggle';
import { Modal } from './components/Modal';
import { NewGameModal } from './NewGameModal';
import { NameForm, usePlayer } from './player';

export function Page({ title, children }: { title: string; children: ReactNode }) {
  return (
    <main className="page">
      <header className="page-head">
        <Link to="/" className="page-logo">4DXO</Link>
        <ThemeToggle onChange={() => {}} />
      </header>
      <h2>{title}</h2>
      {children}
    </main>
  );
}

export function Home() {
  const { name, rename } = usePlayer();
  const [editing, setEditing] = useState(false);
  const [creating, setCreating] = useState(false);
  return (
    <Page title="Home">
      <p className="player-line">
        Playing as <strong>{name}</strong>{' '}
        <button type="button" className="link-btn" onClick={() => setEditing(true)}>Edit name</button>
      </p>
      {editing && (
        <Modal title="Edit screen name" onClose={() => setEditing(false)}>
          <NameForm
            initial={name}
            submitLabel="Save"
            onCancel={() => setEditing(false)}
            onSubmit={async (n) => {
              await rename(n);
              setEditing(false);
            }}
          />
        </Modal>
      )}
      <nav className="page-links">
        <button type="button" className="page-btn" onClick={() => setCreating(true)}>New game</button>
        <Link to="/about" className="page-btn">About</Link>
      </nav>
      {creating && <NewGameModal onClose={() => setCreating(false)} />}
    </Page>
  );
}

export function About() {
  return (
    <Page title="About this game">
      <div className="rules">{renderMarkdown(about)}</div>
      <Link to="/" className="page-btn">Back to Home</Link>
    </Page>
  );
}

export function NotFound() {
  return (
    <Page title="Page not found">
      <p>There is nothing at this address.</p>
      <Link to="/" className="page-btn">Back to Home</Link>
    </Page>
  );
}
