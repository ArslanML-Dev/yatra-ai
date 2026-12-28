package app.yatraai.twa;

import android.app.Activity;
import android.content.Intent;
import android.graphics.drawable.GradientDrawable;
import android.net.Uri;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;
import com.google.androidbrowserhelper.trusted.LauncherActivity;

/** The few plain parts both SOS screens are built from. */
final class SosUi {
    static final int RED = 0xFFB3141D;
    static final int WHITE = 0xFFFFFFFF;
    static final int INK = 0xFF14171A;
    static final int DARK_RED = 0xFF7E0B12;

    private SosUi() {}

    static LinearLayout screen(Activity activity) {
        LinearLayout column = new LinearLayout(activity);
        column.setOrientation(LinearLayout.VERTICAL);
        int pad = dp(activity, 24);
        column.setPadding(pad, pad, pad, pad);
        ScrollView scroll = new ScrollView(activity);
        scroll.setFillViewport(true);
        scroll.setBackgroundColor(RED);
        scroll.setFitsSystemWindows(true);
        scroll.addView(column, new ViewGroup.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT));
        activity.setContentView(scroll);
        return column;
    }

    static TextView text(LinearLayout into, String words, int sp) {
        TextView view = new TextView(into.getContext());
        view.setText(words);
        view.setTextColor(WHITE);
        view.setTextSize(sp);
        into.addView(view, spaced(into));
        return view;
    }

    static Button button(LinearLayout into, String words, boolean main, View.OnClickListener onClick) {
        Button view = new Button(into.getContext());
        view.setText(words);
        view.setAllCaps(false);
        view.setTextSize(main ? 20 : 17);
        view.setGravity(Gravity.CENTER);
        view.setMinHeight(dp(into, main ? 72 : 56));
        view.setTextColor(main ? INK : WHITE);
        GradientDrawable box = new GradientDrawable();
        box.setColor(main ? WHITE : DARK_RED);
        box.setCornerRadius(dp(into, 14));
        view.setBackground(box);
        view.setOnClickListener(onClick);
        into.addView(view, spaced(into));
        return view;
    }

    private static LinearLayout.LayoutParams spaced(View near) {
        LinearLayout.LayoutParams at = new LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        at.bottomMargin = dp(near, 14);
        return at;
    }

    /** Opens a page of the site inside the app. */
    static void openSite(Activity activity, String path) {
        activity.startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse("https://yatra-ai-xi.vercel.app" + path), activity, LauncherActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
    }

    /** Opens the dialler with the number typed in. The person presses call. */
    static void dial(Activity activity, String number) {
        activity.startActivity(new Intent(Intent.ACTION_DIAL, Uri.parse("tel:" + number)));
    }

    private static int dp(View view, int n) {
        return Math.round(n * view.getResources().getDisplayMetrics().density);
    }

    private static int dp(Activity activity, int n) {
        return Math.round(n * activity.getResources().getDisplayMetrics().density);
    }
}
