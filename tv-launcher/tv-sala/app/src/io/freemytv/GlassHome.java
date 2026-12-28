package io.freemytv;

import android.app.Activity;
import android.content.Context;
import android.content.pm.ApplicationInfo;
import android.content.pm.PackageManager;
import android.graphics.Bitmap;
import android.net.Uri;
import android.os.Build;
import android.view.KeyEvent;
import android.view.View;
import android.webkit.JavascriptInterface;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.util.Arrays;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;

/**
 * The "glass" home screen (config.properties: home_style=glass): a web page in assets/glass drawn by the TV's WebView,
 * over a sunset it paints itself, with a frosted side menu and the apps by category. Everything it opens goes through
 * HomeApps, as on the regular home screen, and the weather comes from HomeData (both cities).
 */
final class GlassHome {
    private final Activity activity;
    private final WebView web;
    private final HomeData data;
    private final Map<String, HomeApps.Item> items = new ConcurrentHashMap<>();
    private final Map<String, byte[]> icons = new ConcurrentHashMap<>();
    private final HomeData.Listener onData = this::weatherChanged;
    private final Recs.Listener onRecs = () -> js("window.onPicks && onPicks()");
    private final java.util.concurrent.ExecutorService io = java.util.concurrent.Executors.newSingleThreadExecutor();
    private boolean loaded;

    /** Packages by category, beyond what the apps say of themselves (ApplicationInfo.category). */
    private static final Set<String> MOVIES = new HashSet<>(Arrays.asList(
            "com.netflix.ninja", "com.amazon.amazonvideo.livingroom", "com.disney.disneyplus", "com.wbd.stream",
            "com.hbo.hbonow", "com.globo.globotv", "com.apple.atve.androidtv.appletv", "com.cbs.ott", "com.stremio.one",
            "com.world.youcinetv", "com.google.android.youtube.tv", "org.smarttube.stable", "org.smarttube.beta",
            "com.google.android.videos", "com.crunchyroll.crunchyroid", "com.plexapp.android", "org.jellyfin.androidtv",
            "org.xbmc.kodi", "com.mubi", "br.com.telecine.android", "com.claro.claroflex", "com.netflix.mediaclient"));
    private static final Set<String> MUSIC = new HashSet<>(Arrays.asList(
            "com.spotify.tv.android", "com.google.android.youtube.tvmusic", "com.ilv.vradio", "deezer.android.tv",
            "com.amazon.music.tv", "com.aspiro.tidal", "com.soundcloud.android"));
    private static final Set<String> LIVE = new HashSet<>(Arrays.asList(
            "tv.pluto.android", "com.google.android.tv", "com.samsung.tvplus", "com.tcl.channelplus", "com.tcl.tv"));
    /** Never in the grids: this app itself and the TV's own home screens. */
    private static final Set<String> HIDDEN = new HashSet<>(Arrays.asList(
            "io.freemytv", "com.google.android.apps.tv.launcherx", "com.google.android.tvlauncher",
            "com.tcl.tv.tclhome_passive", "com.tcl.waterfall.overseas", "com.tcl.partnercustomizer", "com.tcl.suspension",
            "com.tcl.guard", "com.tcl.dashboard"));

