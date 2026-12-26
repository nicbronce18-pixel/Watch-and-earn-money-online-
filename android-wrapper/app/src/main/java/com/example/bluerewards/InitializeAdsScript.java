package com.example.bluerewards;

import android.content.Context;
import android.util.Log;

import com.unity3d.ads.IUnityAdsInitializationListener;
import com.unity3d.ads.UnityAds;

/**
 * Clean Unity Ads initialization helper for com.example.bluerewards.
 * Replaces the sample com.unity3d.ads.example.R import so it compiles cleanly
 * inside your Android Studio project.
 *
 * Replace UNITY_GAME_ID with your real Android Game ID from the Unity Cloud Dashboard.
 * Set TEST_MODE to true only while running internal test builds.
 */
public class InitializeAdsScript implements IUnityAdsInitializationListener {

    private static final String TAG = "UNITY_ADS";

    // Unity Ads Android Game ID (set TEST_MODE = true only for internal test builds)
    private static final String UNITY_GAME_ID = "800556992";
    private static final boolean TEST_MODE = false;

    public static boolean isConfigured() {
        return UNITY_GAME_ID != null
            && !UNITY_GAME_ID.trim().isEmpty()
            && !UNITY_GAME_ID.equals("1234567");
    }

    public void initialize(Context context) {
        if (!UnityAds.isSupported()) {
            Log.w(TAG, "Unity Ads is not supported on this device.");
            return;
        }
        if (UnityAds.isInitialized()) {
            Log.d(TAG, "Unity Ads is already initialized.");
            return;
        }
        if (!isConfigured()) {
            Log.w(TAG, "Replace placeholder UNITY_GAME_ID (1234567) with your real Unity Android Game ID.");
            return;
        }
        UnityAds.initialize(context.getApplicationContext(), UNITY_GAME_ID, TEST_MODE, this);
    }

    @Override
    public void onInitializationComplete() {
        Log.d(TAG, "Unity Ads initialization complete.");
    }

    @Override
    public void onInitializationFailed(UnityAds.UnityAdsInitializationError error, String message) {
        Log.e(TAG, "Unity Ads initialization failed [" + error + "]: " + message);
    }
}
