package com.lifesync.lifelink;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(EmergencyLockPlugin.class);
        super.onCreate(savedInstanceState);
    }
}
