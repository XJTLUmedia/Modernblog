'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import type { ProviderKey } from '@/lib/api-keys'

const endpoint = '/api/user/settings/api-keys'
const fields: Record<ProviderKey, string> = {
  OPENAI_API_KEY: 'OpenAI API key',
  GOOGLE_API_KEY: 'Google Custom Search API key',
  GOOGLE_CX: 'Google search engine ID',
  REPLICATE_API_TOKEN: 'Replicate API token',
}
type KeyState = { values: Partial<Record<ProviderKey, string>>; enabled: boolean; legacy: boolean; saved: boolean }

async function loadKeys(signal?: AbortSignal): Promise<KeyState> {
  const response = await fetch(endpoint, { signal, cache: 'no-store' })
  const data = await response.json()
  if (!response.ok) throw new Error(data.error || 'Unable to read saved keys.')
  return {
    values: data,
    enabled: response.headers.get('X-Key-Storage') === 'enabled',
    legacy: response.headers.get('X-Key-Legacy') === 'true',
    saved: response.headers.get('X-Key-Saved') === 'true',
  }
}

export function ApiKeySettings() {
  const [state, setState] = useState<KeyState>()
  const [busy, setBusy] = useState(false)
  const [editing, setEditing] = useState<ProviderKey>()
  const [value, setValue] = useState('')
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    const controller = new AbortController()
    loadKeys(controller.signal).then(setState).catch(e => {
      if (!controller.signal.aborted) setError(e.message)
    })
    return () => controller.abort()
  }, [])

  function edit(field?: ProviderKey) {
    setEditing(field)
    setValue('')
    setNotice('')
    setError('')
  }

  async function update(changes: Partial<Record<ProviderKey, string>> | null) {
    if (busy) return
    setBusy(true)
    setNotice('')
    setError('')
    try {
      const result = await fetch(endpoint, changes === null ? { method: 'DELETE' } : {
        method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(changes),
      })
      if (!result.ok) throw new Error((await result.json()).error || 'Your changes could not be saved.')
      edit()
      setState(undefined)
      setState(await loadKeys())
      setNotice(changes === null ? 'All personal keys removed.' : 'Personal key settings saved.')
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to access key settings.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Card className="border-2 shadow-sm">
      <CardHeader>
        <CardTitle>Personal API keys</CardTitle>
        <CardDescription>
          Article quizzes and the editor work without a key. Optional provider tools send requests to that provider and may incur charges.
          Your saved keys take priority over any credentials shared by the site owner.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        <div aria-live="polite">
          {error && <p role="alert" className="text-destructive">{error}</p>}
          {notice && <p>{notice}</p>}
          {!state && !error && <p>Loading key settings…</p>}
        </div>
        {state?.legacy && <div className="space-y-2 rounded-lg border p-3">
          <p>This account has older unencrypted credentials. Provider tools will ignore them until you encrypt or remove them. Rotate any keys that may have been exposed.</p>
          {state.enabled && <Button disabled={busy} onClick={() => update({})}>Encrypt saved keys</Button>}
        </div>}
        {state && !state.enabled && <p>Personal key storage is off. The site owner must configure an encryption secret to enable it.</p>}
        {state && (Object.keys(fields) as ProviderKey[]).map(key => (
          <div key={key} className="space-y-2">
            <Label htmlFor={key}>{fields[key]}</Label>
            {editing === key ? (
              <form className="flex flex-wrap gap-2" onSubmit={e => {
                e.preventDefault()
                if (value.trim()) void update({ [key]: value.trim() })
              }}>
                <Input id={key} className="min-w-44 flex-1" type="password" autoComplete="new-password" maxLength={4096}
                  placeholder="Enter new value" value={value} onChange={e => setValue(e.target.value)} disabled={busy} required />
                <Button type="submit" disabled={busy || !value.trim()}>Save</Button>
                <Button type="button" variant="outline" disabled={busy} onClick={() => edit()}>Cancel</Button>
              </form>
            ) : (
              <div className="flex flex-wrap gap-2">
                <Input id={key} className="min-w-36 flex-1" readOnly value={state.values[key] || ''} placeholder="No personal key" />
                {state.enabled && !state.legacy && <>
                  <Button variant="outline" disabled={busy || !!editing} onClick={() => edit(key)}>{state.values[key] ? 'Replace' : 'Set'}</Button>
                  {state.values[key] && <Button variant="outline" disabled={busy || !!editing} onClick={() => {
                    if (window.confirm('Remove your ' + fields[key] + '?')) void update({ [key]: '' })
                  }}>Remove</Button>}
                </>}
              </div>
            )}
          </div>
        ))}
        {(state?.saved || (!state && error)) && <Button variant="destructive" disabled={busy || !!editing} onClick={() => {
          if (window.confirm('Permanently remove all personal keys from your account, including any older credentials?')) void update(null)
        }}>Remove all personal keys</Button>}
      </CardContent>
    </Card>
  )
}
