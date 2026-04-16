function sendMessageToContentScript(action, options = {}) {
  browser.tabs.query({active: true, currentWindow: true})
    .then((tabs) => {
      if (tabs.length > 0) {
        browser.tabs.sendMessage(tabs[0].id, {
          action: action,
          ...options
        })
        .catch(error => console.error("Error sending message to content script:", error));
      }
    });
}

document.getElementById('btn-download-only').addEventListener('click', () => {
  sendMessageToContentScript('manualDownload');
  window.close();
});

document.getElementById('btn-download-and-schedule').addEventListener('click', () => {
  const limitInput = document.getElementById('input-limit').value;
  const limit = parseInt(limitInput, 10);
  
  sendMessageToContentScript('startLooping', { 
    limitEp: isNaN(limit) ? null : limit 
  });
  window.close();
});

document.getElementById('btn-stop-loop').addEventListener('click', () => {
  sendMessageToContentScript('stopLooping');
  window.close();
});

// 紀錄使用者上次輸入的集數上限，不用每次都重打
browser.storage.local.get('lastEpLimit').then(res => {
  if (res.lastEpLimit) {
    document.getElementById('input-limit').value = res.lastEpLimit;
  }
});

document.getElementById('input-limit').addEventListener('change', (e) => {
  browser.storage.local.set({ lastEpLimit: e.target.value });
});
