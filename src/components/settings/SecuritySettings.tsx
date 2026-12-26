'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import { Lock, Key } from 'lucide-react'
import { useToast } from '@/hooks/use-toast'
import { useAuth } from '@/hooks/use-auth'

export function SecuritySettings() {
    const { toast } = useToast()
    const [others, setOthers] = useState<number | null>(null)
    const [busy, setBusy] = useState(false)
    const [status, setStatus] = useState('')
    const endpoint = '/api/user/security/sessions'

    useEffect(() => {
        const controller = new AbortController()
        fetch(endpoint, { cache: 'no-store', signal: controller.signal })
            .then(async response => {
                if (!response.ok) throw new Error()
                const { others } = await response.json()
                if (!controller.signal.aborted) setOthers(others)
            })
            .catch(() => { if (!controller.signal.aborted) setStatus('Unable to load sessions.') })
        return () => controller.abort()
    }, [])

    async function revokeOthers() {
        setBusy(true)
        try {
            const response = await fetch(endpoint, { method: 'DELETE' })
            if (!response.ok) throw new Error()
            setOthers((await response.json()).others)
            setStatus('Other sessions signed out.')
        } catch {
            setStatus('Unable to sign out other sessions. Please try again.')
        } finally {
            setBusy(false)
        }
    }

    const { user } = useAuth()

    // Ensure user is loaded
    if (!user) {
        return null // Or loading spinner, handled by parent usually
    }

    const handlePasswordUpdate = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault()
        const form = e.currentTarget
        const currentPassword = (document.getElementById('current') as HTMLInputElement).value
        const newPassword = (document.getElementById('new') as HTMLInputElement).value
        const confirmPassword = (document.getElementById('confirm') as HTMLInputElement).value

        if (newPassword !== confirmPassword) {
            toast({ title: "Error", description: "Passwords do not match", variant: "destructive" })
            return
        }

        setBusy(true)
        try {
            const res = await fetch('/api/user/security/password', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    currentPassword,
                    newPassword
                })
            })

            if (!res.ok) {
                const data = await res.json()
                throw new Error(data.error || "Failed")
            }

            form.reset()
            setOthers(0)
            setStatus("Password changed. Other sessions signed out.")
            toast({
                title: "Password updated",
                description: "Your password has been changed successfully.",
            })
        } catch (error: any) {
            toast({ title: "Error", description: error.message, variant: "destructive" })
        } finally {
            setBusy(false)
        }
    }

    return (
        <div className="space-y-6">
            <Card className="border-2 shadow-sm">
                <CardHeader>
                    <div className="flex items-center gap-2">
                        <div className="p-2 bg-red-500/10 rounded-lg text-red-600">
                            <Lock className="h-5 w-5" />
                        </div>
                        <div>
                            <CardTitle>Security Dashboard</CardTitle>
                            <CardDescription>
                                Manage your password and account security settings.
                            </CardDescription>
                        </div>
                    </div>
                </CardHeader>
                <CardContent className="space-y-6">
                    {/* Password Change */}
                    <form onSubmit={handlePasswordUpdate} className="space-y-4">
                        <h3 className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Change Password</h3>
                        <div className="grid gap-4">
                            <div className="space-y-2">
                                <Label htmlFor="current">Current Password</Label>
                                <Input id="current" autoComplete="current-password" type="password" required />
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <Label htmlFor="new">New Password</Label>
                                    <Input id="new" type="password" autoComplete="new-password" required />
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="confirm">Confirm New Password</Label>
                                    <Input id="confirm" type="password" autoComplete="new-password" required />
                                </div>
                            </div>
                        </div>
                        <div className="flex justify-end">
                            <Button type="submit" disabled={busy} variant="outline" size="sm" className="gap-2">
                                <Key className="h-4 w-4" />
                                Update Password
                            </Button>
                        </div>
                    </form>

                    <section className="space-y-3 border-t pt-6">
                        <h3 className="font-medium">Other sessions</h3>
                        {others !== null && <p>Active sessions on other browsers or devices · {others}</p>}
                        <p role="status">{status}</p>
                        <Button variant="outline" disabled={busy || others === 0} onClick={revokeOthers}>Sign out other sessions</Button>
                    </section>
                </CardContent>
            </Card>
        </div>
    )
}
