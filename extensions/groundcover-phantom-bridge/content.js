const ALLOWED_ORIGINS = new Set([
  "https://groundcover-five.vercel.app",
  "http://localhost:3000",
  "http://127.0.0.1:3000",
]);

function injectBridge() {
  if (document.documentElement.dataset.groundcoverPhantomBridge === "1") return;
  document.documentElement.dataset.groundcoverPhantomBridge = "1";

  const script = document.createElement("script");
  script.src = chrome.runtime.getURL("page-bridge.js");
  script.async = false;
  (document.head || document.documentElement).appendChild(script);
}

if (ALLOWED_ORIGINS.has(window.location.origin)) {
  injectBridge();
}

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type !== "GROUNDCOVER_BRIDGE_PING") return;
  sendResponse({ ok: true, version: "1.0.0" });
});
