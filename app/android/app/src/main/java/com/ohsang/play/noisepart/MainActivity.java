package com.ohsang.play.noisepart;

import android.os.Bundle;
import android.webkit.WebSettings;
import androidx.activity.EdgeToEdge;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        // 휴대폰의 큰 글씨 설정을 따르되, 한 화면에 다 들어와야 하는 게임이라 110%까지만 키운다
        WebSettings settings = getBridge().getWebView().getSettings();
        settings.setTextZoom(Math.min(settings.getTextZoom(), 110));
        EdgeToEdge.enable(this);
    }
}
