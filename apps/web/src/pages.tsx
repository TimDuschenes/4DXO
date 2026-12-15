import type { ReactNode } from 'react';
import about from '../../../content/about.md?raw';
import { renderMarkdown } from './markdown';
import { Link } from './router';
import { ThemeToggle } from './components/ThemeToggle';

function Page({ title, children }: { title: string; children: ReactNode }) {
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
  return (
    <Page title="Home">
      <p>Online play is coming. For now you can play on one screen.</p>
      <nav className="page-links">
        <Link to="/local" className="page-btn">Local game</Link>
        <Link to="/about" className="page-btn">About</Link>
      </nav>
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

export function GamePlaceholder({ code }: { code: string }) {
  return (
    <Page title="Game">
      <p>Game <strong>{code}</strong> will load here once online play is built.</p>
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
