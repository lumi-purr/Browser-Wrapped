chrome.action.onClicked.addListener(() => {
  chrome.tabs.create({url:chrome.runtime.getURL('wrapped.html')});
});

importScripts('suffixes.js','site.js','counter.js');

function checkPredictions() {
  // A future alarm or the recap can retry a failed checkpoint.
  VisitCounter.list(true).catch(() => {});
}
function interrupted() {
  VisitCounter.interrupted().catch(() => {});
}
function historyRemoved(info) {
  // Individual URL removals also occur on normal history expiry. They
  // carry no visit dates and must not invalidate year-long predictions.
  if (info.allHistory) interrupted();
}
function listenForClears() {
  const event = chrome.history?.onVisitRemoved;
  if (event && !event.hasListener(historyRemoved)) event.addListener(historyRemoved);
}

chrome.alarms.onAlarm.addListener(event => {
  if (event.name === VisitCounter.alarm) checkPredictions();
});
chrome.runtime.onStartup.addListener(checkPredictions);
chrome.runtime.onInstalled.addListener(checkPredictions);
chrome.permissions.onRemoved.addListener(change => {
  if (change.permissions?.includes('history')) interrupted();
});
chrome.permissions.onAdded.addListener(change => {
  if (!change.permissions?.includes('history')) return;
  listenForClears();
  checkPredictions();
});
listenForClears();
