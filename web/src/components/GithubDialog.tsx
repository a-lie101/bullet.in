import { useEffect, useRef, useState, type FormEvent, type MouseEvent } from 'react'
import { ApiError, api, describeSync, errorMessage } from '../api'
import type { GithubStatus } from '../types'

interface Props {
  status: GithubStatus
  onClose: () => void
  // A token was saved (and the first import ran, or failed with syncError).
  onConnected: (status: GithubStatus, notice: string | null, syncError: string | null) => void
  onDisconnected: () => void
  onSignedOut: () => void
}

// Classic token page with the repo scope ticked, which private repositories need.
const NEW_TOKEN_URL = 'https://github.com/settings/tokens/new?scopes=repo&description=bullet.in'

function formatTime(iso: string): string {
  return new Date(iso).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })
}

export function GithubDialog({ status, onClose, onConnected, onDisconnected, onSignedOut }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const [token, setToken] = useState('')
  const [busy, setBusy] = useState(false)
  const [confirmingDisconnect, setConfirmingDisconnect] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const dialog = dialogRef.current
    if (dialog && !dialog.open) dialog.showModal()
  }, [])

  function fail(caught: unknown) {
    if (caught instanceof ApiError && caught.status === 401) {
      onSignedOut()
      return
    }
    setError(errorMessage(caught))
    setBusy(false)
  }

  async function saveToken(event: FormEvent) {
    event.preventDefault()
    if (!token.trim()) {
      setError('Paste a GitHub token')
      return
    }
    setBusy(true)
    setError(null)
    try {
      const result = await api.connectGithub(token.trim())
      setToken('')
      setBusy(false)
      onConnected(result.github, result.summary ? describeSync(result.summary) : null, result.syncError)
    } catch (caught) {
      fail(caught)
    }
  }

  async function disconnect() {
    if (!confirmingDisconnect) {
      setConfirmingDisconnect(true)
      return
    }
    setBusy(true)
    try {
      await api.disconnectGithub()
      onDisconnected()
    } catch (caught) {
      fail(caught)
    }
  }

  function handleBackdropClick(event: MouseEvent<HTMLDialogElement>) {
    if (event.target === dialogRef.current) onClose()
  }

  return (
    <dialog
      ref={dialogRef}
      className="dialog"
      aria-labelledby="github-dialog-title"
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
      onClick={handleBackdropClick}
    >
      <form className="dialog-body" onSubmit={saveToken}>
        <h2 id="github-dialog-title" className="dialog-title">
          GitHub
        </h2>

        {status.connected ? (
          <div className="github-status">
            <p>
              Connected as <strong>{status.login}</strong>. Open issues assigned to you are imported to To do
              {status.syncIntervalMinutes > 0 ? `, every ${status.syncIntervalMinutes} minutes` : ''}.
            </p>
            <p className="muted">
              {status.lastSyncAt ? `Last synced ${formatTime(status.lastSyncAt)}.` : 'Not synced yet.'} Disconnecting
              keeps the imported cards on the board.
            </p>
            {status.lastSyncError && (
              <p className="form-error" role="alert">
                {status.lastSyncError}
                {status.needsToken ? ' Paste a new token below.' : ''}
              </p>
            )}
          </div>
        ) : (
          <div className="github-status">
            <p>
              Paste a GitHub personal access token. bullet.in imports the open issues assigned to you from every
              repository the token can see, and keeps them in sync.
            </p>
            <p className="muted">
              <a href={NEW_TOKEN_URL} target="_blank" rel="noopener noreferrer">
                Create a classic token on GitHub
              </a>{' '}
              with the <code>repo</code> scope for private repositories, or with no scopes for public ones only. The
              token is stored encrypted and never shown again.
            </p>
          </div>
        )}

        <label className="field">
          <span>{status.connected ? 'Replace the token' : 'Token'}</span>
          <input
            type="password"
            value={token}
            onChange={(e) => setToken(e.target.value)}
            autoComplete="off"
            spellCheck={false}
            placeholder="ghp_…"
            maxLength={255}
          />
        </label>

        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}

        <div className="dialog-actions">
          {status.connected && (
            <button
              type="button"
              className={`button ${confirmingDisconnect ? 'button--danger' : 'button--ghost-danger'}`}
              onClick={disconnect}
              disabled={busy}
            >
              {confirmingDisconnect ? 'Click again to disconnect' : 'Disconnect'}
            </button>
          )}
          <span className="spacer" />
          <button type="button" className="button button--ghost" onClick={onClose} disabled={busy}>
            Close
          </button>
          <button type="submit" className="button button--primary" disabled={busy}>
            {busy ? 'Checking…' : status.connected ? 'Save token' : 'Connect'}
          </button>
        </div>
      </form>
    </dialog>
  )
}
