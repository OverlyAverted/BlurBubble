package com.blurbubble.shield;

import android.os.Bundle;
import com.blurbubble.shield.plugins.BlurBubbleBleCapacitorPlugin;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(BlurBubbleBleCapacitorPlugin.class);
        super.onCreate(savedInstanceState);
    }
}
