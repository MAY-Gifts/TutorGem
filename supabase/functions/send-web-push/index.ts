import 'jsr:@supabase/functions-js/edge-runtime.d.ts'
import { createClient } from 'npm:@supabase/supabase-js@2'
import webpush from 'npm:web-push@3.6.7'

type NotificationRecord = {
  id: string
  user_id: string
  title: string
  message: string
  action_path: string | null
}

type WebhookPayload = {
  type: 'INSERT'
  table: 'notifications'
  schema: 'public'
  record: NotificationRecord
}

const supabaseUrl = Deno.env.get('SUPABASE_URL')
const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
const vapidPublicKey = Deno.env.get('VAPID_PUBLIC_KEY')
const vapidPrivateKey = Deno.env.get('VAPID_PRIVATE_KEY')
const vapidSubject = Deno.env.get('VAPID_SUBJECT')

Deno.serve(async request => {
  if (!supabaseUrl || !serviceRoleKey || !vapidPublicKey || !vapidPrivateKey || !vapidSubject) {
    console.error('Push delivery secrets are not configured.')
    return Response.json({ error: 'Push delivery is not configured.' }, { status: 503 })
  }

  const admin = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false }
  })
  webpush.setVapidDetails(vapidSubject, vapidPublicKey, vapidPrivateKey)
  if (request.method !== 'POST') return new Response('Method not allowed', { status: 405 })

  let payload: WebhookPayload
  try {
    payload = await request.json()
  } catch {
    return Response.json({ error: 'Invalid webhook payload.' }, { status: 400 })
  }

  if (payload.type !== 'INSERT' || payload.schema !== 'public' || payload.table !== 'notifications'
    || !payload.record?.id || !payload.record?.user_id || !payload.record?.title || !payload.record?.message) {
    return Response.json({ error: 'Unsupported notification event.' }, { status: 400 })
  }

  const { data: rows, error } = await admin
    .from('push_subscriptions')
    .select('id,endpoint,subscription')
    .eq('user_id', payload.record.user_id)

  if (error) {
    console.error('Could not load push subscriptions:', error.message)
    return Response.json({ error: 'Could not load device subscriptions.' }, { status: 500 })
  }

  let sent = 0
  let removed = 0
  let failed = 0
  const body = JSON.stringify({
    title: payload.record.title,
    body: payload.record.message,
    path: payload.record.action_path || 'Notifications',
    notificationId: payload.record.id,
    tag: 'tutorgem-' + payload.record.id
  })

  for (const row of rows || []) {
    try {
      await webpush.sendNotification(row.subscription, body, { TTL: 60 * 60 })
      sent += 1
    } catch (error) {
      const statusCode = typeof error === 'object' && error !== null && 'statusCode' in error
        ? Number((error as { statusCode: unknown }).statusCode)
        : 0
      if (statusCode === 404 || statusCode === 410) {
        const { error: deleteError } = await admin.from('push_subscriptions').delete().eq('id', row.id)
        if (deleteError) console.error('Could not remove expired push subscription:', deleteError.message)
        else removed += 1
      } else {
        failed += 1
        console.error('Web push delivery failed:', statusCode, error)
      }
    }
  }

  return Response.json({ ok: true, sent, removed, failed })
})
