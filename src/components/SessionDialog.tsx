import { useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { SESSION_ENDED_EVENT } from '../api/session'
import Button from './Button'
import './SessionDialog.css'

export default function SessionDialog() {
  const [open, setOpen] = useState(false)
  const dialogRef = useRef<HTMLDialogElement>(null)
  const location = useLocation()
  const navigate = useNavigate()

  useEffect(() => {
    const show = () => setOpen(true)
    window.addEventListener(SESSION_ENDED_EVENT, show)
    return () => window.removeEventListener(SESSION_ENDED_EVENT, show)
  }, [])

  useEffect(() => {
    const dialog = dialogRef.current
    if (open && dialog && !dialog.open) dialog.showModal()
  }, [open])

  if (!open) return null

  function handleLogIn() {
    setOpen(false)
    navigate('/login', { state: { returnTo: location.pathname } })
  }

  return (
    <dialog
      ref={dialogRef}
      className="session-dialog"
      role="alertdialog"
      aria-labelledby="session-dialog-title"
      aria-describedby="session-dialog-body"
      onCancel={(event) => event.preventDefault()}
    >
      <h2 id="session-dialog-title" className="session-dialog__title">
        Log in again
      </h2>
      <p id="session-dialog-body" className="session-dialog__body">
        Your session has ended. Anything you haven’t saved stays here where possible.
      </p>
      <Button onClick={handleLogIn}>Log in</Button>
    </dialog>
  )
}