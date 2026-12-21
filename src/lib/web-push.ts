import type { SupabaseClient } from '@supabase/supabase-js'

// Public VAPID key is intentionally client-visible; keep the matching private key in Supabase Edge Function secrets only.
const publicKey = 'BFa_ypNjA13vUPNBKKZpH2-Vvekl2b60Ly6RRX5BxxmcIfpK9daZLgfcl1k2-pKUW7Z9wWfmXbLiGz0CzWTVgcQ'

function decodeBase64Url(value: string) {
  const padding = '='.repeat((4 - value.length % 4) % 4)
  const base64 = (value + padding).replace(/-/g, '+').replace(/_/g, '/')
  const raw = window.atob(base64)
  return Uint8Array.from(raw, char => char.charCodeAt(0))
}

export function supportsWebPush() {
  return typeof window !== 'undefined'
    && window.isSecureContext
    && 'serviceWorker' in navigator
    && 'PushManager' in window
    && 'Notification' in window
}

export async function getWebPushState() {
  if (!supportsWebPush()) return { supported: false, enabled: false, permission: 'unsupported' as NotificationPermission | 'unsupported' }
  const registration = await navigator.serviceWorker.getRegistration('/') ?? await navigator.serviceWorker.register('/sw.js')
  const subscription = await registration.pushManager.getSubscription()
  return {
    supported: true,
    enabled: Boolean(subscription),
    permission: Notification.permission
  }
}

export async function enableWebPush(client: SupabaseClient) {
  if (!supportsWebPush()) throw new Error('This browser does not support web push notifications. Try Chrome on Android, laptop or Chromebook.')
    const { data: auth, error: authError } = await client.auth.getUser()
  if (authError || !auth.user) throw new Error('Sign in before enabling device notifications.')

  const permission = Notification.permission === 'granted'
    ? 'granted'
    : await Notification.requestPermission()
  if (permission !== 'granted') throw new Error('Notification permission was not granted. You can enable it in your browser settings.')

  const registration = await navigator.serviceWorker.register('/sw.js')
  await navigator.serviceWorker.ready
  let subscription = await registration.pushManager.getSubscription()
  if (!subscription) {
    subscription = await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: decodeBase64Url(publicKey)
    })
  }

  const { error } = await client.from('push_subscriptions').upsert({
    user_id: auth.user.id,
    endpoint: subscription.endpoint,
    subscription: subscription.toJSON(),
    expiration_time: subscription.expirationTime ? new Date(subscription.expirationTime).toISOString() : null,
    updated_at: new Date().toISOString()
  }, { onConflict: 'endpoint' })
  if (error) throw new Error('The device subscription could not be saved: ' + error.message)
  return subscription
}

export async function disableWebPush(client: SupabaseClient) {
  if (!supportsWebPush()) return
  const registration = await navigator.serviceWorker.getRegistration('/')
  const subscription = await registration?.pushManager.getSubscription()
  if (!subscription) return
  const endpoint = subscription.endpoint
  const { data: auth } = await client.auth.getUser()
  if (auth.user) {
    const { error } = await client.from('push_subscriptions').delete().eq('user_id', auth.user.id).eq('endpoint', endpoint)
    if (error) throw new Error('Could not remove this device from TutorGem: ' + error.message)
  }
  await subscription.unsubscribe()
}
