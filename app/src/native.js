// 휴대폰 기능을 window.choirNative로 내놓는다. 브라우저에서는 없는 것처럼 둔다
import {Capacitor} from "@capacitor/core";
import {App} from "@capacitor/app";
import {Preferences} from "@capacitor/preferences";
import {SocialLogin} from "@capgo/capacitor-social-login";
if (Capacitor.isNativePlatform()){
  const platform = Capacitor.getPlatform();
  let ready;
  window.choirNative = {
    platform,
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
