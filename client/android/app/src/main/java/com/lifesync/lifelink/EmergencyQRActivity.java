package com.lifesync.lifelink;

import android.app.Activity;
import android.content.Context;
import android.content.SharedPreferences;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Color;
import android.os.Build;
import android.os.Bundle;
import android.view.WindowManager;
import android.widget.Button;
import android.widget.ImageView;
import android.widget.TextView;

import com.google.zxing.BarcodeFormat;
import com.google.zxing.EncodeHintType;
import com.google.zxing.common.BitMatrix;
import com.google.zxing.qrcode.QRCodeWriter;
import com.google.zxing.qrcode.decoder.ErrorCorrectionLevel;

import java.io.File;
import java.util.HashMap;
import java.util.Map;

/**
 * EmergencyQRActivity
 * Displays the authenticated patient's LifeLink Emergency QR code over the lock screen (keyguard).
 *
 * Security Guarantee:
 * - Uses standard Android setShowWhenLocked and setTurnScreenOn APIs.
 * - Does NOT bypass device lock credentials (PIN, pattern, password, or biometrics).
 * - Exits directly back to the locked state upon Back or Close.
 * - Displays zero patient names, medical records, or Aadhaar numbers.
 */
public class EmergencyQRActivity extends Activity {

    public static final String PREFS_NAME = "lifelink_emergency_prefs";
    public static final String KEY_QR_PAYLOAD = "qr_payload";
    public static final String KEY_QR_TOKEN = "qr_token";
    public static final String KEY_IS_ENABLED = "is_enabled";
    public static final String CACHED_QR_FILENAME = "emergency_qr.png";

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        // 1. Configure display over keyguard using official Android APIs
        configureLockScreenVisibility();

        // 2. Set maximum screen brightness for reliable barcode/QR optical reader scanning
        configureScreenBrightness();

        setContentView(R.layout.activity_emergency_qr);

        ImageView ivQr = findViewById(R.id.iv_qr_code);
        TextView tvStatus = findViewById(R.id.tv_qr_status);
        Button btnDismiss = findViewById(R.id.btn_dismiss_qr);

        // 3. Load or generate the cryptographic QR matrix
        Bitmap qrBitmap = loadOrGenerateQRBitmap();
        if (qrBitmap != null) {
            ivQr.setImageBitmap(qrBitmap);
            tvStatus.setText("ACTIVE EMERGENCY HEALTH QR");
        } else {
            tvStatus.setText("QR CODE NOT CONFIGURED");
        }

        // 4. Dismiss button safely closes activity and leaves device locked
        btnDismiss.setOnClickListener(v -> finish());
    }

    private void configureLockScreenVisibility() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O_MR1) {
            // Android 8.1+ (API 27+)
            setShowWhenLocked(true);
            setTurnScreenOn(true);
        } else {
            // Android 7.0 - 8.0 (API 24 - 26)
            getWindow().addFlags(
                WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED |
                WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON |
                WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON
            );
        }
    }

    private void configureScreenBrightness() {
        WindowManager.LayoutParams layoutParams = getWindow().getAttributes();
        layoutParams.screenBrightness = WindowManager.LayoutParams.BRIGHTNESS_OVERRIDE_FULL;
        getWindow().setAttributes(layoutParams);
    }

    private Bitmap loadOrGenerateQRBitmap() {
        // Priority A: Check if a pre-rendered high-res QR bitmap is cached locally
        File qrFile = new File(getFilesDir(), CACHED_QR_FILENAME);
        if (qrFile.exists()) {
            try {
                Bitmap cached = BitmapFactory.decodeFile(qrFile.getAbsolutePath());
                if (cached != null) return cached;
            } catch (Exception ignored) {
                // Fallback to on-the-fly generation below
            }
        }

        // Priority B: Generate directly from stored opaque payload using ZXing
        SharedPreferences prefs = getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        String payload = prefs.getString(KEY_QR_PAYLOAD, null);
        if (payload == null || payload.trim().isEmpty()) {
            String token = prefs.getString(KEY_QR_TOKEN, null);
            if (token != null && !token.trim().isEmpty()) {
                payload = "{\"app\":\"LifeLink\",\"token\":\"" + token + "\",\"v\":1}";
            }
        }

        if (payload != null && !payload.trim().isEmpty()) {
            return generateZxingQR(payload, 512, 512);
        }

        return null;
    }

    private Bitmap generateZxingQR(String content, int width, int height) {
        try {
            Map<EncodeHintType, Object> hints = new HashMap<>();
            hints.put(EncodeHintType.CHARACTER_SET, "UTF-8");
            hints.put(EncodeHintType.MARGIN, 1);
            hints.put(EncodeHintType.ERROR_CORRECTION, ErrorCorrectionLevel.H);

            QRCodeWriter writer = new QRCodeWriter();
            BitMatrix bitMatrix = writer.encode(content, BarcodeFormat.QR_CODE, width, height, hints);

            int matrixWidth = bitMatrix.getWidth();
            int matrixHeight = bitMatrix.getHeight();
            int[] pixels = new int[matrixWidth * matrixHeight];

            int darkColor = Color.parseColor("#0A2540"); // LifeLink Navy
            int lightColor = Color.WHITE;

            for (int y = 0; y < matrixHeight; y++) {
                int offset = y * matrixWidth;
                for (int x = 0; x < matrixWidth; x++) {
                    pixels[offset + x] = bitMatrix.get(x, y) ? darkColor : lightColor;
                }
            }

            Bitmap bitmap = Bitmap.createBitmap(matrixWidth, matrixHeight, Bitmap.Config.ARGB_8888);
            bitmap.setPixels(pixels, 0, matrixWidth, 0, 0, matrixWidth, matrixHeight);
            return bitmap;
        } catch (Exception e) {
            return null;
        }
    }
}
