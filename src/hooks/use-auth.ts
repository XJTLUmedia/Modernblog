'use client'

import { useState, useEffect } from 'react'

export interface User {
    id: string
    email: string
    name: string | null
    avatar?: string | null
    role: string
    isAdmin: boolean
}

export function useAuth() {
    const [user, setUser] = useState<User | null>(null)
    const [loading, setLoading] = useState(true)
    const checkAuth = async (signal?: AbortSignal) => {
        try {
            const res = await fetch('/api/auth/check', { cache: 'no-store', signal })
            const data = res.ok ? await res.json() : null
            if (!signal?.aborted) setUser(data?.authenticated ? data.user : null)
        } catch {
            if (!signal?.aborted) setUser(null)
        } finally {
            if (!signal?.aborted) setLoading(false)
        }
    }

    useEffect(() => {
        const request = new AbortController()
        const refresh = () => { void checkAuth(request.signal) }
        refresh()
        window.addEventListener('pageshow', refresh)
        return () => {
            request.abort()
            window.removeEventListener('pageshow', refresh)
        }
    }, [])

    const logout = async () => {
        try {
            const result = await fetch('/api/auth/logout', { method: 'POST' })
            if (!result.ok) throw new Error()
            setUser(null)
            window.location.replace(window.location.origin)
        } catch {
            window.alert('Could not sign out. Please reconnect and try again.')
        }
    }

    return { user, loading, authenticated: !!user, logout, refresh: () => checkAuth() }
}
