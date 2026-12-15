import rules from '../../../../content/rules.md?raw';
import { renderMarkdown } from '../markdown';
import { Modal } from './Modal';

export function RulesModal({ onClose }: { onClose: () => void }) {
  return (
    <Modal title="How to play" onClose={onClose}>
      <div className="rules">{renderMarkdown(rules)}</div>
    </Modal>
  );
}
