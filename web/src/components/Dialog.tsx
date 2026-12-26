import { useLayoutEffect, useRef, type ReactNode } from 'react'

interface Props {
  // The id of the heading that names the dialog.
  labelledBy: string
  onClose: () => void
  children: ReactNode
}

// A modal dialog, open for as long as it's rendered. Escape and a click on the
// dimmed backdrop close it.
export function Dialog({ labelledBy, onClose, children }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  // Selecting text can end on the backdrop, which the browser also reports as a
  // click there. Only a click that started there closes the dialog.
  const pressedBackdrop = useRef(false)

  // A layout effect, so that close() runs before the dialog leaves the page.
  // That's what puts focus back on whatever opened it.
  useLayoutEffect(() => {
    const dialog = dialogRef.current
    dialog?.showModal()
    return () => dialog?.close()
  }, [])

  return (
    <dialog
      ref={dialogRef}
      className="dialog"
      aria-labelledby={labelledBy}
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
      onMouseDown={(event) => {
        pressedBackdrop.current = event.target === event.currentTarget
      }}
      onClick={(event) => {
        if (pressedBackdrop.current && event.target === event.currentTarget) onClose()
      }}
    >
      {children}
    </dialog>
  )
}
