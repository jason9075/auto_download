// 儲存計時器ID以便清除
let timerId = null;

function performDownload() {
    const iframe = document.getElementById('fed-play-iframe');
    if (iframe) {
        const dataPlayUrl = iframe.getAttribute('data-play');
        if (dataPlayUrl) {
            console.log("M3U8 Auto Downloader: 發送下載請求 ->", dataPlayUrl);
            // 傳送給 background.js 執行下載
            browser.runtime.sendMessage({ 
              action: 'download', 
              url: dataPlayUrl,
              title: document.title
            });
            return true;
        }
    }
    return false;
}

function scheduleNextEpisode(limitEp) {
    if (timerId) {
        clearTimeout(timerId);
    }
    
    // 分析看當前是哪一集
    // e.g. https://vv.god-ys.com/vodplay/31935-1-1.html
    const match = window.location.href.match(/(.*?\/vodplay\/\d+-\d+-)(\d+)(\.html.*)/);
    if (!match) {
        console.warn("無法分析目前網址以跳轉下一集。");
        return;
    }
    
    const prefix = match[1];
    const currentEp = parseInt(match[2], 10);
    const suffix = match[3];

    // 檢查是否已經達到使用者目標集數
    if (limitEp !== null && currentEp >= limitEp) {
        console.log(`目前集數 ${currentEp} 已達設定上限 ${limitEp}，不再往下跳轉。`);
        // 取消連續抓取的狀態
        sessionStorage.removeItem('m3u8_auto_loop');
        sessionStorage.removeItem('m3u8_auto_limit');
        alert(`集數 ${currentEp} 已送出下載，且目前達到您設定的最後一集，自動保護機制已中斷後續跳轉！`);
        return;
    }

    const nextEpUrl = `${prefix}${currentEp + 1}${suffix}`;
    const delay = 8 * 60 * 1000;
    
    console.log(`倒數 8 分鐘後將跳轉至: ${nextEpUrl}`);
    
    timerId = setTimeout(() => {
        console.log("時間到，準備跳去下一頁繼續迴圈...");
        window.location.href = nextEpUrl;
    }, delay);
}

// ============== 監聽來自 Popup 的指令 ==============
browser.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === 'manualDownload') {
      const ok = performDownload();
      if (ok) alert("已發送本次下載請求。");
      else alert("錯誤：找不到影片的 M3U8 連結");
  } 
  else if (message.action === 'startLooping') {
      // 在 SessionStorage 中打勾旗標，這樣等一下換頁的時候擴充功能才知道要繼續自動跑
      sessionStorage.setItem('m3u8_auto_loop', 'true');
      if (message.limitEp !== null) {
          sessionStorage.setItem('m3u8_auto_limit', message.limitEp.toString());
      } else {
          sessionStorage.removeItem('m3u8_auto_limit');
      }
      
      const ok = performDownload();
      if (ok) {
          alert(`開始循環作業！已送出現在這集的下載，將在 8 分鐘後換集。\n（若有設極限它會自己停！）`);
          scheduleNextEpisode(message.limitEp !== undefined ? message.limitEp : null);
      } else {
          sessionStorage.removeItem('m3u8_auto_loop');
          alert("錯誤：因為找不到 M3U8，所以無法開始這場循環");
      }
  }
  else if (message.action === 'stopLooping') {
      sessionStorage.removeItem('m3u8_auto_loop');
      sessionStorage.removeItem('m3u8_auto_limit');
      if (timerId) clearTimeout(timerId);
      alert("已徹底停止自動跳轉功能。");
  }
});

// ============== 網頁一戴入完成後：判斷是否仍處於自動化跳轉迴圈 ==============
setTimeout(() => {
    if (sessionStorage.getItem('m3u8_auto_loop') === 'true') {
        console.log("偵測到您正在進行「自動跳集循環」！");
        
        let limitEp = null;
        const savedLimit = sessionStorage.getItem('m3u8_auto_limit');
        if (savedLimit) {
            limitEp = parseInt(savedLimit, 10);
        }
        
        // 進入新的一頁後，馬上幫它按下載鍵，並設定下一次 8 分鐘的跳轉
        const ok = performDownload();
        if (ok) {
            scheduleNextEpisode(limitEp);
        } else {
            console.warn("在自動跳頁之後抓不到影片，迴圈意外休止...");
            sessionStorage.removeItem('m3u8_auto_loop');
        }
    } else {
        console.log("目前為待命中，請透過擴充功能按鈕呼叫指令。");
    }
}, 3000); // 確保影片 iframe 的 DOM 元件先長完
