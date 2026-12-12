import './ReflectSheets.css'

type NoteFieldProps = {
  id: string
  value: string
  onChange: (value: string) => void
}

export default function NoteField({ id, value, onChange }: NoteFieldProps) {
  return (
    <div className="note-sheet__field">
      <div className="note-sheet__field-head">
        <label className="note-sheet__label note-sheet__label--strong" htmlFor={id}>
          Note
        </label>
        <span className="note-sheet__label">Optional</span>
      </div>
      <textarea
        id={id}
        className="note-sheet__textarea"
        rows={3}
        maxLength={500}
        value={value}
        aria-describedby={`${id}-help`}
        onChange={(event) => onChange(event.target.value)}
      />
      <p className="note-sheet__help" id={`${id}-help`}>
        Only you can see your notes. Please don’t write names or health details.
      </p>
    </div>
  )
}