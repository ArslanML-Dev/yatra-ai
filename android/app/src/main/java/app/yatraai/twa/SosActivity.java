package app.yatraai.twa;

import android.Manifest;
import android.annotation.SuppressLint;
import android.app.Activity;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.pm.PackageManager;
import android.location.Location;
import android.location.LocationListener;
import android.location.LocationManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.os.SystemClock;
import android.telephony.SmsManager;
import android.view.WindowManager;
import android.widget.LinearLayout;
import android.widget.TextView;
import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Date;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

/**
 * One press: counts down 3 seconds, then texts everyone in SosStore by itself.
 * The first text never waits for GPS. If the place was unknown or old, a second text
 * follows as soon as the phone finds it. It never calls or texts 112 by itself.
 */
public class SosActivity extends Activity {
    private static final int COUNTDOWN = 3;
    private static final long FRESH_MS = 2 * 60_000;
    private static final float GOOD_METRES = 150;
    private static final long GIVE_UP_MS = 60_000;
    private static final String SENT = "app.yatraai.twa.SOS_SENT";

    private final Handler clock = new Handler(Looper.getMainLooper());
    private final Map<String, TextView> rows = new HashMap<>();
    private SosStore.Setup setup;
    private LocationManager places;
    private Location best;
    private String what = "";
    private boolean counting;
    private boolean sent;
    private boolean sentWithGoodPlace;
    private int round;

    private final LocationListener onPlace = new LocationListener() {
        @Override
        public void onLocationChanged(Location found) {
            if (best == null || !isFresh(best) || found.getAccuracy() <= best.getAccuracy()) best = found;
            if (sent && !sentWithGoodPlace && isGood(best)) textPlace();
        }

        @Override public void onProviderEnabled(String provider) {}
        @Override public void onProviderDisabled(String provider) {}
        @Override public void onStatusChanged(String provider, int status, Bundle extras) {}
    };

    /** The phone network's answer for each person's text. */
    private final BroadcastReceiver onSent = new BroadcastReceiver() {
        @Override
        public void onReceive(Context context, Intent intent) {
            Uri id = intent.getData();
            if (id == null || !String.valueOf(round).equals(id.getQueryParameter("round"))) return;
            String phone = id.getHost();
            TextView row = rows.get(phone);
            if (row == null) return;
            boolean ok = getResultCode() == RESULT_OK;
            row.setText(nameOf(phone) + (ok ? ": text sent" : ": NOT sent. No signal or no SMS balance. Press Text again, or call."));
        }
    };

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        places = (LocationManager) getSystemService(LOCATION_SERVICE);
        IntentFilter filter = new IntentFilter(SENT);
        filter.addDataScheme("sos");
        if (Build.VERSION.SDK_INT >= 33) registerReceiver(onSent, filter, Context.RECEIVER_NOT_EXPORTED);
        else registerReceiver(onSent, filter);
        setup = SosStore.read(this);
        readWhat(getIntent());

