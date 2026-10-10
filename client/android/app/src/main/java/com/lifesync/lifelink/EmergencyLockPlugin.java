package com.lifesync.lifelink;

import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.os.Build;
import android.util.Base64;

import androidx.core.app.NotificationCompat;
import androidx.core.app.NotificationManagerCompat;

import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;

import java.io.File;
import java.io.FileOutputStream;

/**
 * EmergencyLockPlugin
 * Bridges React UI with native Android Lock Screen Activity & Public Keyguard Notification.
 */
@CapacitorPlugin(
    name = "EmergencyLock",
    permissions = {
        @Permission(
            alias = "notifications",
            strings = { "android.permission.POST_NOTIFICATIONS" }
        )
    }
)
public class EmergencyLockPlugin extends Plugin {

    public static final String CHANNEL_ID = "lifelink_emergency_channel";
    public static final int NOTIFICATION_ID = 1099;

    @PluginMethod
    public void isAvailable(PluginCall call) {
        Context context = getContext();
        SharedPreferences prefs = context.getSharedPreferences(EmergencyQRActivity.PREFS_NAME, Context.MODE_PRIVATE);

        boolean isEnabled = prefs.getBoolean(EmergencyQRActivity.KEY_IS_ENABLED, false);
        String payload = prefs.getString(EmergencyQRActivity.KEY_QR_PAYLOAD, null);
        boolean hasPermission = areNotificationsEnabled();

        JSObject res = new JSObject();
        res.put("available", true);
        res.put("isSupported", true);
        res.put("isEnabled", isEnabled && payload != null);
        res.put("hasPermission", hasPermission);
        res.put("sdkInt", Build.VERSION.SDK_INT);
        call.resolve(res);
    }

    @PluginMethod
    public void setEmergencyQR(PluginCall call) {
        String payload = call.getString("payload");
        String token = call.getString("token");
        Boolean enableNotification = call.getBoolean("enableNotification", false);
        String qrImageBase64 = call.getString("qrImageBase64");

        if (payload == null || payload.trim().isEmpty()) {
            call.reject("QR payload is required");
            return;
        }

        // Basic sanity validation without logging sensitive data
        if (!payload.contains("token") || payload.length() > 2048) {
            call.reject("Invalid QR payload structure");
            return;
        }

        Context context = getContext();
        SharedPreferences prefs = context.getSharedPreferences(EmergencyQRActivity.PREFS_NAME, Context.MODE_PRIVATE);
        prefs.edit()
            .putString(EmergencyQRActivity.KEY_QR_PAYLOAD, payload)
            .putString(EmergencyQRActivity.KEY_QR_TOKEN, token != null ? token : "")
            .putBoolean(EmergencyQRActivity.KEY_IS_ENABLED, true)
            .apply();

        // Optional: Save rendered Base64 PNG image to internal private storage
        if (qrImageBase64 != null && !qrImageBase64.trim().isEmpty()) {
            saveCachedQrImage(context, qrImageBase64);
        }

        boolean notificationPosted = false;
        if (Boolean.TRUE.equals(enableNotification)) {
            notificationPosted = postEmergencyNotification(context);
        } else {
            cancelEmergencyNotification(context);
        }

        JSObject res = new JSObject();
        res.put("success", true);
        res.put("isEnabled", true);
        res.put("notificationActive", notificationPosted);
        call.resolve(res);
    }

    @PluginMethod
    public void clearEmergencyQR(PluginCall call) {
        Context context = getContext();
        SharedPreferences prefs = context.getSharedPreferences(EmergencyQRActivity.PREFS_NAME, Context.MODE_PRIVATE);
        prefs.edit().clear().apply();

        // Remove cached image
        File qrFile = new File(context.getFilesDir(), EmergencyQRActivity.CACHED_QR_FILENAME);
        if (qrFile.exists()) {
            qrFile.delete();
        }

        cancelEmergencyNotification(context);

        JSObject res = new JSObject();
        res.put("success", true);
        res.put("isEnabled", false);
        res.put("notificationActive", false);
        call.resolve(res);
    }

