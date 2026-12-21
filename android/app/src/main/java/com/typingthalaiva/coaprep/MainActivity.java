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

public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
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
            // Dark icons over white bottom navigation bar
            controller.setAppearanceLightNavigationBars(true);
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
