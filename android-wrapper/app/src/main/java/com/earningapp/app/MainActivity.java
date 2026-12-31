package com.earningapp.app;

import android.annotation.SuppressLint;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.util.Log;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import androidx.appcompat.app.AppCompatActivity;

import com.unity3d.ads.IUnityAdsInitializationListener;
import com.unity3d.ads.IUnityAdsLoadListener;
import com.unity3d.ads.IUnityAdsShowListener;
import com.unity3d.ads.UnityAds;
import com.unity3d.ads.UnityAdsLoadOptions;
import com.unity3d.ads.UnityAdsShowOptions;

public class MainActivity extends AppCompatActivity implements IUnityAdsInitializationListener {

    private static final String UNITY_TAG = "UNITY_ADS";

    // Unity Ads & AdMob configuration (also used when connecting via AppCreator24)
    // Set UNITY_TEST_MODE = true only while running internal test builds.
    private static final String UNITY_GAME_ID = "800556992";
    private static final String ADMOB_APP_ID = "ca-app-pub-6289088671754250~6217043961";
    private static final boolean UNITY_TEST_MODE = false;
    private static final String UNITY_REWARDED_PLACEMENT_ID = "BP_Rewarded_Android";
    private static final String UNITY_REWARDED_FALLBACK_PLACEMENT_ID = "Rewarded_Android";
    private static final String UNITY_INTERSTITIAL_PLACEMENT_ID = "BP_Interstitial_Android";
    private static final int MAX_REWARDED_RETRIES = 3;

    private static final String WEBSITE_URL =
        "https://ais-pre-tcho5swsoemmd2erwggycr-463682444278.asia-east1.run.app";
    private static final String DEV_WEBSITE_URL =
        "https://ais-dev-tcho5swsoemmd2erwggycr-463682444278.asia-east1.run.app";

    private WebView webView;
    private final Handler mainHandler = new Handler(Looper.getMainLooper());
    private boolean unityRewardedReady = false;
    private boolean unityInterstitialReady = false;
    private boolean rewardedLoading = false;
    private int rewardedRetryAttempt = 0;
    private String activeRewardedPlacementId = UNITY_REWARDED_PLACEMENT_ID;

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        webView = new WebView(this);

        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setMediaPlaybackRequiresUserGesture(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);

        webView.setWebViewClient(new WebViewClient());
        webView.setWebChromeClient(new WebChromeClient());

        webView.addJavascriptInterface(new AppCreator24Bridge(), "AppCreator24");
        webView.addJavascriptInterface(new AdBridge(), "Android");

        setContentView(webView);

        if (isUnityConfigured() && UnityAds.isSupported() && !UnityAds.isInitialized()) {
            UnityAds.initialize(getApplicationContext(), UNITY_GAME_ID, UNITY_TEST_MODE, this);
        } else if (!isUnityConfigured()) {
            Log.w(UNITY_TAG, "Replace placeholder UNITY_GAME_ID (1234567) with your real Unity Android Game ID.");
        }

