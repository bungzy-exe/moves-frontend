import { useState } from 'react'
import BottomSheet from './BottomSheet'
import Button from './Button'
import NoteField from './NoteField'
import './ReflectSheets.css'

type ReasonNoteSheetProps = {
  initial: string
  onSave: (text: string) => void
  onClose: () => void
}

export default function ReasonNoteSheet({ initial, onSave, onClose }: ReasonNoteSheetProps) {
  const [text, setText] = useState(initial)

  return (
    <BottomSheet title="Note · Other" open onClose={onClose}>
      <div className="note-sheet">
        <div>
          <h3 className="note-sheet__question">What made this journey different?</h3>
          <p className="note-sheet__hint">Optional. Write a few words, or leave it.</p>
        </div>
        <NoteField id="reason-note-text" value={text} onChange={setText} />
        <Button onClick={() => onSave(text.trim())}>Save</Button>
      </div>
    </BottomSheet>
  )
}