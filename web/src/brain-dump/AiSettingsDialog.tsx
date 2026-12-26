import { useState, type FormEvent } from 'react'
import { ApiError, api, errorMessage } from '../api'
import { Dialog } from '../components/Dialog'
import { formatMicros } from '../money'
import type { AiModelChoice, AiStatus, SettingsChanges } from '../types'
import { BrainDumpConsent, CONSENT_VERSION } from './BrainDumpConsent'

interface Props {
  status: AiStatus
  onClose: () => void
  // Loads the status again.
  onRefresh: () => Promise<void>
  // Everything was saved, or the key was removed. The notice says which.
  onDone: (notice: string) => void
  onSignedOut: () => void
}

type Action = 'save' | 'test' | 'remove'

const NEW_KEY_URL = 'https://platform.claude.com/keys/api-keys'

function modelLabel({ name, costFactor }: AiModelChoice): string {
  return `${name} (${costFactor === 1 ? 'lowest cost' : `about ${costFactor} times the cost`})`
}

function describeSpending({ spentMicros, limitMicros, resetsAt }: AiStatus['budget']): string {
  if (limitMicros === 0) return "The daily limit on this server is $0, so Claude can't do any paid work."
  const reset = new Date(resetsAt).toLocaleTimeString(undefined, { timeStyle: 'short' })
  return `Spent today: ${formatMicros(spentMicros)} of ${formatMicros(limitMicros)}. The limit starts again at ${reset}.`
}

// Errors are at the end of a long form, out of view after pressing Enter in the
// key field.
function scrollIntoView(error: HTMLElement | null) {
  error?.scrollIntoView({ block: 'nearest' })
}

