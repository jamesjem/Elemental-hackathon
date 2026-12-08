package th.checkb4send.watch;

import android.accessibilityservice.AccessibilityService;
import android.util.Log;
import android.view.accessibility.AccessibilityEvent;
import android.view.accessibility.AccessibilityNodeInfo;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * Watches the address bar of the browsers listed in res/xml/watch_config.xml, and the links on screen in LINE
 * (chats and its in-app browser have no fixed address-bar id). Everything stays on the phone.
 */
public final class WatchService extends AccessibilityService {

    private static final String TAG = "WatchService";
    private static final String LINE = "jp.naver.line.android";
    private static final String[] ADDRESS_BARS = {
            "com.android.chrome:id/url_bar",
            "com.sec.android.app.sbrowser:id/location_bar_edit_text",
            "org.mozilla.firefox:id/mozac_browser_toolbar_url_view",
            "com.microsoft.emmx:id/url_bar",
    };
    private static final int MAX_NODES = 300; // keep each look at the screen cheap
    private static final long REPEAT_MS = 10 * 60_000; // warn about the same site at most every 10 minutes

    private final Map<String, Long> warned = new HashMap<>();
    private LinkCheck check;

    @Override
    protected void onServiceConnected() {
        Alert.createChannel(this);
        try {
            check = LinkCheck.load(this);
        } catch (Exception e) {
            Log.e(TAG, "link lists missing", e);
        }
    }

    @Override
    public void onAccessibilityEvent(AccessibilityEvent event) {
        if (check == null) return;
        AccessibilityNodeInfo root = getRootInActiveWindow();
        if (root == null) return;
        List<String> texts = new ArrayList<>();
        if (!addressBar(root, texts) && root.getPackageName() != null && LINE.contentEquals(root.getPackageName())) {
            screenText(root, texts, new int[]{MAX_NODES});
        }
        try {
            for (String text : texts) {
                for (String host : check.hosts(text)) {
                    LinkCheck.Hit hit = check.check(host);
                    if (hit != null && firstTimeInAWhile(host)) Alert.show(this, hit);
                }
            }
        } catch (Exception e) {
            Log.e(TAG, "check failed", e);
        }
    }

    /** true if this screen has a known address bar. Skips it while the person is still typing in it. */
    private static boolean addressBar(AccessibilityNodeInfo root, List<String> out) {
        boolean found = false;
        for (String id : ADDRESS_BARS) {
            for (AccessibilityNodeInfo bar : root.findAccessibilityNodeInfosByViewId(id)) {
                found = true;
                if (!bar.isFocused() && bar.getText() != null) out.add(bar.getText().toString());
            }
        }
        return found;
    }

    private static void screenText(AccessibilityNodeInfo node, List<String> out, int[] budget) {
        if (node == null || budget[0]-- <= 0) return;
        CharSequence t = node.getText();
        if (t != null && t.length() > 3) out.add(t.toString());
        for (int i = 0; i < node.getChildCount(); i++) screenText(node.getChild(i), out, budget);
    }

    private boolean firstTimeInAWhile(String host) {
        long now = System.currentTimeMillis();
        Long last = warned.get(host);
        if (last != null && now - last < REPEAT_MS) return false;
        if (warned.size() > 200) warned.clear();
        warned.put(host, now);
        return true;
    }

    @Override
    public void onInterrupt() {}
}
