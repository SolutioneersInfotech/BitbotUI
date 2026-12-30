import test from 'node:test';
import assert from 'node:assert/strict';
import {guideKey,guideSteps,guideProgress,rememberGuideProgress,parseGuideSetup,rememberGuideDismissal,shouldShowGuide} from '../client/src/session/onboarding-guide-model.ts';

function memory(){
  const values=new Map();
  return {getItem:key=>values.get(key)??null,setItem:(key,value)=>values.set(key,value)};
}

test('temporary skip applies only to the current browser tab and scope',()=>{
  const local=memory(),tab=memory(),newTab=memory();
  const key=guideKey('user-a','tenant-a');
  assert.equal(shouldShowGuide(key,local,tab),true);
  rememberGuideDismissal(key,false,local,tab);
  assert.equal(shouldShowGuide(key,local,tab),false);
  assert.equal(shouldShowGuide(key,local,newTab),true);
  assert.equal(shouldShowGuide(guideKey('user-b','tenant-a'),local,tab),true);
});
test('completed or opted-out guide is persistently hidden only for that user and workspace',()=>{
  const local=memory(),key=guideKey('user-a','tenant-a');
  rememberGuideDismissal(key,true,local,memory());
  assert.equal(shouldShowGuide(key,local,memory()),false);
  assert.equal(shouldShowGuide(guideKey('user-a','tenant-b'),local,memory()),true);
  assert.equal(shouldShowGuide(guideKey('user-b','tenant-a'),local,memory()),true);
});
test('storage restrictions do not block the workspace',()=>{
  const blocked={getItem(){throw Error('blocked')},setItem(){throw Error('blocked')}};
  const key=guideKey('a','b');
  assert.equal(shouldShowGuide(key,blocked,blocked),true);
  assert.doesNotThrow(()=>rememberGuideDismissal(key,true,blocked,blocked));
  assert.doesNotThrow(()=>rememberGuideProgress(key,"broker",blocked));
  assert.equal(guideProgress(key,blocked),undefined);
});
test('guide only navigates to existing eligible views and never starts execution',()=>{
  const basic=guideSteps(['account.read']);
  assert.equal(basic.length,5);
  assert.deepEqual(basic[1].links.map(l=>l.path),['/integrations']);
  assert.ok(basic[0].links.some(l=>l.path==='/settings'));
  assert.ok(basic[1].summary.includes('do not need to connect'));
  assert.deepEqual(basic[3].links,[]);
  assert.ok(!basic.flatMap(s=>s.links).some(l=>l.path==='/expert-picks'));
  const full=guideSteps(['account.read','research.read','research.run','bot.manage','audit.read','picks.read']);
  assert.ok(full[1].links.some(l=>l.path==='/integrations?setup=paper'));
  assert.ok(full[1].links.some(l=>l.path==='/integrations?setup=delta-testnet'));
  assert.ok(full[3].links.some(l=>l.path==='/Automation-page'));
  assert.ok(full[2].links.some(l=>l.path==='/alpha-lab'));
  assert.ok(full[2].links.some(l=>l.path==='/expert-picks'));
  assert.ok(full.flatMap(s=>s.links).every(l=>l.path.startsWith('/')&&!l.path.startsWith('/api/')));
});

test('paused guide progress is scoped to the current member/workspace and browser tab',()=>{
  const tab=memory(),newTab=memory(),key=guideKey("member","workspace");
  assert.equal(guideProgress(key,tab),undefined);
  rememberGuideProgress(key,"broker",tab);
  assert.equal(guideProgress(key,tab),"broker");
  assert.equal(guideProgress(key,newTab),undefined);
  assert.equal(guideProgress(guideKey("other","workspace"),tab),undefined);
  assert.equal(guideProgress(guideKey("member","other"),tab),undefined);
  rememberGuideProgress(key,undefined,tab);
  assert.equal(guideProgress(key,tab),undefined);
  rememberGuideProgress(key,"fake",tab);
  assert.equal(guideProgress(key,tab),undefined);
  assert.equal(parseGuideSetup("paper"),"paper");
  assert.equal(parseGuideSetup("delta-testnet"),"delta-testnet");
  for(const bad of [null,"LIVE","https://evil.invalid","paper%20","credential"])assert.equal(parseGuideSetup(bad),undefined);
});
