// 휴대폰 기능을 window.choirNative로 내놓는다. 브라우저에서는 없는 것처럼 둔다
import {Capacitor} from "@capacitor/core";
import {App} from "@capacitor/app";
import {Preferences} from "@capacitor/preferences";
import {SocialLogin} from "@capgo/capacitor-social-login";
import {AdMob} from "@capacitor-community/admob";
if (Capacitor.isNativePlatform()){
  const platform = Capacitor.getPlatform();
  let ready;
  const unit = (typeof ADS === "undefined" ? {} : ADS)[platform];          // build.mjs가 넣는다
  const ads = unit && {
    // 13살부터 쓰는 앱이라 맞춤형이 아닌 광고(npa)와 전체·보호자 지도 등급만 받는다. 그래서 추적 허용도 묻지 않는다
    async start({size, fail}){
      await AdMob.addListener("bannerAdSizeChanged", s => size(s && s.height || 0));
      await AdMob.addListener("bannerAdFailedToLoad", e => { console.warn("배너", JSON.stringify(e)); this.broken = true; fail(); });
      await AdMob.addListener("bannerAdLoaded", () => { this.loaded = true; if (!this.want) AdMob.hideBanner(); });   // 받는 동안 다른 화면으로 갔으면 다시 숨긴다
      await AdMob.initialize({initializeForTesting:unit.testing, maxAdContentRating:"ParentalGuidance"});
      await AdMob.setApplicationMuted({muted:true}).catch(() => {});       // 노래 위로 광고 소리가 나지 않게
    },
    made:false, broken:false, loaded:false, want:false,
    async show(){          // 첫 화면과 목록이 같은 배너를 이어서 쓴다
      this.want = true;
      if (this.made && !this.broken) return platform === "ios" && !this.loaded ? undefined : AdMob.resumeBanner();   // 아이폰은 받기 전에는 배너가 화면에 없다. 받으면 저절로 뜬다
      if (this.made) await AdMob.removeBanner();
      this.made = true; this.broken = false; this.loaded = false;
      await AdMob.showBanner({adId:unit.banner, adSize:"ADAPTIVE_BANNER", position:"BOTTOM_CENTER", margin:0, isTesting:unit.testing, npa:true});
    },
    hide(){ this.want = false; return AdMob.hideBanner(); }
  };
  window.choirNative = {
    platform, ads,
    store:{get:async k => (await Preferences.get({key:k})).value, set:(key, value) => Preferences.set({key, value})},
    onActive:fn => { App.addListener("pause", () => fn(false)); App.addListener("resume", () => fn(true)); },
    onBack:fn => App.addListener("backButton", fn), exit:() => App.exitApp(),
    async login(provider, conf){
      ready ||= SocialLogin.initialize({
        ...(conf.googleWeb ? {google:{webClientId:conf.googleWeb, iOSClientId:conf.googleIos || undefined, mode:"online"}} : {}),
        ...(platform === "ios" ? {apple:{clientId:"com.ohsang.play.noisepart"}} : {})});
      try { await ready; } catch(e){ ready = null; throw e; }
      const {result} = await SocialLogin.login({provider, options:{}});
      return {token:result.idToken, code:provider === "apple" ? result.authorizationCode || result.accessToken?.token : undefined};
    }
  };
}
