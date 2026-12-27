package com.typingthalaiva.coaprep;

import android.graphics.Color;
import android.os.Bundle;
import android.view.View;
import android.view.Window;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;
import com.google.firebase.FirebaseApp;
import com.google.firebase.FirebaseOptions;

public class MainActivity extends BridgeActivity {

    private void ensureFirebaseInitialized() {
        try {
            if (FirebaseApp.getApps(this).isEmpty()) {
                FirebaseOptions options = new FirebaseOptions.Builder()
                    .setProjectId("typingthalaiva")
                    .setApplicationId("1:1063058977311:web:726136ce2335c16acc5b2a")
                    .setApiKey("AIzaSyD3YiNnU5KESSmxD6L7dwh2lN6dwG7lgis")
                    .setStorageBucket("typingthalaiva.firebasestorage.app")
                    .setGcmSenderId("1063058977311")
                    .build();
                FirebaseApp.initializeApp(this, options);
            }
        } catch (Throwable ignored) {
            // If google-services.json provides default options, Firebase already initializes itself
        }
    }

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        // Switch away from AppTheme.NoActionBarLaunch before super.onCreate() so Android
        // text-selection popups/handles never inherit @drawable/splash.
        setTheme(R.style.AppTheme_NoActionBar);
        // Initialize FirebaseApp BEFORE super.onCreate() so FirebaseAuthenticationPlugin.load()
        // never throws IllegalStateException (which otherwise causes UNIMPLEMENTED on Android).
        ensureFirebaseInitialized();
        super.onCreate(savedInstanceState);

        final int navyColor = Color.parseColor("#05166E");
        final int whiteColor = Color.WHITE;

        Window window = getWindow();
        window.setStatusBarColor(navyColor);
        window.setNavigationBarColor(whiteColor);
        window.getDecorView().setBackgroundColor(navyColor);

        // Keep WebView content cleanly BELOW the status bar and ABOVE the nav bar
        // Works reliably on BOTH Android <=14 and Android 15 (API 35) edge-to-edge!
        WindowCompat.setDecorFitsSystemWindows(window, false);

        WindowInsetsControllerCompat controller =
            WindowCompat.getInsetsController(window, window.getDecorView());
        if (controller != null) {
            // White clock/battery/signal icons over deep navy #05166E status bar
            controller.setAppearanceLightStatusBars(false);
            // White gesture pill / nav icons over deep navy #05166E bottom inset (API 35+ edge-to-edge ignores setNavigationBarColor)
            controller.setAppearanceLightNavigationBars(false);
        }

        View root = findViewById(android.R.id.content);
        if (root != null) {
            // Paint top inset area solid #05166E so status bar is NEVER white-on-white
            root.setBackgroundColor(navyColor);
            ViewCompat.setOnApplyWindowInsetsListener(root, (v, windowInsets) -> {
                Insets bars = windowInsets.getInsets(WindowInsetsCompat.Type.systemBars());
                v.setPadding(bars.left, bars.top, bars.right, bars.bottom);
                return WindowInsetsCompat.CONSUMED;
            });
            ViewCompat.requestApplyInsets(root);
        }
    }
}
