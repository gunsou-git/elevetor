package io.github.gunsougit.elevetor;

import android.app.Activity;
import android.util.Log;
import com.google.android.libraries.ads.mobile.sdk.MobileAds;
import com.google.android.libraries.ads.mobile.sdk.common.AdLoadCallback;
import com.google.android.libraries.ads.mobile.sdk.common.AdRequest;
import com.google.android.libraries.ads.mobile.sdk.common.FullScreenContentError;
import com.google.android.libraries.ads.mobile.sdk.common.LoadAdError;
import com.google.android.libraries.ads.mobile.sdk.initialization.InitializationConfig;
import com.google.android.libraries.ads.mobile.sdk.rewarded.RewardedAd;
import com.google.android.libraries.ads.mobile.sdk.rewarded.RewardedAdEventCallback;
import com.google.android.ump.ConsentInformation;
import com.google.android.ump.ConsentRequestParameters;
import com.google.android.ump.UserMessagingPlatform;

/** 「言い直し」のリワード広告。広告が使えなくてもゲームは止めない。 */
class Ads {
    interface Listener {
        void onReady();
        void onResult(boolean earned);
    }

    private static final String TAG = "Ads";
    private static final long RETRY_MS = 60_000;
    private final Activity activity;
    private final Listener listener;
    private final ConsentInformation consent;
    private boolean started, loading, earned;
    private volatile RewardedAd ad;

    Ads(Activity activity, Listener listener) {
        this.activity = activity;
        this.listener = listener;
        consent = UserMessagingPlatform.getConsentInformation(activity);
    }

    /** 同意が必要な地域では先に確認画面を出し、許可された範囲で広告を読み込む。 */
    void start() {
        consent.requestConsentInfoUpdate(activity, new ConsentRequestParameters.Builder().build(),
            () -> UserMessagingPlatform.loadAndShowConsentFormIfRequired(activity, e -> {
                if (e != null) Log.w(TAG, "consent form: " + e.getMessage());
                init();
            }),
            e -> { Log.w(TAG, "consent: " + e.getMessage()); init(); });
        init(); // 前回までに同意が済んでいれば、確認を待たずに始める
    }

    private void init() {
        if (started || !consent.canRequestAds()) return;
        started = true;
        new Thread(() -> {
            MobileAds.initialize(activity, new InitializationConfig.Builder(BuildConfig.AD_APP).build(), s -> { });
            ui(this::load);
        }).start();
    }

    private void load() {
        if (loading || ad != null || activity.isDestroyed()) return;
        loading = true;
        RewardedAd.load(new AdRequest.Builder(BuildConfig.AD_RETRY).build(), new AdLoadCallback<RewardedAd>() {
            @Override public void onAdLoaded(RewardedAd loaded) {
                ui(() -> { loading = false; ad = loaded; Log.i(TAG, "rewarded loaded"); listener.onReady(); });
            }
            @Override public void onAdFailedToLoad(LoadAdError e) {
                Log.w(TAG, "rewarded failed: " + e.getMessage());
                ui(() -> { loading = false; activity.getWindow().getDecorView().postDelayed(Ads.this::load, RETRY_MS); });
            }
        });
    }

    boolean ready() { return ad != null; }

    void show() {
        RewardedAd now = ad;
        if (now == null) { listener.onResult(false); return; }
        ad = null;
        earned = false;
        now.setAdEventCallback(new RewardedAdEventCallback() {
            @Override public void onAdDismissedFullScreenContent() { ui(() -> finish()); }
            @Override public void onAdFailedToShowFullScreenContent(FullScreenContentError e) {
                Log.w(TAG, "show failed: " + e.getMessage());
                ui(() -> finish());
            }
        });
        now.show(activity, reward -> ui(() -> earned = true));
    }

    private void finish() { listener.onResult(earned); load(); }

    boolean privacyOptionsRequired() {
        return consent.getPrivacyOptionsRequirementStatus() == ConsentInformation.PrivacyOptionsRequirementStatus.REQUIRED;
    }
    void privacyOptions() { UserMessagingPlatform.showPrivacyOptionsForm(activity, e -> init()); }

    private void ui(Runnable r) { activity.runOnUiThread(r); }
}
