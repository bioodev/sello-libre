import { Modal } from './Modal'

interface ConfirmDialogProps {
  isOpen: boolean
  title: string
  message: string
  confirmLabel: string
  cancelLabel: string
  closeLabel?: string
  onConfirm: () => void
  onCancel: () => void
}

/** Confirmación de acciones destructivas sobre el Modal accesible (foco atrapado, Esc, restaura el foco). */
export function ConfirmDialog({
  isOpen,
  title,
  message,
  confirmLabel,
  cancelLabel,
  closeLabel,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  return (
    <Modal isOpen={isOpen} onClose={onCancel} title={title} size="sm" closeLabel={closeLabel}>
      <p className="text-sm mb-6">{message}</p>
      <div className="flex justify-end gap-3">
        <button
          type="button"
          onClick={onCancel}
          className="px-4 py-2 text-sm font-bold uppercase border-2 border-current focus-visible:ring-2 focus-visible:ring-(--accent)"
        >
          {cancelLabel}
        </button>
        <button
          type="button"
          onClick={onConfirm}
          className="px-4 py-2 text-sm font-bold uppercase border-2 border-red-700 bg-red-700 text-white focus-visible:ring-2 focus-visible:ring-(--accent)"
        >
          {confirmLabel}
        </button>
      </div>
    </Modal>
  )
}
