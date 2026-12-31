import { useState } from 'react'
import { fieldClass, labelClass, primaryButton } from './fields'

/** Boxes for an answer that has to be typed, such as water test results. Empty ones are left out. */
export default function AnswerFields({ labels, onSend }) {
  const [values, setValues] = useState({})
  const filled = labels.filter((label) => values[label]?.trim())

  const submit = (event) => {
    event.preventDefault()
    if (filled.length > 0) onSend(filled.map((label) => `${label}: ${values[label].trim()}`).join('\n'))
  }

  // Enter goes on to the next box, so that a half-filled answer is not sent by accident.
  const nextOnEnter = (event, i) => {
    if (event.key !== 'Enter' || i === labels.length - 1) return
    event.preventDefault()
    event.currentTarget.form.elements[i + 1].focus()
  }

  return (
    <form onSubmit={submit} aria-label="Your answers" className="rounded-lg border border-gray-200 px-4 py-4 space-y-4">
      <p className="text-sm text-gray-600">Fill in what you have, and leave the rest empty.</p>
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 items-end">
        {labels.map((label, i) => (
          <label key={label} className="block">
            <span className={labelClass}>{label}</span>
            <input
              value={values[label] ?? ''}
              onChange={(e) => setValues({ ...values, [label]: e.target.value })}
              onKeyDown={(e) => nextOnEnter(e, i)}
              maxLength={200}
              autoComplete="off"
              enterKeyHint={i === labels.length - 1 ? 'send' : 'next'}
              className={fieldClass}
            />
          </label>
        ))}
      </div>
      <button type="submit" disabled={filled.length === 0} className={primaryButton}>Send these answers</button>
    </form>
  )
}
