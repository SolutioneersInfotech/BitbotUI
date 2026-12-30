import {test} from 'node:test';import assert from 'node:assert/strict';import {standardRoute,recoveryLink} from '../client/src/session/standard-routes.ts';
test('bot-only onboarding can use standard financial pages without research grants or legacy routes',()=>{
 const p=['bot.manage','audit.read'];
 for(const r of ['/','/portfolio','/risk','/profit','/flight-recorder','/Automation-page'])assert.equal(standardRoute(r,p),r);
 for(const r of ['/markets','/strategies'])assert.equal(standardRoute(r,p),r);
 assert.equal(standardRoute('/alpha-lab',p),'research-denied');assert.equal(standardRoute('/expert-picks',p),'picks');
 assert.equal(standardRoute('/markets',['account.read']),'/markets');
 assert.equal(standardRoute('/markets',[]),'/markets');
 assert.equal(standardRoute('/analysis',p),'analysis');assert.equal(standardRoute('/analysis',p,true),'picks-denied');assert.equal(standardRoute('/old-private-route',p),'unavailable');
 assert.equal(standardRoute('/Automation-page',[]),'unavailable');
 assert.equal(standardRoute('/settings',[]),'settings');
 assert.equal(standardRoute('/settings',p),'settings');
 assert.equal(standardRoute('/Automation-page',['research.read']),'unavailable');
 assert.equal(standardRoute('/alpha-lab',['research.read']),'research-denied');
 assert.equal(standardRoute('/analysis',['picks.read','audit.read'],true),'pick-chart');
 assert.equal(standardRoute('/expert-picks',['picks.read']),'picks');
 assert.equal(standardRoute('/analysis',['picks.read'],true),'pick-chart');
 assert.equal(standardRoute('/expert-picks',[]),'picks');
 assert.equal(standardRoute('/expert-picks',['catalog.read']),'picks');
 assert.equal(standardRoute('/analysis',['catalog.read'],true),'picks-denied');
 assert.equal(standardRoute('/expert-picks',['audit.read']),'picks');
});
test('password recovery uses verified hosted portal with no browser credentials or invented provider paths',()=>{
 assert.equal(recoveryLink(),'https://auth.solutioneers.in/portal/forgot-password');
 for(const x of ['http://auth.solutioneers.in','https://evil.invalid','https://auth.solutioneers.in@evil.invalid'])assert.equal(recoveryLink(x),undefined);
});
