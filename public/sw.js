self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', event => event.waitUntil(self.clients.claim()))

self.addEventListener('push', event => {
  let payload = {}
  try {
    payload = event.data ? event.data.json() : {}
  } catch {
    payload = { title: 'TutorGem', body: event.data?.text() || 'You have a new update.' }
  }

  const title = payload.title || 'TutorGem'
  const options = {
    body: payload.body || 'You have a new update in your learning space.',
    icon: '/icons/tutorgem-mark.svg',
    badge: '/icons/tutorgem-mark.svg',
    tag: payload.tag || 'tutorgem-update',
    renotify: false,
    data: {
      path: payload.path || 'Notifications',
      notificationId: payload.notificationId || null
    }
  }
  event.waitUntil(self.registration.showNotification(title, options))
})

self.addEventListener('notificationclick', event => {
  event.notification.close()
  const path = event.notification.data?.path || 'Notifications'
  const target = new URL('/?open=' + encodeURIComponent(path), self.location.origin).href
  event.waitUntil((async () => {
    const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
    for (const client of windows) {
      if (client.url.startsWith(self.location.origin) && 'focus' in client) {
        await client.focus()
        client.postMessage({ type: 'TUTORGEM_NAVIGATE', path })
        return
      }
    }
    await self.clients.openWindow(target)
  })())
})
