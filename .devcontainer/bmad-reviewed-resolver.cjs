const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const payloadRoot=process.env.BMAD_REVIEWED_PAYLOAD_ROOT;
const runtimeRoot=process.env.BMAD_REVIEWED_RUNTIME_ROOT;
if(!payloadRoot||!runtimeRoot) throw Error('Reviewed local paths required');
const pins = {
 tea: ['v1.27.2','d99ad29c62697c152e3393351406686d5bcd323c','bmad-method-test-architecture-enterprise'],
 bmb: ['v2.2.2','4a1422274a2acb0fb0ec0511753da6263948f072','bmad-builder'],
 cis: ['v0.3.2','97298b22fee1c7e482710d3a8414adb5cfccccd9','bmad-module-creative-intelligence-suite']
};
const inventoryBytes=fs.readFileSync(path.join(payloadRoot,'offline-payload-sha256.json'));
if(crypto.createHash('sha256').update(inventoryBytes).digest('hex')!=='a534f767d9818a7b033bd893df598e06eca19b4394822da71fe7b24d6d44682e') throw Error('Unapproved inventory');
const inventory=JSON.parse(inventoryBytes);
if(Object.keys(inventory).sort().join(',')!=='bmb,cis,infra,tea') throw Error('Unapproved module set');
for(const [code,files] of Object.entries(inventory)) {
 const root=path.join(payloadRoot,code);
 for(const [rel,hash] of Object.entries(files)) if(path.isAbsolute(rel)||rel.split('/').some(part=>part==='..'||part==='.'||!part)||!/^[a-f0-9]{64}$/.test(hash)) throw Error('Invalid inventory entry');
 const actual=[];
 function walk(dir) { for(const ent of fs.readdirSync(dir,{withFileTypes:true})) {
  const p=path.join(dir,ent.name); if(ent.isSymbolicLink()) throw Error('Symlink rejected');
  if(ent.isDirectory()) walk(p); else if(ent.isFile()) actual.push(path.relative(root,p)); else throw Error('Special file rejected');
 }}
 walk(root);
 if(JSON.stringify(actual.sort())!==JSON.stringify(Object.keys(files).sort())) throw Error('Payload file set mismatch: '+code);
 for(const [rel,hash] of Object.entries(files)) if(crypto.createHash('sha256').update(fs.readFileSync(path.join(root,rel))).digest('hex')!==hash) throw Error('Payload hash mismatch: '+code+'/'+rel);
}
// Bind the installer's supported config/agent source lookup to verified payloads.
process.env.BMAD_EXTERNAL_MODULES_CACHE = payloadRoot;
const {ExternalModuleManager}=require(path.join(runtimeRoot,'tools/installer/modules/external-manager.js'));
ExternalModuleManager.prototype.cloneExternalModule=async function(code, options={}) {
 const pin=pins[code]; if(!pin) throw Error('Unapproved external module: '+code);
 const [version,sha,repo]=pin;
 console.error('Reviewed local resolution:', code, JSON.stringify(Object.fromEntries(['ref','version','pin','tag','channel'].filter(k=>options[k]).map(k=>[k,options[k]]))));
 for(const key of ['ref','version','pin','tag']) if(options[key] && options[key]!==version && options[key]!==sha) throw Error('Conflicting approved version: '+key);
 if(options.channel && !['stable','pinned'].includes(options.channel)) throw Error('Unapproved channel');
 const plan=options.channelOptions||{};
 const requestedPin=plan.pins instanceof Map ? plan.pins.get(code) : plan.pins?.[code];
 if(requestedPin && requestedPin!==version && requestedPin!==sha) throw Error('Conflicting explicit module pin');
 if(plan.global==='next'||(plan.nextSet instanceof Set && plan.nextSet.has(code))) throw Error('Unapproved next channel');
 ExternalModuleManager._resolutions.set(code,{channel:'stable',version,ref:version,sha,repoUrl:'https://github.com/bmad-code-org/'+repo,planSource:'reviewed-local-payload'});
 return path.join(payloadRoot,code);
};