    @PluginMethod
    public void launchEmergencyScreen(PluginCall call) {
        Context context = getContext();
        Intent intent = new Intent(context, EmergencyQRActivity.class);
        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        context.startActivity(intent);

        JSObject res = new JSObject();
        res.put("success", true);
        call.resolve(res);
    }

    @PluginMethod
    public void checkNotificationPermission(PluginCall call) {
        JSObject res = new JSObject();
        res.put("granted", areNotificationsEnabled());
        call.resolve(res);
    }

    @PluginMethod
    public void requestNotificationPermission(PluginCall call) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            if (getPermissionState("notifications") != PermissionState.GRANTED) {
                requestPermissionForAlias("notifications", call, "notificationPermCallback");
                return;
            }
        }

        JSObject res = new JSObject();
        res.put("granted", areNotificationsEnabled());
        call.resolve(res);
    }

    @PermissionCallback
    private void notificationPermCallback(PluginCall call) {
        JSObject res = new JSObject();
        res.put("granted", areNotificationsEnabled());
        call.resolve(res);
    }

    private boolean areNotificationsEnabled() {
        return NotificationManagerCompat.from(getContext()).areNotificationsEnabled();
    }

    private void saveCachedQrImage(Context context, String base64Data) {
        try {
            String cleanBase64 = base64Data;
            if (cleanBase64.contains(",")) {
                cleanBase64 = cleanBase64.substring(cleanBase64.indexOf(",") + 1);
            }
            byte[] decoded = Base64.decode(cleanBase64, Base64.DEFAULT);
            File qrFile = new File(context.getFilesDir(), EmergencyQRActivity.CACHED_QR_FILENAME);
            try (FileOutputStream fos = new FileOutputStream(qrFile)) {
                fos.write(decoded);
                fos.flush();
            }
        } catch (Exception ignored) {
        }
    }

    private boolean postEmergencyNotification(Context context) {
        if (!areNotificationsEnabled()) {
            return false;
        }

        createNotificationChannel(context);

        // PendingIntent to launch the Over-Keyguard Activity
        Intent intent = new Intent(context, EmergencyQRActivity.class);
        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);

        int flags = PendingIntent.FLAG_UPDATE_CURRENT;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            flags |= PendingIntent.FLAG_IMMUTABLE;
        }

        PendingIntent pendingIntent = PendingIntent.getActivity(context, 0, intent, flags);

        // Privacy-conscious copy: Zero medical details or names exposed
        NotificationCompat.Builder builder = new NotificationCompat.Builder(context, CHANNEL_ID)
            .setSmallIcon(android.R.drawable.ic_dialog_alert)
            .setContentTitle("LifeLink Emergency QR")
            .setContentText("Tap to display emergency scan code")
            .setSubText("Emergency Access")
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC) // Visible on Lock Screen
            .setOngoing(true) // Pinned for emergency access
            .setContentIntent(pendingIntent)
            .addAction(android.R.drawable.ic_menu_view, "Show Emergency QR", pendingIntent);

        NotificationManagerCompat.from(context).notify(NOTIFICATION_ID, builder.build());
        return true;
    }

    private void cancelEmergencyNotification(Context context) {
        NotificationManagerCompat.from(context).cancel(NOTIFICATION_ID);
    }

    private void createNotificationChannel(Context context) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            CharSequence name = "LifeLink Emergency QR";
            String description = "Pinned lock-screen access for first responders";
            int importance = NotificationManager.IMPORTANCE_HIGH;

            NotificationChannel channel = new NotificationChannel(CHANNEL_ID, name, importance);
            channel.setDescription(description);
            channel.setLockscreenVisibility(android.app.Notification.VISIBILITY_PUBLIC);

            NotificationManager manager = context.getSystemService(NotificationManager.class);
            if (manager != null) {
                manager.createNotificationChannel(channel);
            }
        }
    }
}
