import type { Ref } from 'react'
import searchIcon from '../assets/icon-search.svg'
import './PlaceField.css'

type PlaceFieldProps = {
  id: string
  label: string
  value: string | null
  helper?: string
  error?: string
  buttonRef?: Ref<HTMLButtonElement>
  onClick: () => void
}

export default function PlaceField({ id, label, value, helper, error, buttonRef, onClick }: PlaceFieldProps) {
  const labelId = `${id}-label`
  const messageId = `${id}-message`
  const message = error ?? helper

  return (
    <div className={error ? 'place-field place-field--error' : 'place-field'}>
      <span className="place-field__label" id={labelId}>
        {label}
      </span>
      <button
        ref={buttonRef}
        id={id}
        type="button"
        className="place-field__control"
        aria-labelledby={`${labelId} ${id}`}
        aria-describedby={message ? messageId : undefined}
        aria-invalid={error ? true : undefined}
        onClick={onClick}
      >
        <img src={searchIcon} alt="" width={20} height={20} />
        <span className={value ? 'place-field__value' : 'place-field__value place-field__value--empty'}>
          {value ?? 'Choose a place'}
        </span>
        {value && <img className="place-field__trailing" src={searchIcon} alt="" width={20} height={20} />}
      </button>
      {message && (
        <p id={messageId} className={error ? 'place-field__error' : 'place-field__helper'}>
          {message}
        </p>
      )}
    </div>
  )
}
