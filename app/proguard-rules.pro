# WebView invokes these methods by name from the bundled HTML.
-keepclassmembers class * { @android.webkit.JavascriptInterface <methods>; }
# The OCR library resolves its Java callbacks from native code.
-keep class com.googlecode.tesseract.android.** { *; }