        if (setup.people.isEmpty() || !allowed(Manifest.permission.SEND_SMS)) {
            showNotReady();
            return;
        }
        findPlace();
        // Reopened from the recent apps list, or rebuilt by the phone: wait for a new press.
        boolean replay = state != null || (getIntent().getFlags() & Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY) != 0;
        if (replay) showStopped();
        else count(COUNTDOWN);
    }

    /** Pressed again while this screen was still open behind something: a new press, a new count. */
    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        if (counting) return;
        setIntent(intent);
        readWhat(intent);
        setup = SosStore.read(this);
        if (setup.people.isEmpty() || !allowed(Manifest.permission.SEND_SMS)) {
            showNotReady();
            return;
        }
        findPlace();
        count(COUNTDOWN);
    }

    /** What the owner tapped on the site, like "Medical emergency". Letters only, because it comes from a link. */
    private void readWhat(Intent intent) {
        Uri link = intent.getData();
        String said = link != null && link.isHierarchical() ? link.getQueryParameter("w") : null;
        what = said == null ? "" : said.replaceAll("[^A-Za-z ,'/]", "").trim();
        if (what.length() > 60) what = what.substring(0, 60);
    }

    @Override
    protected void onDestroy() {
        clock.removeCallbacksAndMessages(null);
        places.removeUpdates(onPlace);
        unregisterReceiver(onSent);
        super.onDestroy();
    }

    // --- Screens ---

    private void showNotReady() {
        LinearLayout page = SosUi.screen(this);
        SosUi.text(page, "One-tap SOS isn't set up yet", 28);
        SosUi.button(page, "Call 112", true, v -> SosUi.dial(this, "112"));
        SosUi.text(page, "To text your people with one press, add them on the SOS page and turn on one-tap SOS.", 18);
        SosUi.button(page, "Open the SOS page", false, v -> { SosUi.openSite(this, "/sos"); finish(); });
    }

    private void count(int from) {
        counting = true;
        LinearLayout page = SosUi.screen(this);
        TextView title = SosUi.text(page, "", 32);
        SosUi.text(page, names(), 20);
        SosUi.button(page, "Send now", true, v -> { stopCounting(); send(); });
        SosUi.button(page, "Cancel", false, v -> { stopCounting(); showStopped(); });
        tick(title, from);
    }

    /** Changes only the number: rebuilding the buttons each second could swallow a press on Cancel. */
    private void tick(TextView title, int left) {
        if (left == 0) {
            send();
            return;
        }
        title.setText("Texting your people in " + left);
        clock.postAtTime(() -> tick(title, left - 1), "count", SystemClock.uptimeMillis() + 1000);
    }

    private void stopCounting() {
        counting = false;
        clock.removeCallbacksAndMessages("count");
    }

    private void showStopped() {
        LinearLayout page = SosUi.screen(this);
        SosUi.text(page, "No text was sent", 28);
        SosUi.button(page, "Text my people now", true, v -> send());
        SosUi.button(page, "Call 112", false, v -> SosUi.dial(this, "112"));
        SosUi.button(page, "Close", false, v -> finish());
    }

    private void send() {
        counting = false;
        sent = true;
        sentWithGoodPlace = best != null && isGood(best);
        round++;
        LinearLayout page = SosUi.screen(this);
        SosUi.text(page, "Texting your people", 28);
        rows.clear();
        for (SosStore.Person p : setup.people) rows.put(p.phone, SosUi.text(page, p.name + ": sending…", 19));
        SosUi.button(page, "Call 112", true, v -> SosUi.dial(this, "112"));
        for (SosStore.Person p : setup.people) SosUi.button(page, "Call " + p.name, false, v -> SosUi.dial(this, "+91" + p.phone));
        SosUi.button(page, "Text again", false, v -> send());
        SosUi.button(page, "I'm safe now", false, v -> saySafe());
        SosUi.button(page, "Share live location too (needs internet)", false, v -> SosUi.openSite(this, "/sos?sent=1"));

        String where = best == null ? "My phone is still finding my location." : "My location" + (isFresh(best) ? "" : " at " + timeOf(best)) + ": " + pin(best);
        textEveryone(prefix() + "I need help" + (what.isEmpty() ? ". " : ": " + what + ". ") + where + " Call me. If I don't answer, call 112.");
    }

    private void saySafe() {
        sentWithGoodPlace = true;
        round++;
        for (SosStore.Person p : setup.people) rows.get(p.phone).setText(p.name + ": telling them you're safe…");
        textEveryone((setup.sender.isEmpty() ? "" : setup.sender + ": ") + "I'm safe now. Sorry for the scare.");
    }

    // --- Text ---

    private void textEveryone(String words) {
        for (SosStore.Person p : setup.people) {
            try {
                SmsManager sms = manager();
                ArrayList<String> parts = sms.divideMessage(words);
                ArrayList<PendingIntent> answers = new ArrayList<>();
                // The last part's answer stands for the whole text.
                for (int i = 0; i < parts.size() - 1; i++) answers.add(null);
                Intent answer = new Intent(SENT, Uri.parse("sos://" + p.phone + "?round=" + round)).setPackage(getPackageName());
                answers.add(PendingIntent.getBroadcast(this, round, answer, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT));
                sms.sendMultipartTextMessage("+91" + p.phone, null, parts, answers, null);
            } catch (RuntimeException e) {
                TextView row = rows.get(p.phone);
                if (row != null) row.setText(p.name + ": NOT sent. This phone can't send texts right now. Call instead.");
            }
        }
    }

    private SmsManager manager() {
        SmsManager system = Build.VERSION.SDK_INT >= 31 ? getSystemService(SmsManager.class) : null;
        return system != null ? system : SmsManager.getDefault();
    }

    private String prefix() {
        return "SOS" + (setup.sender.isEmpty() ? "" : " from " + setup.sender) + ". ";
    }

    private String names() {
        List<String> all = new ArrayList<>();
        for (SosStore.Person p : setup.people) all.add(p.name);
        return String.join(", ", all);
    }

    private String nameOf(String phone) {
        for (SosStore.Person p : setup.people) if (p.phone.equals(phone)) return p.name;
        return phone;
    }

    // --- Place ---

    @SuppressLint("MissingPermission")
    private void findPlace() {
        if (!allowed(Manifest.permission.ACCESS_COARSE_LOCATION)) return;
        for (String provider : places.getProviders(true)) {
            if (provider.equals(LocationManager.GPS_PROVIDER) && !allowed(Manifest.permission.ACCESS_FINE_LOCATION)) continue;
            try {
                Location last = places.getLastKnownLocation(provider);
                if (last != null && (best == null || last.getElapsedRealtimeNanos() > best.getElapsedRealtimeNanos())) best = last;
                if (!provider.equals(LocationManager.PASSIVE_PROVIDER)) places.requestLocationUpdates(provider, 1000, 0, onPlace, Looper.getMainLooper());
            } catch (RuntimeException ignored) {
                // One broken provider must not stop the text.
            }
        }
        clock.postAtTime(this::giveUp, "place", SystemClock.uptimeMillis() + GIVE_UP_MS);
    }

    private void textPlace() {
        sentWithGoodPlace = true;
        textEveryone(prefix() + "My location now: " + pin(best));
    }

    /** Out of time: stop the GPS, and send a rough place if that is all there is. */
    private void giveUp() {
        places.removeUpdates(onPlace);
        if (sent && !sentWithGoodPlace && best != null && isFresh(best)) textPlace();
    }

    private boolean allowed(String permission) {
        return checkSelfPermission(permission) == PackageManager.PERMISSION_GRANTED;
    }

    private static boolean isFresh(Location at) {
        return SystemClock.elapsedRealtimeNanos() - at.getElapsedRealtimeNanos() < FRESH_MS * 1_000_000L;
    }

    private static boolean isGood(Location at) {
        return isFresh(at) && at.getAccuracy() <= GOOD_METRES;
    }

    private static String timeOf(Location at) {
        return new SimpleDateFormat("d MMM HH:mm", Locale.ENGLISH).format(new Date(at.getTime()));
    }

    private static String pin(Location at) {
        return String.format(Locale.US, "https://maps.google.com/?q=%.5f,%.5f (within %d m).", at.getLatitude(), at.getLongitude(), Math.max(5, Math.round(at.getAccuracy())));
    }
}
