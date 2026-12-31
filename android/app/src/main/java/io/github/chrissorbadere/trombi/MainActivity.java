package io.github.chrissorbadere.trombi;

import android.os.Bundle;
import android.view.WindowManager;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(VerrouPlugin.class);
        super.onCreate(savedInstanceState);
        // Élèves mineurs : ni capture d'écran, ni aperçu dans les applis récentes
        getWindow().setFlags(WindowManager.LayoutParams.FLAG_SECURE, WindowManager.LayoutParams.FLAG_SECURE);
    }
}
