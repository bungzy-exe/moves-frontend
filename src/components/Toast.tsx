import './Toast.css'

type ToastProps = {
  message: string
  actionLabel?: string
  onAction?: () => void
}

export default function Toast({ message, actionLabel, onAction }: ToastProps) {
  return (
    <div className="toast" role="status">
      <span className="toast__message">{message}</span>
      {actionLabel && onAction && (
        <button type="button" className="toast__action" onClick={onAction}>
          {actionLabel}
        </button>
      )}
    </div>
  )
}
