import { Fragment, type ReactNode } from 'react';

/** **bold**, *italic* and bare URLs / email addresses. */
export function inline(text: string): ReactNode[] {
  return text.split(/(\*\*[^*]+\*\*|\*[^*]+\*|https?:\/\/[^\s]+|[\w.+-]+@[\w-]+\.[\w.]+[\w])/).map((part, i) => {
    if (part.startsWith('**')) return <strong key={i}>{part.slice(2, -2)}</strong>;
    if (part.startsWith('*')) return <em key={i}>{part.slice(1, -1)}</em>;
    if (part.startsWith('http')) return <a key={i} href={part} target="_blank" rel="noreferrer">{part}</a>;
    if (/^[\w.+-]+@/.test(part)) return <a key={i} href={`mailto:${part}`}>{part}</a>;
    return <Fragment key={i}>{part}</Fragment>;
  });
}

/** Tiny renderer for content/*.md: `#`/`##` headings, `- ` lists, paragraphs. */
export function renderMarkdown(md: string): ReactNode[] {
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
    else if (line.startsWith('# ')) continue; // the page or modal title replaces it
    else out.push(<p key={out.length}>{inline(line)}</p>);
  }
  flush();
  return out;
}
