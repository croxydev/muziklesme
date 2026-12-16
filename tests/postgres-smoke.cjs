const fs = require('node:fs');
const ts = require('typescript');
const Module = require('node:module');
const assert = require('node:assert/strict');
function load(file) {
 const mod = new Module(require('node:path').resolve(file), module);
 mod.filename = require('node:path').resolve(file);
 mod.paths = module.paths;
 const original = mod.require.bind(mod);
 mod.require = name => name === './postgres' ? load('src/lib/postgres.ts') : original(name);
 mod._compile(ts.transpileModule(fs.readFileSync(file,'utf8'), {compilerOptions:{module:ts.ModuleKind.CommonJS,esModuleInterop:true}}).outputText, mod.filename);
 return mod.exports;
}
(async()=>{
 const {postgresChat: chat}=load('src/lib/postgres-chat.ts');
 const a=crypto.randomUUID(), b=crypto.randomUUID();
 const profile={gender:'male',seeking:'all',same:false,history:[],genres:[],artist:'Test',pub:'test'};
 try {
 assert.equal((await chat(a,'join',profile)).status,'waiting');
 const matched=await chat(b,'join',profile);
 assert.equal(matched.status,'matched');
 assert.equal((await chat(a,'poll',{})).room,matched.room);
 await chat(a,'send',{iv:'test-iv',data:'ciphertext',throttle:'message'});
 const received=await chat(b,'poll',{});
 assert.equal(received.messages[0].sender,a);
 assert.equal(received.messages[0].data,'ciphertext');
 assert.equal((await chat(b,'poll',{},received.cursor)).messages.length,0);
 await assert.rejects(chat(a,'send',{iv:'x',data:'x',throttle:'message'}));
 await chat(a,'end',{});
 assert.equal((await chat(b,'poll',{})).status,'ended');
 } finally {await chat(a,'end',{});await chat(b,'end',{});await global.anonifyPgPool.end();}
})().catch(e=>{console.error(e.message);process.exitCode=1;});
