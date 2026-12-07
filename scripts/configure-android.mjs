import fs from 'fs';
import path from 'path';

const androidRoot = path.resolve(process.cwd(), 'android');
const manifestPath = path.join(androidRoot, 'app', 'src', 'main', 'AndroidManifest.xml');
const mainActivityPath = path.join(
  androidRoot,
  'app',
  'src',
  'main',
  'java',
  'com',
  'win11sim',
  'mobile',
  'MainActivity.java'
);

if (!fs.existsSync(manifestPath)) {
  console.error('AndroidManifest.xml not found. Run "npx cap add android" first.');
  process.exit(1);
}

// 1. Patch AndroidManifest.xml for native Auto-Landscape + Cleartext Traffic + Internet
let manifest = fs.readFileSync(manifestPath, 'utf8');

if (!manifest.includes('android:screenOrientation=')) {
  manifest = manifest.replace(
    /(<activity\b[^>]*android:name="[^"]*MainActivity"[^>]*)(>)/,
    '$1\n            android:screenOrientation="sensorLandscape"$2'
  );
} else {
  manifest = manifest.replace(
    /android:screenOrientation="[^"]*"/,
    'android:screenOrientation="sensorLandscape"'
  );
}

if (!manifest.includes('android:usesCleartextTraffic=')) {
  manifest = manifest.replace(
    /(<application\b[^>]*)(>)/,
    '$1\n        android:usesCleartextTraffic="true"$2'
  );
}

if (!manifest.includes('android.permission.INTERNET')) {
  manifest = manifest.replace(
    '</manifest>',
    '    <uses-permission android:name="android.permission.INTERNET" />\n</manifest>'
  );
}

fs.writeFileSync(manifestPath, manifest, 'utf8');
console.log('Configured AndroidManifest.xml (sensorLandscape + Internet + CleartextTraffic).');

// 2. Patch MainActivity.java for true edge-to-edge Immersive Fullscreen Desktop Mode
const mainActivityCode = `package com.win11sim.mobile;

import android.os.Bundle;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        enableImmersiveFullscreen();
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) {
            enableImmersiveFullscreen();
        }
    }

    private void enableImmersiveFullscreen() {
        WindowCompat.setDecorFitsSystemWindows(getWindow(), false);
        WindowInsetsControllerCompat controller =
                WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView());
        if (controller != null) {
            controller.hide(WindowInsetsCompat.Type.systemBars());
            controller.setSystemBarsBehavior(
                    WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
            );
        }
    }
}
`;

fs.mkdirSync(path.dirname(mainActivityPath), { recursive: true });
fs.writeFileSync(mainActivityPath, mainActivityCode, 'utf8');
console.log('Configured MainActivity.java for immersive fullscreen landscape mode.');
