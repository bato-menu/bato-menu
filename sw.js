self.addEventListener('install',e=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(clients.claim()));
self.addEventListener('push',e=>{
  let data={title:'باتو BATO 🥔',body:'عرض جديد من باتو!'};
  try{data=Object.assign(data,e.data.json());}catch(_){}
  e.waitUntil(self.registration.showNotification(data.title,{body:data.body,icon:'https://bato-menu.github.io/bato-menu/icon-192.png'}));
});
self.addEventListener('notificationclick',e=>{
  e.notification.close();
  e.waitUntil(clients.openWindow('https://bato-menu.github.io/bato-menu/order.html'));
});
