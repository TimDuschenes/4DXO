import { Modal } from './Modal';

export function RestartModal({ onConfirm, onClose }: { onConfirm: () => void; onClose: () => void }) {
  return (
    <Modal title="Are you sure you want to restart?" onClose={onClose}>
      <div className="modal-actions">
        <button type="button" className="modal-btn" onClick={onClose}>Cancel</button>
        <button type="button" className="modal-btn primary" onClick={onConfirm}>Restart</button>
      </div>
    </Modal>
  );
}
