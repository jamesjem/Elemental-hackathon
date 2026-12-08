package th.checkb4send.watch;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;

/** The pop-up warning. Tapping it opens the web app, which checks the site fully (site age, AI). */
final class Alert {

    private static final String CHANNEL = "warn";
    // ?text= is the share-target path: the web app checks it right away.
    private static final String WEB = "https://jamesjem.github.io/Elemental-hackathon/";

    private Alert() {}

    static void createChannel(Context c) {
        NotificationChannel ch = new NotificationChannel(
                CHANNEL, c.getString(R.string.channel_name), NotificationManager.IMPORTANCE_HIGH);
        ch.enableVibration(true);
        c.getSystemService(NotificationManager.class).createNotificationChannel(ch);
    }

    static void show(Context c, LinkCheck.Hit hit) {
        Uri page = Uri.parse(WEB).buildUpon().appendQueryParameter("text", hit.host).build();
        PendingIntent open = PendingIntent.getActivity(c, hit.host.hashCode(),
                new Intent(Intent.ACTION_VIEW, page),
                PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        String title = c.getString(hit.danger ? R.string.warn_danger : R.string.warn_caution);
        Notification n = new Notification.Builder(c, CHANNEL)
                .setSmallIcon(android.R.drawable.ic_dialog_alert)
                .setContentTitle(title)
                .setContentText(hit.host + " · " + hit.reason)
                .setStyle(new Notification.BigTextStyle().bigText(
                        hit.host + "\n" + hit.reason + "\n" + c.getString(R.string.tap_to_check)))
                .setContentIntent(open)
                .setAutoCancel(true)
                .build();
        c.getSystemService(NotificationManager.class).notify(hit.host.hashCode(), n);
    }
}
