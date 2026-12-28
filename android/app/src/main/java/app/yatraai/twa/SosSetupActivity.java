package app.yatraai.twa;

import android.Manifest;
import android.app.Activity;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Bundle;
import android.provider.Settings;
import android.widget.LinearLayout;
import org.json.JSONException;

/**
 * Opened by the site with yatranama://sos-setup?d={"s":sender,"c":[{"n":name,"p":phone}]}.
 * Shows exactly who would be texted. Nothing is saved until the owner allows it here,
 * so no web page can add a number by itself.
 */
public class SosSetupActivity extends Activity {
    private static final int ASK = 1;
    private SosStore.Setup asked;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        read(getIntent());
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        read(intent);
    }

    private void read(Intent intent) {
        Uri link = intent.getData();
        asked = SosStore.parse(link != null && link.isHierarchical() ? link.getQueryParameter("d") : null);
        showQuestion(false);
    }

    private void showQuestion(boolean refused) {
        LinearLayout page = SosUi.screen(this);
        if (asked.people.isEmpty()) {
            SosUi.text(page, "Add your people first", 28);
            SosUi.text(page, "Save at least one emergency contact on the SOS page, then come back.", 18);
            SosUi.button(page, "Open the SOS page", true, v -> { SosUi.openSite(this, "/sos"); finish(); });
            return;
        }
        SosUi.text(page, "Text these people when you press SOS?", 28);
        for (SosStore.Person p : asked.people) SosUi.text(page, p.name + "\n+91 " + p.phone, 20);
        SosUi.text(page, "One press sends them a text with your location. You don't press Send. It needs mobile signal, not internet, and your SIM's normal SMS price applies.", 17);
        if (refused) {
            SosUi.text(page, "Your phone hasn't allowed SMS yet. Open the app settings. If SMS is greyed out, tap the three dots at the top, choose \"Allow restricted settings\", then allow SMS under Permissions.", 17);
            SosUi.button(page, "Open app settings", true, v -> startActivity(new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.fromParts("package", getPackageName(), null))));
        }
        SosUi.button(page, refused ? "Try again" : "Allow", !refused, v -> allow());
        SosUi.button(page, "Not now", false, v -> finish());
    }

    private void allow() {
        if (canText()) save();
        else requestPermissions(new String[] {Manifest.permission.SEND_SMS, Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION}, ASK);
    }

    private boolean canText() {
        return checkSelfPermission(Manifest.permission.SEND_SMS) == PackageManager.PERMISSION_GRANTED;
    }

    @Override
    public void onRequestPermissionsResult(int code, String[] permissions, int[] results) {
        super.onRequestPermissionsResult(code, permissions, results);
        if (code != ASK) return;
        if (canText()) save();
        else showQuestion(true);
    }

    private void save() {
        try {
            SosStore.save(this, asked);
        } catch (JSONException e) {
            showQuestion(false);
            return;
        }
        boolean located = checkSelfPermission(Manifest.permission.ACCESS_COARSE_LOCATION) == PackageManager.PERMISSION_GRANTED;
        LinearLayout page = SosUi.screen(this);
        SosUi.text(page, "One-tap SOS is on", 28);
        SosUi.text(page, "Press SOS and " + asked.people.size() + (asked.people.size() == 1 ? " person gets" : " people get") + " your text after 3 seconds. You can cancel in that time.", 18);
        SosUi.text(page, "Faster still: hold the Yatranama icon on your home screen and choose SOS, or add the SOS button from your phone's widgets.", 18);
        if (!located) SosUi.text(page, "Location is off for the app, so the text will say you need help but not where you are. Allow Location in the app settings.", 18);
        StringBuilder ends = new StringBuilder();
        for (SosStore.Person p : asked.people) ends.append(ends.length() == 0 ? "" : ".").append(p.phone.substring(6));
        SosUi.button(page, "Done", true, v -> { SosUi.openSite(this, "/sos?onetap=" + ends); finish(); });
    }
}
