chrome.runtime.onInstalled.addListener(() => {
  console.info("[GroundCover Phantom Bridge] installed");
});

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type === "GROUNDCOVER_BRIDGE_PING") {
    sendResponse({ ok: true, version: "1.0.0" });
    return true;
  }
  return false;
});
