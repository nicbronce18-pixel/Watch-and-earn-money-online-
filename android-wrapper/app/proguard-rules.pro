# Keep JavaScript bridges used by the Watch & Earn web app
-keepclassmembers class com.earningapp.app.MainActivity$* {
    @android.webkit.JavascriptInterface <methods>;
}

# Keep Unity Ads classes
-keepattributes SourceFile,LineNumberTable
-keepattributes JavascriptInterface
-keep class com.unity3d.ads.** { *; }
-keep class com.unity3d.services.** { *; }
