import { Capacitor, registerPlugin } from '@capacitor/core';

// Register the native Capacitor 8 plugin
const EmergencyLock = registerPlugin('EmergencyLock');

/**
 * EmergencyLockService
 * 
 * Safely bridges the React web frontend to the native Android EmergencyLockPlugin.
 * Fully safe for browser environments (graceful fallback without crashing).
 */
export const emergencyLockService = {
  /**
   * Check if running on a native platform (Android/iOS)
   */
  isNative: () => Capacitor.isNativePlatform(),

  /**
   * Check if the native emergency lock feature is available
   */
  isAvailable: async () => {
    if (!Capacitor.isNativePlatform()) {
      return {
        available: false,
        platform: 'web',
        reason: 'Emergency lock-screen feature requires the native Android LifeLink application.',
      };
    }
    try {
      const res = await EmergencyLock.isAvailable();
      return res;
    } catch (err) {
      console.warn('EmergencyLockPlugin.isAvailable error:', err?.message || err);
      return {
        available: false,
        platform: 'android',
        error: err?.message || 'Plugin not registered or unavailable',
      };
    }
  },

  /**
   * Update the native stored emergency QR payload and configure notification
   * @param {Object} params
   * @param {string} params.qrPayload - Opaque QR payload JSON string
   * @param {string} params.qrToken - Random cryptographically generated token
   * @param {boolean} params.enableNotification - Whether to pin lock-screen tap notification
   * @param {string} [params.qrImageBase64] - Optional base64 encoded PNG for instant native caching
   */
  setEmergencyQR: async ({ qrPayload, qrToken, enableNotification = false, qrImageBase64 = '' }) => {
    if (!Capacitor.isNativePlatform()) {
      return {
        success: false,
        platform: 'web',
        message: 'Lock-screen emergency QR is simulated in browser mode. Active on Android.',
      };
    }

    try {
      const res = await EmergencyLock.setEmergencyQR({
        qrPayload: qrPayload || '',
        qrToken: qrToken || '',
        enableNotification: Boolean(enableNotification),
        qrImageBase64: qrImageBase64 || '',
      });
      return res;
    } catch (err) {
      console.error('EmergencyLockPlugin.setEmergencyQR error:', err?.message || err);
      throw err;
    }
  },

  /**
   * Clear the native emergency QR payload (e.g. on revocation or logout)
   */
  clearEmergencyQR: async () => {
    if (!Capacitor.isNativePlatform()) {
      return { success: true, platform: 'web' };
    }

    try {
      const res = await EmergencyLock.clearEmergencyQR();
      return res;
    } catch (err) {
      console.error('EmergencyLockPlugin.clearEmergencyQR error:', err?.message || err);
      throw err;
    }
  },

  /**
   * Manually launch the native EmergencyQRActivity for preview or testing
   */
  launchEmergencyScreen: async () => {
    if (!Capacitor.isNativePlatform()) {
      return {
        success: false,
        platform: 'web',
        message: 'Emergency QR Activity can only be previewed on native Android.',
      };
    }

    try {
      const res = await EmergencyLock.launchEmergencyScreen();
      return res;
    } catch (err) {
      console.error('EmergencyLockPlugin.launchEmergencyScreen error:', err?.message || err);
      throw err;
    }
  },

  /**
   * Check if notification permission is granted (Android 13+ requirement)
   */
  checkNotificationPermission: async () => {
    if (!Capacitor.isNativePlatform()) {
      return { granted: false };
    }

    try {
      const res = await EmergencyLock.checkNotificationPermission();
      return res;
    } catch (err) {
      console.warn('EmergencyLockPlugin.checkNotificationPermission error:', err?.message || err);
      return { granted: false };
    }
  },

  /**
   * Request notification permission from the user
   */
  requestNotificationPermission: async () => {
    if (!Capacitor.isNativePlatform()) {
      return { granted: false };
    }

    try {
      const res = await EmergencyLock.requestNotificationPermission();
      return res;
    } catch (err) {
      console.error('EmergencyLockPlugin.requestNotificationPermission error:', err?.message || err);
      throw err;
    }
  },
};

export default emergencyLockService;
