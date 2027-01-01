// Intentionally narrow scope, no fetch interception, storage or account data.
self.addEventListener("message", event => {
  const client = event.source;
  const {action, owner} = event.data || {};
  if (client?.type !== "window" || new URL(client.url).origin !== self.location.origin ||
      !/^[a-f0-9-]{36}$/.test(owner) || !["test", "notify"].includes(action)) return;
  const port = event.ports[0];
  event.waitUntil(self.registration.showNotification("TradeAstra", {
    body: action === "test" ? "Device alerts are enabled." : "New workspace activity. Open your inbox to review.",
    tag: action === "test" ? "tradeastra-test" : "tradeastra-inbox",
    data: {clientId: client.id, owner}
  }).then(() => port?.postMessage(true), () => port?.postMessage(false)));
});

self.addEventListener("notificationclick", event => {
  event.notification.close();
  const {clientId, owner} = event.notification.data;
  event.waitUntil(self.clients.get(clientId).then(async client => {
    if (client?.type !== "window" || new URL(client.url).origin !== self.location.origin) return;
    client.postMessage({action:"open-inbox", owner});
    await client.focus();
  }));
});
