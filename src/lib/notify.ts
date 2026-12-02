export async function showNotification(title: string, body: string) {
  try {
    const reg = await navigator.serviceWorker?.getRegistration()
    if (reg) return await reg.showNotification(title, { body, icon: '/icon-192.png', badge: '/favicon-32.png' })
    new Notification(title, { body, icon: '/icon-192.png' })
  } catch { /* dəstəklənmir */ }
}
