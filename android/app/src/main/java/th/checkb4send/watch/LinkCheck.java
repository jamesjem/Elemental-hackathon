package th.checkb4send.watch;

import android.content.Context;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * The local part of web/src/lib/links.js, using the same lists (assets/links.json, made by sync-links.mjs).
 * Warns only on clear signs (fake brand, short link, raw IP, odd TLD); an unknown site alone is too common to alert on.
 */
final class LinkCheck {

    /** A site worth a warning. danger = red (pretends to be a bank or agency); otherwise orange. */
    static final class Hit {
        final String host;
        final String reason;
        final boolean danger;

        Hit(String host, String reason, boolean danger) {
            this.host = host;
            this.reason = reason;
            this.danger = danger;
        }
    }

    private static final Pattern IP = Pattern.compile("^\\d+(\\.\\d+){3}$");
    private static final Pattern HAS_LETTER = Pattern.compile("[a-z]");

    private final JSONObject brands;
    private final Set<String> shorteners = new HashSet<>();
    private final Pattern oddTld;
    private final Pattern link;
    private final JSONObject caution;

    private LinkCheck(JSONObject data) throws JSONException {
        brands = data.getJSONObject("brands");
        JSONArray s = data.getJSONArray("shorteners");
        for (int i = 0; i < s.length(); i++) shorteners.add(s.getString(i));
        oddTld = Pattern.compile(data.getString("oddTld"));
        link = Pattern.compile(data.getString("link"), Pattern.CASE_INSENSITIVE);
        caution = data.getJSONObject("caution");
    }

    static LinkCheck load(Context context) throws IOException, JSONException {
        try (InputStream in = context.getAssets().open("links.json")) {
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            byte[] buf = new byte[8192];
            for (int n; (n = in.read(buf)) > 0; ) out.write(buf, 0, n);
            return new LinkCheck(new JSONObject(out.toString(StandardCharsets.UTF_8.name())));
        }
    }

    /** Site names found in text, like findLinks() in links.js. */
    List<String> hosts(String text) {
        List<String> out = new ArrayList<>();
        Matcher m = link.matcher(text.toLowerCase(Locale.ROOT));
        while (m.find()) {
            String host = m.group(1).replaceFirst("^www\\.", "");
            String tld = host.substring(host.lastIndexOf('.') + 1);
            // "1,250.00" is not a link; a bare word needs a real-looking TLD
            if (!HAS_LETTER.matcher(tld).find() && !IP.matcher(host).matches()) continue;
            out.add(host);
        }
        return out;
    }

    /** null when there is no clear sign of a scam site. */
    Hit check(String host) throws JSONException {
        Hit fake = fakeBrand(host);
        if (fake != null) return fake;
        if (shorteners.contains(host)) return new Hit(host, caution.getString("shortLink"), false);
        if (IP.matcher(host).matches()) return new Hit(host, caution.getString("ipLink"), false);
        if (oddTld.matcher(host).find()) return new Hit(host, caution.getString("oddDomain"), false);
        return null;
    }

    private Hit fakeBrand(String host) throws JSONException {
        for (String token : host.split("[.\\-_0-9]+")) {
            JSONArray brand = token.isEmpty() ? null : brands.optJSONArray(token);
            if (brand == null) continue;
            String name = brand.getString(0);
            JSONArray real = brand.getJSONArray(1);
            for (int i = 0; i < real.length(); i++) {
                String d = real.getString(i);
                if (host.equals(d) || host.endsWith("." + d)) return null;
            }
            String reason = real.length() > 0
                    ? "ลิงก์ปลอมเป็น" + name + " เว็บจริงคือ " + real.getString(0)
                    : "ลิงก์อ้างเป็น" + name + " ซึ่งไม่มีเว็บหรือ LINE ให้กด";
            return new Hit(host, reason, true);
        }
        return null;
    }
}