        webView.loadUrl(WEBSITE_URL);
    }

    private boolean isUnityConfigured() {
        return UNITY_GAME_ID != null
            && !UNITY_GAME_ID.trim().isEmpty()
            && !UNITY_GAME_ID.equals("1234567");
    }

    @Override
    public void onInitializationComplete() {
        Log.d(UNITY_TAG, "Unity Ads initialization complete.");
        loadUnityRewardedAd();
        loadUnityInterstitialAd();
    }

    @Override
    public void onInitializationFailed(UnityAds.UnityAdsInitializationError error, String message) {
        Log.e(UNITY_TAG, "Unity Ads initialization failed [" + error + "]: " + message);
    }

    private void ensureUnityInitialized() {
        if (isUnityConfigured() && UnityAds.isSupported() && !UnityAds.isInitialized()) {
            UnityAds.initialize(getApplicationContext(), UNITY_GAME_ID, UNITY_TEST_MODE, this);
        }
    }

    private void loadUnityRewardedAd() {
        loadUnityRewardedAd(activeRewardedPlacementId);
    }

    private void loadUnityRewardedAd(String placementId) {
        if (!UnityAds.isInitialized()) {
            ensureUnityInitialized();
            return;
        }
        if (rewardedLoading) return;
        rewardedLoading = true;

        UnityAds.load(placementId, new UnityAdsLoadOptions(), new IUnityAdsLoadListener() {
            @Override
            public void onUnityAdsAdLoaded(String loadedPlacementId) {
                rewardedLoading = false;
                rewardedRetryAttempt = 0;
                activeRewardedPlacementId = loadedPlacementId;
                unityRewardedReady = true;
                Log.d(UNITY_TAG, "Unity rewarded ad ready: " + loadedPlacementId);
                notifyWebsite("onAdReady");
            }

            @Override
            public void onUnityAdsFailedToLoad(String failedPlacementId, UnityAds.UnityAdsLoadError error, String message) {
                rewardedLoading = false;
                unityRewardedReady = false;
                Log.e(UNITY_TAG, "Unity rewarded load failed [" + failedPlacementId + " / " + error + "]: " + message);

                // Fallback to Unity's default Rewarded_Android placement if BP_Rewarded_Android is missing
                if (UNITY_REWARDED_PLACEMENT_ID.equals(failedPlacementId)) {
                    activeRewardedPlacementId = UNITY_REWARDED_FALLBACK_PLACEMENT_ID;
                    loadUnityRewardedAd(UNITY_REWARDED_FALLBACK_PLACEMENT_ID);
                    return;
                }

                if (rewardedRetryAttempt < MAX_REWARDED_RETRIES) {
                    rewardedRetryAttempt += 1;
                    long delayMs = 2000L * rewardedRetryAttempt;
                    mainHandler.postDelayed(() -> loadUnityRewardedAd(UNITY_REWARDED_PLACEMENT_ID), delayMs);
                }
            }
        });
    }

    private void loadUnityInterstitialAd() {
        if (!UnityAds.isInitialized()) return;
        UnityAds.load(UNITY_INTERSTITIAL_PLACEMENT_ID, new UnityAdsLoadOptions(), new IUnityAdsLoadListener() {
            @Override
            public void onUnityAdsAdLoaded(String placementId) {
                unityInterstitialReady = true;
                Log.d(UNITY_TAG, "Unity interstitial ad ready: " + placementId);
            }

            @Override
            public void onUnityAdsFailedToLoad(String placementId, UnityAds.UnityAdsLoadError error, String message) {
                unityInterstitialReady = false;
                Log.e(UNITY_TAG, "Unity interstitial load failed [" + error + "]: " + message);
            }
        });
    }

    private boolean showUnityRewardedIfReady() {
        if (!UnityAds.isInitialized() || !unityRewardedReady) {
            return false;
        }
        unityRewardedReady = false;
        UnityAds.show(this, activeRewardedPlacementId, new UnityAdsShowOptions(), new IUnityAdsShowListener() {
            @Override
            public void onUnityAdsShowFailure(String placementId, UnityAds.UnityAdsShowError error, String message) {
                Log.e(UNITY_TAG, "Unity rewarded show failed [" + error + "]: " + message);
                loadUnityRewardedAd();
                notifyWebsite("onAdUnavailable");
            }

            @Override
            public void onUnityAdsShowStart(String placementId) {
                Log.d(UNITY_TAG, "Unity rewarded started: " + placementId);
            }

            @Override
            public void onUnityAdsShowClick(String placementId) {
                Log.d(UNITY_TAG, "Unity rewarded clicked: " + placementId);
            }

            @Override
            public void onUnityAdsShowComplete(String placementId, UnityAds.UnityAdsShowCompletionState state) {
                loadUnityRewardedAd();
                if (state == UnityAds.UnityAdsShowCompletionState.COMPLETED) {
                    runOnUiThread(() -> webView.evaluateJavascript(
                        "if(window.onRewardGranted) window.onRewardGranted(1);"
                        + "if(window.onUnityAdCompleted) window.onUnityAdCompleted(" + quoteJs(placementId) + ");",
                        null
                    ));
                } else {
                    notifyWebsite("onAdDismissed");
                    notifyUnityFailed("Ad was skipped before completion.");
                }
            }
        });
        return true;
    }

    private boolean showUnityInterstitialIfReady() {
        if (!UnityAds.isInitialized() || !unityInterstitialReady) {
            return false;
        }
        unityInterstitialReady = false;
        UnityAds.show(this, UNITY_INTERSTITIAL_PLACEMENT_ID, new UnityAdsShowOptions(), new IUnityAdsShowListener() {
            @Override
            public void onUnityAdsShowFailure(String placementId, UnityAds.UnityAdsShowError error, String message) {
                Log.e(UNITY_TAG, "Unity interstitial show failed [" + error + "]: " + message);
                loadUnityInterstitialAd();
                notifyWebsite("onInterstitialClosed");
                notifyUnityFailed(message);
            }

            @Override
            public void onUnityAdsShowStart(String placementId) {
                Log.d(UNITY_TAG, "Unity interstitial started: " + placementId);
            }

            @Override
            public void onUnityAdsShowClick(String placementId) {
                Log.d(UNITY_TAG, "Unity interstitial clicked: " + placementId);
            }

            @Override
            public void onUnityAdsShowComplete(String placementId, UnityAds.UnityAdsShowCompletionState state) {
                loadUnityInterstitialAd();
                runOnUiThread(() -> webView.evaluateJavascript(
                    "if(window.onInterstitialClosed) window.onInterstitialClosed();"
                    + "if(window.onUnityAdCompleted) window.onUnityAdCompleted(" + quoteJs(placementId) + ");",
                    null
                ));
            }
        });
        return true;
    }

    private String quoteJs(String raw) {
        if (raw == null) return "\"\"";
        String escaped = raw
            .replace("\\", "\\\\")
            .replace("\"", "\\\"")
            .replace("\n", " ")
            .replace("\r", " ");
        return "\"" + escaped + "\"";
    }

    private void notifyUnityFailed(String message) {
        String jsMsg = quoteJs(message == null || message.trim().isEmpty() ? "Try again later." : message);
        runOnUiThread(() -> webView.evaluateJavascript(
            "if(window.onUnityAdFailed) window.onUnityAdFailed(" + jsMsg + ");",
            null
        ));
    }

    private void notifyWebsite(String callback) {
        runOnUiThread(() -> webView.evaluateJavascript(
            "if(window." + callback + ") window." + callback + "();",
            null
        ));
    }

    private boolean isTrustedOrigin() {
        String currentUrl = webView.getUrl();
        return currentUrl != null &&
            (currentUrl.startsWith(WEBSITE_URL) ||
                currentUrl.startsWith(DEV_WEBSITE_URL));
    }

    private class AppCreator24Bridge {

        @JavascriptInterface
        public void showRewardedAd() {
            runOnUiThread(() -> {
                if (!isTrustedOrigin()) {
                    notifyWebsite("onAdUnavailable");
                    notifyUnityFailed("Untrusted origin.");
                    return;
                }
                if (!showUnityRewardedIfReady()) {
                    if (UnityAds.isInitialized()) {
                        loadUnityRewardedAd();
                    }
                    notifyWebsite("onAdUnavailable");
                    notifyUnityFailed("No rewarded ad ready yet.");
                }
            });
        }

        @JavascriptInterface
        public void showInterstitialAd() {
            runOnUiThread(() -> {
                if (!isTrustedOrigin()) {
                    notifyWebsite("onInterstitialClosed");
                    notifyUnityFailed("Untrusted origin.");
                    return;
                }
                if (!showUnityInterstitialIfReady()) {
                    if (UnityAds.isInitialized()) {
                        loadUnityInterstitialAd();
                    }
                    notifyWebsite("onInterstitialClosed");
                    notifyUnityFailed("No interstitial ad ready yet.");
                }
            });
        }
    }

    private class AdBridge {

        @JavascriptInterface
        public void initializeUnityAds(String gameId, boolean testMode) {
            runOnUiThread(() -> {
                if (!isTrustedOrigin()) return;
                String targetGameId = (gameId != null && !gameId.trim().isEmpty())
                    ? gameId.trim()
                    : UNITY_GAME_ID;
                if (UnityAds.isSupported() && !UnityAds.isInitialized()) {
                    UnityAds.initialize(getApplicationContext(), targetGameId, testMode, MainActivity.this);
                } else if (UnityAds.isInitialized() && !unityRewardedReady) {
                    loadUnityRewardedAd();
                }
            });
        }

        @JavascriptInterface
        public void loadRewardedAd(String placementId) {
            runOnUiThread(() -> {
                if (!isTrustedOrigin()) return;
                rewardedRetryAttempt = 0;
                if (!UnityAds.isInitialized()) {
                    ensureUnityInitialized();
                    return;
                }
                if (placementId != null && !placementId.trim().isEmpty()) {
                    loadUnityRewardedAd(placementId.trim());
                } else {
                    loadUnityRewardedAd();
                }
            });
        }

        @JavascriptInterface
        public boolean isRewardedAdReady() {
            return UnityAds.isInitialized() && unityRewardedReady;
        }

        @JavascriptInterface
        public void showRewardedAd(String gameId, String placementId) {
            runOnUiThread(() -> {
                if (!isTrustedOrigin()) {
                    notifyWebsite("onAdUnavailable");
                    notifyUnityFailed("Untrusted origin.");
                    return;
                }

                if (!showUnityRewardedIfReady()) {
                    if (!UnityAds.isInitialized()) {
                        ensureUnityInitialized();
                    } else {
                        rewardedRetryAttempt = 0;
                        loadUnityRewardedAd();
                    }
                    notifyWebsite("onAdUnavailable");
                    notifyUnityFailed("No rewarded ad ready yet. Please tap Retry Ad in a few seconds.");
                }
            });
        }

        @JavascriptInterface
        public void showInterstitialAd(String gameId, String placementId) {
            runOnUiThread(() -> {
                if (!isTrustedOrigin()) {
                    notifyWebsite("onInterstitialClosed");
                    notifyUnityFailed("Untrusted origin.");
                    return;
                }

                if (!showUnityInterstitialIfReady()) {
                    if (UnityAds.isInitialized()) {
                        loadUnityInterstitialAd();
                    }
                    notifyWebsite("onInterstitialClosed");
                    notifyUnityFailed("No interstitial ad ready yet.");
                }
            });
        }
    }

    @Override
    public void onBackPressed() {
        if (webView.canGoBack()) {
            webView.goBack();
        } else {
            super.onBackPressed();
        }
    }
}
