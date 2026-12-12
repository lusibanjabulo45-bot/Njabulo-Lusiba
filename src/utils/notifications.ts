import type {NewReleaseInfo} from '../types/music';

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export async function subscribePhoneNotifications(requestPermission = false): Promise<boolean> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return false;
  }

  let permission = Notification.permission;
  if (permission === 'default' && requestPermission) {
    permission = await Notification.requestPermission();
  }

  if (permission !== 'granted') {
    return false;
  }

  if (!('serviceWorker' in navigator) || !('PushManager' in window)) {
    return true;
  }

  try {
    const registration = await navigator.serviceWorker.ready;
    const keyResp = await fetch('/api/push/vapid-public-key');
    if (!keyResp.ok) return true;

    const {publicKey} = (await keyResp.json()) as {publicKey: string};
    if (!publicKey) return true;

    let subscription = await registration.pushManager.getSubscription();
    if (!subscription) {
      const appServerKey = urlBase64ToUint8Array(publicKey);
      subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: appServerKey.buffer as ArrayBuffer,
      });
    }

    await fetch('/api/push/subscribe', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify(subscription.toJSON()),
    });
    return true;
  } catch {
    return true;
  }
}

export async function broadcastNewRelease(release: NewReleaseInfo): Promise<{
  notificationText: string;
  delivered: number;
}> {
  const notificationText =
    release.notificationText?.trim() || `New Release from ${release.artist} - ${release.title}`;

  // Ensure phone is subscribed if permission already granted or ask once
  await subscribePhoneNotifications(true);

  let delivered = 0;
  try {
    const resp = await fetch('/api/releases', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify(release),
    });
    if (resp.ok) {
      const data = (await resp.json()) as {delivered?: number};
      delivered = data.delivered ?? 0;
    }
  } catch {
    // Offline or unreachable server — still trigger local SW notification if granted
  }

  // If browser push didn't deliver (e.g. offline/localhost), still display via Service Worker
  if (delivered === 0 && typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
    try {
      if ('serviceWorker' in navigator) {
        const reg = await navigator.serviceWorker.ready;
        await reg.showNotification('AYBULLO', {
          body: notificationText,
          icon: '/pwa-192x192.png',
          badge: '/pwa-192x192.png',
          tag: 'aybullo-new-release',
        });
      } else {
        new Notification('AYBULLO', {
          body: notificationText,
          icon: '/pwa-192x192.png',
        });
      }
    } catch {
      // Ignore notification display restriction
    }
  }

  return {notificationText, delivered};
}
