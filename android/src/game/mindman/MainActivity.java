// The whole app: one full screen with the page of dist/ inside it, served from the app's own files. It never uses the network.
package game.mindman;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.PowerManager;
import android.util.Log;
import android.view.Display;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.ConsoleMessage;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.util.HashMap;
import java.util.Map;

public class MainActivity extends Activity {
    // Reserved by Google for apps that serve their own files. The save hangs on this address: never change it.
    private static final String HOST = "appassets.androidplatform.net";
    private static final Map<String, String> TYPES = new HashMap<>();

    static {
        String[] all = {
            "html text/html", "js text/javascript", "css text/css", "json application/json", "webmanifest application/manifest+json",
            "png image/png", "jpg image/jpeg", "webp image/webp", "svg image/svg+xml", "woff2 font/woff2",
            "mp3 audio/mpeg", "ogg audio/ogg", "m4a audio/mp4", "wav audio/wav", "webm audio/webm",
        };
        for (String s : all) TYPES.put(s.split(" ")[0], s.split(" ")[1]);
    }

    private WebView web;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        useWholeScreen();
        useBestRate();
        web = new WebView(this);
        web.setBackgroundColor(0xff0c0f13);
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        WebSettings set = web.getSettings();
        set.setJavaScriptEnabled(true);
        set.setDomStorageEnabled(true); // the save
        set.setMediaPlaybackRequiresUserGesture(false);
        set.setTextZoom(100);
        set.setAllowFileAccess(false);
        set.setAllowContentAccess(false);
        set.setUserAgentString(set.getUserAgentString() + " MindmanApp/1");
        web.setWebViewClient(new Files());
        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onConsoleMessage(ConsoleMessage m) {
                Log.i("Mindman", m.messageLevel() + " " + m.message());
                return true;
            }
        });
        setContentView(web);
        web.loadUrl("https://" + HOST + "/index.html");
    }

    /** Answers every request of the page from assets/. Anything else does not exist. */
    private class Files extends WebViewClient {
        @Override
        public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
            Uri uri = request.getUrl();
            String path = uri.getPath() == null ? "" : uri.getPath().replaceFirst("^/", "");
            String type = TYPES.get(path.substring(path.lastIndexOf('.') + 1));
            try {
                if (!HOST.equals(uri.getHost())) throw new IOException("not ours");
                return new WebResourceResponse(type == null ? "application/octet-stream" : type, "utf-8", getAssets().open(path));
            } catch (IOException e) {
                return new WebResourceResponse("text/plain", "utf-8", 404, "Not found", null, new ByteArrayInputStream(new byte[0]));
            }
        }

        @Override
        public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
            if (HOST.equals(request.getUrl().getHost())) return false;
            try {
                startActivity(new Intent(Intent.ACTION_VIEW, request.getUrl()));
            } catch (RuntimeException e) {
                Log.w("Mindman", "nothing opens " + request.getUrl());
            }
            return true;
        }

        @Override
        public boolean onRenderProcessGone(WebView view, RenderProcessGoneDetail detail) {
            recreate(); // the system took the page's memory: begin again instead of closing
            return true;
        }
    }

    /** No bars, and the picture runs under a camera hole. */
    private void useWholeScreen() {
        WindowManager.LayoutParams p = getWindow().getAttributes();
        if (Build.VERSION.SDK_INT >= 30) p.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_ALWAYS;
        else if (Build.VERSION.SDK_INT >= 28) p.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
        getWindow().setAttributes(p);
    }

    private void hideBars() {
        if (Build.VERSION.SDK_INT >= 30) {
            getWindow().setDecorFitsSystemWindows(false);
            WindowInsetsController bars = getWindow().getInsetsController();
            if (bars == null) return;
            bars.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
            bars.hide(WindowInsets.Type.systemBars());
        } else {
            getWindow().getDecorView().setSystemUiVisibility(
                View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                    | View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
        }
    }

    /** The quickest mode the screen has at its present size, and steady speed instead of a hot sprint. */
    private void useBestRate() {
        Display screen = getWindowManager().getDefaultDisplay();
        Display.Mode now = screen.getMode();
        Display.Mode best = now;
        for (Display.Mode m : screen.getSupportedModes()) {
            boolean same = m.getPhysicalWidth() == now.getPhysicalWidth() && m.getPhysicalHeight() == now.getPhysicalHeight();
            if (same && m.getRefreshRate() > best.getRefreshRate()) best = m;
        }
        WindowManager.LayoutParams p = getWindow().getAttributes();
        p.preferredDisplayModeId = best.getModeId();
        getWindow().setAttributes(p);
        PowerManager power = getSystemService(PowerManager.class);
        if (power != null && power.isSustainedPerformanceModeSupported()) getWindow().setSustainedPerformanceMode(true);
    }

    @Override
    public void onWindowFocusChanged(boolean focused) {
        super.onWindowFocusChanged(focused);
        if (focused) hideBars();
    }

    /** The page knows what back means: it closes what is open or pauses. When it has nothing left to close, ask. */
    @Override
    public void onBackPressed() {
        web.evaluateJavascript("window.mmBack ? mmBack() : 'ask'", (answer) -> {
            if (!"\"ask\"".equals(answer) || isFinishing()) return;
            new AlertDialog.Builder(this)
                .setMessage("Leave the game?")
                .setPositiveButton("Leave", (d, w) -> finish())
                .setNegativeButton("Stay", null)
                .show();
        });
    }

    @Override
    protected void onPause() {
        web.onPause(); // the page is told it is hidden: it pauses and its sound stops
        super.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        web.onResume();
    }

    @Override
    protected void onDestroy() {
        web.destroy();
        super.onDestroy();
    }
}
