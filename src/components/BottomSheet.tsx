import { useEffect, useRef, type ReactNode } from 'react'
import closeIcon from '../assets/icon-close.svg'
import './BottomSheet.css'

type BottomSheetProps = {
  title: string
  open: boolean
  onClose: () => void
  children: ReactNode
}

export default function BottomSheet({ title, open, onClose, children }: BottomSheetProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (open && !dialog.open) {
      dialog.showModal()
      dialog.focus()
    }
    if (!open && dialog.open) dialog.close()
  }, [open])

  return (
    <dialog
      ref={dialogRef}
      className="bottom-sheet"
      aria-labelledby="bottom-sheet-title"
      tabIndex={-1}
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
      onClick={(event) => {
        if (event.target === dialogRef.current) onClose()
      }}
    >
      <div className="bottom-sheet__panel">
        <span className="bottom-sheet__handle" aria-hidden="true" />
        <div className="bottom-sheet__header">
          <h2 className="bottom-sheet__title" id="bottom-sheet-title">
            {title}
          </h2>
          <button type="button" className="bottom-sheet__close" aria-label="Close" onClick={onClose}>
            <img src={closeIcon} alt="" width={24} height={24} />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  )
}