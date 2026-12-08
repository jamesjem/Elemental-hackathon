package th.checkb4send.watch;

import android.Manifest;
import android.app.Activity;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.os.Build;
import android.os.Bundle;
import android.provider.Settings;
import android.util.Log;
import android.util.TypedValue;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;

/** One screen: what the app reads, whether watching is on, a button to turn it on, and a sample warning. */
public final class MainActivity extends Activity {

    private TextView status;

    @Override
    protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        LinearLayout box = new LinearLayout(this);
        box.setOrientation(LinearLayout.VERTICAL);
        int pad = dp(24);
        box.setPadding(pad, pad, pad, pad);

        box.addView(text(getString(R.string.main_title), 28));
        box.addView(text(getString(R.string.main_what), 20));
        status = text("", 22);
        box.addView(status);
        box.addView(button(R.string.main_enable, () ->
                startActivity(new Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS))));
        box.addView(button(R.string.main_test, this::sampleWarning));

        ScrollView scroll = new ScrollView(this);
        scroll.addView(box);
        setContentView(scroll);

        Alert.createChannel(this);
        if (Build.VERSION.SDK_INT >= 33
                && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
            requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, 1);
        }
    }

    @Override
    protected void onResume() {
        super.onResume();
        status.setText(watching() ? R.string.main_on : R.string.main_off);
    }

    private boolean watching() {
        String on = Settings.Secure.getString(getContentResolver(), Settings.Secure.ENABLED_ACCESSIBILITY_SERVICES);
        return on != null && on.contains(getPackageName() + "/");
    }

    /** Runs a known fake bank site through the real check, so the demo shows the same warning as live use. */
    private void sampleWarning() {
        try {
            LinkCheck.Hit hit = LinkCheck.load(this).check("kbank-th.top");
            if (hit != null) Alert.show(this, hit);
        } catch (Exception e) {
            Log.e("MainActivity", "sample failed", e);
        }
    }

    private TextView text(String s, int sp) {
        TextView v = new TextView(this);
        v.setText(s);
        v.setTextSize(TypedValue.COMPLEX_UNIT_SP, sp);
        v.setPadding(0, 0, 0, dp(16));
        return v;
    }

    private Button button(int label, Runnable onTap) {
        Button b = new Button(this);
        b.setText(label);
        b.setTextSize(TypedValue.COMPLEX_UNIT_SP, 20);
        b.setAllCaps(false);
        b.setOnClickListener(v -> onTap.run());
        return b;
    }

    private int dp(int v) {
        return Math.round(v * getResources().getDisplayMetrics().density);
    }
}
