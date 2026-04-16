browser.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === 'download' && message.url) {
    console.log("M3U8 Auto Downloader Background: Requesting local server to download", message.url);
    
    // 將網址與標題發送到本地端的 Python 伺服器
    fetch("http://127.0.0.1:5000/download", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        url: message.url,
        title: message.title || "Video"
      })
    })
    .then(res => res.json())
    .then(data => {
      console.log("Local Server responded:", data);
    })
    .catch(err => {
      console.error("Error communicating with local server:", err);
    });
  }
});