export function AiSettingsDialog({ status, onClose, onRefresh, onDone, onSignedOut }: Props) {
  const [key, setKey] = useState('')
  // Null until changed here, so that a fresh status still shows through.
  const [newModel, setNewModel] = useState<string | null>(null)
  const [newAgreed, setNewAgreed] = useState<boolean | null>(null)
  const [busy, setBusy] = useState<Action | null>(null)
  const [confirmingRemove, setConfirmingRemove] = useState(false)
  const [error, setError] = useState<string | null>(null)
  // Shown beside the saved key, which can be a long way from the Save button.
  const [testPassed, setTestPassed] = useState('')
  const [testError, setTestError] = useState<string | null>(null)

  const newKey = key.trim()
  const model = newModel ?? status.model
  const hadAgreed = status.consentVersion === CONSENT_VERSION
  const agreed = newAgreed ?? hadAgreed
  const modelName = (id: string) => status.models.find((choice) => choice.id === id)?.name ?? id

  async function run(
    action: Action,
    request: () => Promise<unknown>,
    onSuccess: () => void,
    onFailure: (message: string) => void,
  ) {
    setBusy(action)
    setError(null)
    setTestPassed('')
    setTestError(null)
    try {
      try {
        await request()
      } finally {
        // Failures change the status too: a rejected key is marked, for example.
        await onRefresh()
      }
      onSuccess()
    } catch (caught) {
      if (caught instanceof ApiError && caught.status === 401) onSignedOut()
      else onFailure(errorMessage(caught))
    }
    setBusy(null)
  }

  function save(event: FormEvent) {
    event.preventDefault()
    const changes: SettingsChanges = {}
    if (model !== status.model) changes.aiModel = model
    if (agreed !== hadAgreed) changes.aiConsentVersion = agreed ? CONSENT_VERSION : null
    const hasChanges = Object.keys(changes).length > 0

    if (!newKey && !hasChanges) {
      if (status.connected) onClose()
      else setError('Paste an Anthropic API key')
      return
    }
    void run(
      'save',
      async () => {
        // Before the key, which the server checks against the chosen model.
        if (hasChanges) await api.updateSettings(changes)
        if (newKey) await api.saveAiKey(newKey)
      },
      () => onDone(newKey ? `Anthropic API key saved. It works with ${modelName(model)}.` : 'AI settings saved.'),
      setError,
    )
  }

  function testKey() {
    void run('test', api.testAiKey, () => setTestPassed(`It works with ${modelName(status.model)}.`), setTestError)
  }

  function removeKey() {
    if (!confirmingRemove) {
      setConfirmingRemove(true)
      return
    }
    void run(
      'remove',
      api.removeAiKey,
      () => onDone('Anthropic API key removed. It still works elsewhere until you delete it in the Claude Console.'),
      setError,
    )
  }

  const keyProblem =
    testError ??
    (status.needsKey
      ? 'This key stopped working. Paste a new one below, or fix it in the Claude Console and test it again.'
      : null)

  return (
    <Dialog labelledBy="ai-dialog-title" onClose={onClose}>
      <form className="dialog-body" onSubmit={save}>
        <h2 id="ai-dialog-title" className="dialog-title">
          AI settings
        </h2>

        <div className="dialog-text">
          <p>
            With your own Anthropic API key, Claude can suggest cards for you. Nothing uses the key yet: Brain dump, which
            will turn whatever is on your mind into suggested cards, is still being built.
          </p>
          <p className="muted">
            <a href={NEW_KEY_URL} target="_blank" rel="noopener noreferrer">
              Create a key in the Claude Console
            </a>{' '}
            for a single workspace. It's stored encrypted here and never shown again. Claude's work is billed to the key's
            account, never to a Claude plan.
          </p>
        </div>

        {status.connected && (
          <div className="dialog-text">
            <div className="saved-key">
              <span>
                Saved key: <code>{status.keyHint}</code>
              </span>
              <button type="button" className="button button--small" onClick={testKey} disabled={busy !== null}>
                {busy === 'test' ? 'Testing…' : 'Test key'}
              </button>
              <span role="status">{testPassed}</span>
            </div>
            {keyProblem && (
              <p className="form-error" role="alert">
                {keyProblem}
              </p>
            )}
          </div>
        )}

        <label className="field">
          <span>{status.connected ? 'Replace the key' : 'Anthropic API key'}</span>
          <input
            type="password"
            value={key}
            onChange={(e) => setKey(e.target.value)}
            // With "off", browsers can fill in the saved bullet.in password.
            autoComplete="new-password"
            spellCheck={false}
            placeholder="sk-ant-…"
            maxLength={255}
          />
        </label>

        <label className="field">
          <span>Model</span>
          <select value={model} onChange={(e) => setNewModel(e.target.value)}>
            {status.models.map((choice) => (
              <option key={choice.id} value={choice.id}>
                {modelLabel(choice)}
              </option>
            ))}
          </select>
        </label>

        <p className="dialog-text">{describeSpending(status.budget)}</p>

        {status.brainDump ? (
          <fieldset className="consent dialog-text">
            <legend>Before Claude sorts your dump</legend>
            <BrainDumpConsent />
            <label className="checkbox">
              <input type="checkbox" checked={agreed} onChange={(e) => setNewAgreed(e.target.checked)} />
              I agree to this
            </label>
          </fieldset>
        ) : (
          <p className="dialog-text">Brain dump is off on this server, because anyone can sign up here.</p>
        )}

        {error && (
          <p className="form-error" role="alert" ref={scrollIntoView}>
            {error}
          </p>
        )}

        <div className="dialog-actions">
          {status.connected && (
            <button
              type="button"
              className={`button ${confirmingRemove ? 'button--danger' : 'button--ghost-danger'}`}
              onClick={removeKey}
              disabled={busy !== null}
            >
              {confirmingRemove ? 'Click again to remove' : 'Remove key'}
            </button>
          )}
          <span className="spacer" />
          <button type="button" className="button button--ghost" onClick={onClose} disabled={busy !== null}>
            Close
          </button>
          <button type="submit" className="button button--primary" disabled={busy !== null}>
            {busy === 'save' ? (newKey ? 'Checking…' : 'Saving…') : 'Save'}
          </button>
        </div>
      </form>
    </Dialog>
  )
}
