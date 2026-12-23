import { useState } from 'react';
import { Modal } from './components/Modal';
import { createOnlineGame } from './games';
import { navigate } from './router';

/** Home's "New game" dialog: local (one screen) or online (regular / hard), then on to the game. */
export function NewGameModal({ onClose }: { onClose: () => void }) {
  const [where, setWhere] = useState<'online' | 'local'>('online');
  const [hard, setHard] = useState(false);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');

  const start = async () => {
    if (where === 'local') {
      onClose();
      navigate('/local');
      return;
    }
    setBusy(true);
    setProblem('');
    try {
      const { code } = await createOnlineGame(hard);
      onClose();
      navigate(`/${code}`);
    } catch {
      setProblem('Could not create the game. Check your connection and try again.');
      setBusy(false);
    }
  };

  return (
    <Modal title="New game" onClose={onClose}>
      <fieldset className="choice">
        <legend>Where</legend>
        <label><input type="radio" name="where" checked={where === 'online'} onChange={() => setWhere('online')} /> Online, with a friend on their own device</label>
        <label><input type="radio" name="where" checked={where === 'local'} onChange={() => setWhere('local')} /> Local, both players on this screen</label>
      </fieldset>
      {where === 'online' && (
        <fieldset className="choice">
          <legend>Mode</legend>
          <label><input type="radio" name="mode" checked={!hard} onChange={() => setHard(false)} /> Regular</label>
          <label><input type="radio" name="mode" checked={hard} onChange={() => setHard(true)} /> Hard: layers can also turn and flip</label>
        </fieldset>
      )}
      {problem && <p role="alert" className="name-problem">{problem}</p>}
      <div className="modal-actions">
        <button type="button" className="modal-btn" onClick={onClose}>Cancel</button>
        <button type="button" className="modal-btn primary" disabled={busy} onClick={() => void start()}>
          {where === 'local' ? 'Start' : 'Create game'}
        </button>
      </div>
    </Modal>
  );
}
