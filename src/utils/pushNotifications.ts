/**
 * ONOA Fitness — Web Push Notifications Utility
 * Uses the standard Web Push API (no Firebase).
 * Stores subscriptions in Supabase `push_subscriptions` table.
 */
import { supabase } from '@/utils/supabase/client';

// VAPID public key — generate a pair via `npx web-push generate-vapid-keys`
// This is the APPLICATION_SERVER_KEY (public key only, safe to expose in frontend)
const VAPID_PUBLIC_KEY = (import.meta as any).env?.VITE_VAPID_PUBLIC_KEY as string || '';

/**
 * Convert a base64 VAPID key to Uint8Array for the Push API
 */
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

/**
 * Check if push notifications are supported in this browser
 */
export function isPushSupported(): boolean {
  return 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
}

/**
 * Get the current push notification permission state
 */
export function getPushPermission(): NotificationPermission {
  if (!isPushSupported()) return 'denied';
  return Notification.permission;
}

/**
 * Check if the user is already subscribed to push notifications
 */
export async function isSubscribed(): Promise<boolean> {
  if (!isPushSupported()) return false;
  
  const registration = await navigator.serviceWorker.ready;
  const subscription = await registration.pushManager.getSubscription();
  return subscription !== null;
}

/**
 * Register the service worker and subscribe to push notifications.
 * Stores the subscription endpoint in Supabase for server-side push later.
 * Returns true on success, false on failure.
 */
export async function subscribeToPush(): Promise<boolean> {
  if (!isPushSupported()) {
    console.warn('[ONOA Push] Push API not supported in this browser.');
    return false;
  }

  if (!VAPID_PUBLIC_KEY) {
    console.warn('[ONOA Push] VAPID_PUBLIC_KEY is not configured. Set VITE_VAPID_PUBLIC_KEY in .env');
    // Still register the SW and request permission for future use
  }

  try {
    // 1. Register the Service Worker
    const registration = await navigator.serviceWorker.register('/sw.js', { scope: '/' });
    await navigator.serviceWorker.ready;

    // 2. Request notification permission
    const permission = await Notification.requestPermission();
    if (permission !== 'granted') {
      console.info('[ONOA Push] Notification permission denied by user.');
      return false;
    }

    // 3. Subscribe to push (only if VAPID key is available)
    if (!VAPID_PUBLIC_KEY) {
      console.info('[ONOA Push] Permission granted. VAPID key needed for full subscription.');
      return true; // Permission granted, but no subscription without VAPID
    }

    const subscription = await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY),
    });

    // 4. Save subscription to Supabase
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      console.warn('[ONOA Push] No authenticated user, subscription not saved.');
      return true; // Still subscribed locally
    }

    const subscriptionJson = subscription.toJSON();
    const { error } = await supabase.from('push_subscriptions').upsert({
      user_id: user.id,
      endpoint: subscriptionJson.endpoint!,
      p256dh: subscriptionJson.keys?.p256dh || '',
      auth_key: subscriptionJson.keys?.auth || '',
    }, {
      onConflict: 'user_id,endpoint',
    });

    if (error) {
      console.error('[ONOA Push] Failed to save subscription to Supabase:', error);
    }

    console.info('[ONOA Push] Successfully subscribed to push notifications.');
    return true;

  } catch (err) {
    console.error('[ONOA Push] Subscription failed:', err);
    return false;
  }
}

/**
 * Unsubscribe from push notifications and remove the subscription from Supabase.
 */
export async function unsubscribeFromPush(): Promise<boolean> {
  if (!isPushSupported()) return false;

  try {
    const registration = await navigator.serviceWorker.ready;
    const subscription = await registration.pushManager.getSubscription();

    if (subscription) {
      const endpoint = subscription.endpoint;
      await subscription.unsubscribe();

      // Remove from Supabase
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        await supabase
          .from('push_subscriptions')
          .delete()
          .eq('user_id', user.id)
          .eq('endpoint', endpoint);
      }
    }

    return true;
  } catch (err) {
    console.error('[ONOA Push] Unsubscribe failed:', err);
    return false;
  }
}
