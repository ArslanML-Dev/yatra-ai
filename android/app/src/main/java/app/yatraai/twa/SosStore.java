package app.yatraai.twa;

import android.content.Context;
import android.content.SharedPreferences;
import java.util.ArrayList;
import java.util.List;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/** The people who get the SOS text. Kept only on this phone, and only after the owner allows them on SosSetupActivity. */
final class SosStore {
    static final int MAX_PEOPLE = 5;

    static final class Person {
        final String name;
        /** Ten digits, Indian mobile. */
        final String phone;

        Person(String name, String phone) {
            this.name = name;
            this.phone = phone;
        }
    }

    static final class Setup {
        final String sender;
        final List<Person> people;

        Setup(String sender, List<Person> people) {
            this.sender = sender;
            this.people = people;
        }
    }

    private SosStore() {}

    private static SharedPreferences prefs(Context context) {
        return context.getSharedPreferences("sos", Context.MODE_PRIVATE);
    }

    static Setup read(Context context) {
        return parse(prefs(context).getString("setup", null));
    }

    static void save(Context context, Setup setup) throws JSONException {
        JSONArray people = new JSONArray();
        for (Person p : setup.people) people.put(new JSONObject().put("n", p.name).put("p", p.phone));
        prefs(context).edit().putString("setup", new JSONObject().put("s", setup.sender).put("c", people).toString()).apply();
    }

    /** Checks everything again: the text comes from a link, so nothing in it is trusted. */
    static Setup parse(String json) {
        List<Person> people = new ArrayList<>();
        String sender = "";
        if (json != null) {
            try {
                JSONObject root = new JSONObject(json);
                sender = clean(root.optString("s"));
                JSONArray list = root.optJSONArray("c");
                for (int i = 0; list != null && i < list.length() && people.size() < MAX_PEOPLE; i++) {
                    JSONObject item = list.optJSONObject(i);
                    if (item == null) continue;
                    String name = clean(item.optString("n"));
                    String phone = item.optString("p");
                    if (!name.isEmpty() && phone.matches("[6-9][0-9]{9}")) people.add(new Person(name, phone));
                }
            } catch (JSONException ignored) {
                // An unreadable link is the same as no contacts.
            }
        }
        return new Setup(sender, people);
    }

    private static String clean(String text) {
        String t = text.replaceAll("[\\p{Cntrl}<>]", " ").trim();
        return t.length() > 40 ? t.substring(0, 40) : t;
    }
}
