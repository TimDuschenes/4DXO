import { Fragment, type ReactNode } from 'react';
import rules from '../../../../content/rules.md?raw';
import { Modal } from './Modal';

/** **bold** and *italic* only: all the rules text needs. */
function inline(text: string): ReactNode[] {
  return text.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/).map((part, i) => {
    if (part.startsWith('**')) return <strong key={i}>{part.slice(2, -2)}</strong>;
    if (part.startsWith('*')) return <em key={i}>{part.slice(1, -1)}</em>;
    return <Fragment key={i}>{part}</Fragment>;
  });
}

/** Tiny renderer for content/rules.md: `#`/`##` headings, `- ` lists, paragraphs. */
function render(md: string): ReactNode[] {
  const out: ReactNode[] = [];
  let list: string[] = [];
  const flush = () => {
    if (list.length) out.push(<ul key={out.length}>{list.map((t, i) => <li key={i}>{inline(t)}</li>)}</ul>);
    list = [];
  };
  for (const raw of md.split('\n')) {
    const line = raw.trim();
    if (line.startsWith('- ')) { list.push(line.slice(2)); continue; }
    flush();
    if (!line) continue;
    if (line.startsWith('## ')) out.push(<h3 key={out.length}>{line.slice(3)}</h3>);
    else if (line.startsWith('# ')) continue; // the modal title replaces the page title
    else out.push(<p key={out.length}>{inline(line)}</p>);
  }
  flush();
  return out;
}

export function RulesModal({ onClose }: { onClose: () => void }) {
  return (
    <Modal title="How to play" onClose={onClose}>
      <div className="rules">{render(rules)}</div>
    </Modal>
  );
}