    GlassHome(Activity a) {
        activity = a;
        data = HomeData.get(a);
        web = new WebView(a);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);   // the favorites
        s.setAllowFileAccess(true);
        s.setMediaPlaybackRequiresUserGesture(true);
        s.setTextZoom(100);
        s.setMinimumFontSize(1);
        // The page is laid out at 1920 x 1080 (its viewport) and scaled to the screen, whatever the TV's density.
        s.setUseWideViewPort(true);
        s.setLoadWithOverviewMode(true);
        web.setBackgroundColor(0xFF1B1036);
        web.setVerticalScrollBarEnabled(false);
        web.setHorizontalScrollBarEnabled(false);
        web.setFocusable(true);
        web.setFocusableInTouchMode(true);
        web.addJavascriptInterface(new Bridge(), "TV");
        web.setWebChromeClient(new android.webkit.WebChromeClient() {
            @Override public boolean onConsoleMessage(android.webkit.ConsoleMessage m) {
                if (m.messageLevel() == android.webkit.ConsoleMessage.MessageLevel.ERROR) AppLog.w("glass js: " + m.message());
                return true;
            }
        });
        web.setWebViewClient(new WebViewClient() {
            @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest req) {
                Uri u = req.getUrl();
                if (!"tv.local".equals(u.getHost()) || u.getPath() == null) return null;
                String file = u.getPath().equals("/bg") ? "natal-bg.jpg"
                        : u.getPath().startsWith("/file/") ? u.getLastPathSegment() : null;
                if (file != null && file.matches("natal-[a-z0-9-]+\\.(png|jpg)")) {   // the screen's own pictures, pushed to files/
                    java.io.File f = new java.io.File(activity.getExternalFilesDir(null), file);
                    try {
                        if (f.isFile()) return new WebResourceResponse(file.endsWith(".png") ? "image/png" : "image/jpeg", null, new java.io.FileInputStream(f));
                    } catch (java.io.IOException ignored) {
                    }
                    return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", null, null);
                }
                byte[] png = u.getPath().startsWith("/appicon/") ? squareIcon(u.getLastPathSegment())
                        : u.getPath().startsWith("/logo/") ? logo(u.getLastPathSegment())
                        : u.getPath().startsWith("/icon/") ? icon(u.getLastPathSegment()) : null;
                // The page reads the logos' colors from a canvas: they come from another origin than file://.
                Map<String, String> cors = new HashMap<>();
                cors.put("Access-Control-Allow-Origin", "*");
                if (png == null) return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", cors, null);
                return new WebResourceResponse("image/png", null, 200, "OK", cors, new ByteArrayInputStream(png));
            }

            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest req) {
                return true;   // the page never goes anywhere else
            }

