const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const elements = new Map();
const el = id => {
  if(!elements.has(id)) elements.set(id, {hidden:false, style:{}, textContent:'', classList:{remove(){}}, querySelectorAll(){return [];}});
  return elements.get(id);
};
let reads=[], writes=[], loaded=0, signedOut=0, allow=false, failRead=false, failWrite=false;
const user={uid:'owner',email:'owner@example.test',getIdTokenResult:async()=>({claims:{firebase:{sign_in_provider:'google.com'}}})};
const auth={currentUser:user,signOut:async()=>{signedOut++;}};
const db={ref:path=>({once:async()=>{reads.push(path); if(failRead) throw Error('denied'); return {val:()=>allow};},set:async value=>{writes.push({path,value}); if(failWrite) throw Error('denied');}})};
const context=vm.createContext({
  console:{log(){},warn(){}}, document:{getElementById:el,querySelectorAll:()=>[]},
  localStorage:{removeItem(){},getItem(){return null;},setItem(){}},
  REMOTE_STORAGE:{auth,db,enabled:true,rootPath:'studio_g'},
  firebase:{auth:()=>auth}, alunas:[],pagamentos:[],gastos:[],presencas:{},state:{screen:'home'},
  loadRemoteState:async()=>{loaded++;},goScreen(){},alert(){},
});
vm.runInContext(fs.readFileSync('auth.js','utf8'),context);
const app=fs.readFileSync('app.js','utf8');
vm.runInContext(app.slice(app.indexOf('async function remoteSave'),app.indexOf('async function remoteLoad')),context);
(async()=>{
  await context.openAuthorizedSession(user);
  assert.equal(loaded,0,'unapproved account must not load studio data');
  assert.equal(el('app').hidden,true);
  await assert.rejects(context.remoteSave('sg_alunas',[]));
  allow=true;
  await context.openAuthorizedSession(user);
  assert.equal(loaded,1);
  assert.equal(el('app').hidden,false);
  await context.remoteSave('sg_alunas',[]);
  assert.equal(writes[0].path,'studio_g/sg_alunas');
  failWrite=true;
  context.save('sg_alunas',[]);
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(el('app').hidden,true,'failed write must block further editing');
  failRead=true;
  await context.openAuthorizedSession(user);
  assert.equal(loaded,1,'failed permission check must not read studio data');
  assert.equal(el('app').hidden,true);
  await context.logout();
  assert.equal(signedOut,1);
  assert.equal(context.alunas.length,0);
  const rules=JSON.parse(fs.readFileSync('database.rules.json','utf8')).rules;
  assert.equal(rules['.read'],false);
  assert.equal(rules['.write'],false);
  assert.equal(rules.studio_g_access.$uid['.write'],false);
  for(const path of ['sg_alunas','sg_pags','sg_gastos','sg_presencas']){
    assert.ok(rules.studio_g[path]['.read'].includes('studio_g_access'));
    assert.ok(rules.studio_g[path]['.write'].includes('google.com'));
  }
  console.log('Passed: unauthorized account, authorized account, write guard, write failure, read failure, logout, rule structure.');
})().catch(error=>{console.error(error);process.exitCode=1;});

