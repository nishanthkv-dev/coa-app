# ProGuard / R8 rules for COA Exam DoTE Prep (Play Store Release Build)
-keepattributes *Annotation*,Signature,SourceFile,LineNumberTable
-keepattributes EnclosingMethod,InnerClasses

# App classes (Boot quiet-hours receiver & MainActivity)
-keep class com.typingthalaiva.coaprep.** { *; }

# Capacitor Core & Plugins
-keep class com.getcapacitor.** { *; }
-keep @com.getcapacitor.annotation.CapacitorPlugin class * { *; }
-keepclassmembers class * {
    @com.getcapacitor.PluginMethod public *;
    @android.webkit.JavascriptInterface <methods>;
}
-keep class com.capacitorjs.plugins.** { *; }
-keep class io.capawesome.capacitorjs.plugins.firebase.authentication.** { *; }

# Firebase Auth, Google Play Services & Credential Manager
-keep class com.google.firebase.** { *; }
-keep class com.google.android.gms.auth.** { *; }
-keep class androidx.credentials.** { *; }
-keep class com.google.android.libraries.identity.googleid.** { *; }
-dontwarn com.google.errorprone.annotations.**
-dontwarn javax.annotation.**
-dontwarn kotlin.**