            @Override public void onPageFinished(WebView view, String url) {
                loaded = true;
                web.requestFocus();
            }
        });
        web.loadUrl("file:///android_asset/" + Config.HOME_STYLE + "/index.html");
        data.addListener(onData);
        Recs.get(a).addListener(onRecs);
    }

    View view() { return web; }

    void resume() {
        web.onResume();
        web.requestFocus();
        data.refreshIfStale();
        Recs.get(activity).refreshIfStale();
        js("window.onResume && onResume()");
    }

    void pause() { web.onPause(); }

    /** Home pressed on the home screen: back to the start. */
    void reset() { js("window.reset && reset()"); }

    void destroy() {
        data.removeListener(onData);
        Recs.get(activity).removeListener(onRecs);
        io.shutdownNow();
        web.destroy();
    }

    /** Back stays on the home screen: the page decides (closes a section, goes back to the menu). */
    boolean onKey(KeyEvent e) {
        if (e.getKeyCode() != KeyEvent.KEYCODE_BACK) return false;
        if (e.getAction() == KeyEvent.ACTION_UP) js("window.onBack && onBack()");
        return true;
    }

    private void weatherChanged() { js("window.onWeather && onWeather()"); }

    private void js(String code) {
        if (loaded) web.evaluateJavascript(code, null);
    }

    private byte[] icon(String id) {
        byte[] cached = icons.get(id);
        if (cached != null) return cached;
        HomeApps.Item it = items.get(id);
        if (it == null || it.pkg == null) return null;
        Bitmap b = HomeApps.tileFor(activity, it.pkg);
        if (b == null) return null;
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        b.compress(Bitmap.CompressFormat.PNG, 100, out);
        byte[] png = out.toByteArray();
        icons.put(id, png);
        return png;
    }

    /** The app's logo lifted from its TV art (Lago's cards), or null without TV art. */
    private byte[] logo(String pkg) {
        String k = "logo:" + pkg;
        byte[] cached = icons.get(k);
        if (cached != null) return cached;
        if (HomeApps.launchIntent(activity.getPackageManager(), pkg) == null) return null;
        Bitmap b = HomeApps.lagoLogo(activity, pkg);
        if (b == null) return null;
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        b.compress(Bitmap.CompressFormat.PNG, 100, out);
        byte[] png = out.toByteArray();
        icons.put(k, png);
        return png;
    }

    /** The app's own (square) icon at 256 px, for the Christmas screen's app row. */
    private byte[] squareIcon(String pkg) {
        String k = "sq:" + pkg;
        byte[] cached = icons.get(k);
        if (cached != null) return cached;
        try {
            android.graphics.drawable.Drawable d = activity.getPackageManager().getApplicationIcon(pkg);
            Bitmap b = Bitmap.createBitmap(256, 256, Bitmap.Config.ARGB_8888);
            android.graphics.Canvas cv = new android.graphics.Canvas(b);
            d.setBounds(0, 0, 256, 256);
            d.draw(cv);
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            b.compress(Bitmap.CompressFormat.PNG, 100, out);
            byte[] png = out.toByteArray();
            icons.put(k, png);
            return png;
        } catch (Exception e) {
            return null;
        }
    }

    private static final String POSTER = "https://image.tmdb.org/t/p/w342";
    private static final String STREMIO = "com.stremio.one";

    /** Popular Christmas movies (TMDB keyword "christmas"), kept for a day; each opens on its page in Stremio. */
    private String christmasMovies() throws Exception {
        android.content.SharedPreferences sp = activity.getSharedPreferences("natal", Context.MODE_PRIVATE);
        long now = System.currentTimeMillis();
        String saved = sp.getString("movies", null);
        if (saved != null && now - sp.getLong("at", 0) < 24 * 3600_000L) return saved;
        JSONArray results = Recs.tmdb("/discover/movie?with_keywords=207317&language=pt-BR&region=BR&include_adult=false"
                + "&sort_by=popularity.desc&vote_count.gte=150").getJSONArray("results");
        JSONArray out = new JSONArray();
        for (int i = 0; i < results.length() && out.length() < 16; i++) {
            JSONObject m = results.getJSONObject(i);
            String poster = m.optString("poster_path", "");
            if (poster.isEmpty() || "null".equals(poster)) continue;
            String imdb = "";
            try { imdb = Recs.tmdb("/movie/" + m.getInt("id") + "/external_ids").optString("imdb_id", ""); } catch (Exception ignored) {}
            out.put(new JSONObject().put("id", "xmas-" + m.getInt("id")).put("title", m.optString("title"))
                    .put("poster", POSTER + poster).put("imdb", imdb == null || "null".equals(imdb) ? "" : imdb)
                    .put("year", m.optString("release_date", "").length() >= 4 ? m.optString("release_date").substring(0, 4) : ""));
        }
        sp.edit().putString("movies", out.toString()).putLong("at", now).apply();
        return out.toString();
    }

    /** Stremio's public catalog (Cinemeta): no key needed. */
    private static final String CINEMETA = "https://v3-cinemeta.strem.io/catalog/";

    private static JSONArray cinemeta(String path) throws Exception {
        java.net.HttpURLConnection c = (java.net.HttpURLConnection) new java.net.URL(CINEMETA + path).openConnection();
        c.setConnectTimeout(10000);
        c.setReadTimeout(10000);
        try (java.io.InputStream in = c.getInputStream()) {
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            byte[] buf = new byte[16384];
            int n;
            while ((n = in.read(buf)) > 0) out.write(buf, 0, n);
            return new JSONObject(out.toString("UTF-8")).optJSONArray("metas");
        } finally {
            c.disconnect();
        }
    }

    /** Popular movies and shows, and Christmas movies, from Stremio's catalog; each opens on its page in Stremio. */
    private String stremioLists() throws Exception {
        android.content.SharedPreferences sp = activity.getSharedPreferences("natal", Context.MODE_PRIVATE);
        long now = System.currentTimeMillis();
        String saved = sp.getString("stremio", null);
        if (saved != null && now - sp.getLong("stremioAt", 0) < 6 * 3600_000L) return saved;
        JSONArray movies = cinemeta("movie/top.json"), shows = cinemeta("series/top.json");
        JSONArray xmas = cinemeta("movie/top/search=christmas.json");
        JSONArray top = new JSONArray();
        for (int i = 0; top.length() < 10 && (movies != null && i < movies.length() || shows != null && i < shows.length()); i++) {
            if (movies != null && i < movies.length()) addMeta(top, movies.getJSONObject(i), "movie");
            if (shows != null && i < shows.length() && top.length() < 10) addMeta(top, shows.getJSONObject(i), "series");
        }
        JSONArray natal = new JSONArray();
        for (int i = 0; xmas != null && i < xmas.length() && natal.length() < 16; i++) addMeta(natal, xmas.getJSONObject(i), "movie");
        String json = new JSONObject().put("top", top).put("xmas", natal).toString();
        sp.edit().putString("stremio", json).putLong("stremioAt", now).apply();
        return json;
    }

    private static void addMeta(JSONArray out, JSONObject m, String type) throws Exception {
        String id = m.optString("imdb_id", m.optString("id", "")), poster = m.optString("poster", "");
        if (!id.startsWith("tt") || poster.isEmpty()) return;
        out.put(new JSONObject().put("id", "st-" + type + "-" + id).put("imdb", id).put("type", type)
                .put("title", m.optString("name")).put("poster", poster)
                .put("year", m.optString("releaseInfo", m.optString("year", ""))).put("app", "Stremio"));
    }

    private static String category(Context c, String pkg) {
        if (MUSIC.contains(pkg)) return "music";
        if (LIVE.contains(pkg)) return "live";
        if (MOVIES.contains(pkg)) return "movies";
        try {
            ApplicationInfo ai = c.getPackageManager().getApplicationInfo(pkg, 0);
            if (Build.VERSION.SDK_INT >= 26) {
                if (ai.category == ApplicationInfo.CATEGORY_GAME) return "games";
                if (ai.category == ApplicationInfo.CATEGORY_AUDIO) return "music";
                if (ai.category == ApplicationInfo.CATEGORY_VIDEO) return "movies";
            }
            if ((ai.flags & ApplicationInfo.FLAG_IS_GAME) != 0) return "games";
        } catch (PackageManager.NameNotFoundException ignored) {
        }
        return "other";
    }

    /** A whole number for the page, or "" when Open-Meteo gave none. */
    private static String round(double v) {
        return Double.isNaN(v) ? "" : String.valueOf(Math.round(v));
    }

    private static JSONObject wx(HomeData.Weather w, String city) throws Exception {
        JSONObject o = new JSONObject().put("city", city);
        if (Double.isNaN(w.temp)) return o.put("ok", false);
        o.put("ok", true).put("temp", HomeData.degrees(w.temp)).put("cond", HomeData.condition(w.code, w.isDay))
                .put("icon", Symbols.weather(w.code, w.isDay))
                .put("max", HomeData.degrees(w.max)).put("min", HomeData.degrees(w.min));
        JSONArray hours = new JSONArray();
        for (int i = 0; i < w.hours.size() && i < 6; i++) {
            hours.put(new JSONObject().put("t", HomeData.hour(w.hours.get(i))).put("temp", HomeData.degrees(w.hourTemp.get(i)))
                    .put("icon", Symbols.weather(w.hourCode.get(i), w.hourDay.get(i))));
        }
        o.put("hours", hours);
        o.put("feels", HomeData.degrees(w.feels)).put("humidity", round(w.humidity)).put("wind", round(w.wind));
        JSONArray next = new JSONArray();
        for (HomeData.Hour h : w.next) {
            next.put(new JSONObject().put("t", HomeData.hour(h.at)).put("temp", HomeData.degrees(h.temp))
                    .put("icon", Symbols.weather(h.code, h.day)).put("pop", round(h.pop)));
        }
        o.put("next", next);
        JSONArray week = new JSONArray();
        for (HomeData.Day d : w.week) {
            JSONObject j = new JSONObject().put("date", d.date).put("max", HomeData.degrees(d.max)).put("min", HomeData.degrees(d.min))
                    .put("icon", Symbols.weather(d.code, true)).put("cond", HomeData.condition(d.code, true))
                    .put("pop", round(d.pop)).put("wind", round(d.wind)).put("uv", round(d.uv))
                    .put("rain", Double.isNaN(d.rain) ? "" : String.format(java.util.Locale.US, "%.1f", d.rain));
            if (d.sunrise != 0) j.put("sunrise", Ui.time(d.sunrise));
            if (d.sunset != 0) j.put("sunset", Ui.time(d.sunset));
            week.put(j);
        }
        o.put("week", week);
        if (w.sunrise != 0) o.put("sunrise", Ui.time(w.sunrise));
        if (w.sunset != 0) o.put("sunset", Ui.time(w.sunset));
        return o;
    }

    private final class Bridge {
        /** Everything the page can show: apps (with their category), live TV and inputs, settings. */
        @JavascriptInterface public String items() {
            JSONArray out = new JSONArray();
            try {
                Map<String, HomeApps.Item> next = new HashMap<>();
                for (String[] app : HomeApps.launchable(activity)) {
                    String pkg = app[0];
                    if (HIDDEN.contains(pkg) || HomeApps.isHidden(pkg)) continue;
                    String id = "app-" + pkg;
                    next.put(id, HomeApps.app(pkg, app[1]));
                    boolean system = false;
                    try {
                        system = (activity.getPackageManager().getApplicationInfo(pkg, 0).flags & ApplicationInfo.FLAG_SYSTEM) != 0;
                    } catch (PackageManager.NameNotFoundException ignored) {
                    }
                    out.put(new JSONObject().put("id", id).put("kind", "app").put("label", app[1]).put("pkg", pkg)
                            .put("cat", category(activity, pkg)).put("system", system)
                            .put("color", String.format("#%06X", HomeApps.brandColor(activity, pkg) & 0xFFFFFF)));
                }
                int n = 0;
                for (HomeApps.Item it : HomeApps.allInputs(activity)) {
                    String id = "in-" + (n++);
                    next.put(id, it);
                    out.put(new JSONObject().put("id", id).put("kind", it.kind == HomeApps.LIVE_TV ? "live" : "input")
                            .put("label", it.label).put("symbol", it.symbol == null ? "hdmi" : it.symbol)
                            .put("connected", it.connected).put("cat", "live"));
                }
                HomeApps.Item home = HomeApps.settings(), tv = HomeApps.tvSettings();
                next.put("set-home", home);
                next.put("set-tv", tv);
                out.put(new JSONObject().put("id", "set-home").put("kind", "setting").put("label", "Ajustes do Free My TV")
                        .put("symbol", "sparkles").put("cat", "settings"));
                out.put(new JSONObject().put("id", "set-tv").put("kind", "setting").put("label", "Ajustes da TV")
                        .put("symbol", "tv_settings").put("cat", "settings"));
                // Posters (pick-, xmas-) stay: they come from their own calls.
                items.keySet().removeIf(k -> k.startsWith("app-") || k.startsWith("in-") || k.startsWith("set-"));
                items.putAll(next);
            } catch (Exception e) {
                AppLog.w("glass: items: " + e.getMessage());
            }
            return out.toString();
        }

        @JavascriptInterface public void open(String id) {
            HomeApps.Item it = items.get(id);
            if (it == null) return;
            activity.runOnUiThread(() -> {
                if (!HomeApps.open(activity, it, null)) AppLog.w("glass: couldn't open " + id);
            });
        }

        /** Both cities' weather (the second only with city2 in config.properties). */
        @JavascriptInterface public String weather() {
            try {
                JSONObject o = new JSONObject();
                o.put("main", wx(data.weather, Prefs.city().isEmpty() ? "Clima" : Prefs.city()));
                if (HomeData.hasSecond()) o.put("second", wx(data.weather2, HomeData.secondCity()));
                return o.toString();
            } catch (Exception e) {
                return "{}";
            }
        }

        @JavascriptInterface public boolean hasKey() {
            return Recs.hasKey(activity);
        }

        /** This hour's picks (posters) from Free My TV's recommendations; null kind = movies and shows. */
        @JavascriptInterface public String picks(String kind) {
            JSONArray out = new JSONArray();
            try {
                for (Recs.Pick p : Recs.get(activity).now(kind == null || kind.isEmpty() ? null : kind)) {
                    if (p.photo != null || p.poster == null || p.poster.isEmpty() || p.pkg == null) continue;
                    String id = "pick-" + Recs.key(p);
                    items.put(id, HomeApps.app(p.pkg, p.title, p.link));
                    String poster = p.poster.startsWith("http") ? p.poster : POSTER + p.poster;
                    out.put(new JSONObject().put("id", id).put("title", p.title).put("poster", poster)
                            .put("app", Recs.serviceName(p)).put("kind", p.kind));
                }
            } catch (Exception e) {
                AppLog.w("natal: picks: " + e.getMessage());
            }
            return out.toString();
        }

        /** Christmas movies, handed back to window.onChristmas(json) (fetched off the page's thread). */
        @JavascriptInterface public void christmas() {
            io.execute(() -> {
                String json = "[]";
                try {
                    if (Recs.hasKey(activity)) {
                        json = christmasMovies();
                        JSONArray a = new JSONArray(json);
                        boolean stremio = HomeApps.launchIntent(activity.getPackageManager(), STREMIO) != null;
                        for (int i = 0; i < a.length(); i++) {
                            JSONObject m = a.getJSONObject(i);
                            String imdb = m.optString("imdb");
                            items.put(m.getString("id"), stremio && !imdb.isEmpty()
                                    ? HomeApps.app(STREMIO, m.optString("title"), "stremio:///detail/movie/" + imdb)
                                    : HomeApps.app("com.world.youcinetv", m.optString("title")));
                        }
                    }
                } catch (Exception e) {
                    AppLog.w("natal: christmas: " + e.getMessage());
                }
                final String result = JSONObject.quote(json);
                activity.runOnUiThread(() -> web.evaluateJavascript("window.onChristmas && onChristmas(" + result + ")", null));
            });
        }

        /** Stremio's lists (no TMDB key needed), handed back to window.onStremio(json). */
        @JavascriptInterface public void stremio() {
            io.execute(() -> {
                String json = "{}";
                try {
                    json = stremioLists();
                    JSONObject o = new JSONObject(json);
                    for (String list : new String[] {"top", "xmas"}) {
                        JSONArray a = o.optJSONArray(list);
                        for (int i = 0; a != null && i < a.length(); i++) {
                            JSONObject m = a.getJSONObject(i);
                            items.put(m.getString("id"), HomeApps.app(STREMIO, m.optString("title"),
                                    "stremio:///detail/" + m.getString("type") + "/" + m.getString("imdb")));
                        }
                    }
                } catch (Exception e) {
                    AppLog.w("natal: stremio: " + e.getMessage());
                }
                final String result = JSONObject.quote(json);
                activity.runOnUiThread(() -> web.evaluateJavascript("window.onStremio && onStremio(" + result + ")", null));
            });
        }

        /** Opens an address in an app (a Spotify search, say); "search" opens the TV's own search. */
        @JavascriptInterface public void openUri(String pkg, String uri) {
            activity.runOnUiThread(() -> {
                try {
                    if ("search".equals(uri)) {
                        android.content.Intent s = new android.content.Intent("android.search.action.GLOBAL_SEARCH")
                                .addFlags(android.content.Intent.FLAG_ACTIVITY_NEW_TASK);
                        if (s.resolveActivity(activity.getPackageManager()) == null) s = new android.content.Intent(android.content.Intent.ACTION_ASSIST).addFlags(android.content.Intent.FLAG_ACTIVITY_NEW_TASK);
                        activity.startActivity(s);
                    } else if ("wifi".equals(uri)) {
                        activity.startActivity(new android.content.Intent(android.provider.Settings.ACTION_WIFI_SETTINGS).addFlags(android.content.Intent.FLAG_ACTIVITY_NEW_TASK));
                    } else {
                        HomeApps.open(activity, HomeApps.app(pkg, pkg, uri), null);
                    }
                } catch (RuntimeException e) {
                    AppLog.w("natal: open " + uri + ": " + e.getMessage());
                }
            });
        }

        @JavascriptInterface public void refresh() {
            activity.runOnUiThread(data::refreshIfStale);
        }
    }
}
