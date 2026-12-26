const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const crypto=require('node:crypto');
const {createServer}=require('../server');
const role='\u5065\u5eb7\u5b89\u5168\u7ba1\u7406\u5458';
function makeUser(id,account,userRole){const salt=crypto.randomBytes(16).toString('hex');return{id,account,name:account,role:userRole,salt,passwordHash:crypto.scryptSync('TestPassword123!',salt,64).toString('hex'),createdAt:'2026-11-17T00:00:00.000Z',phone:'private phone'}}
test('admin overview is role protected and exposes safe account login data and public posts',async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'huayuxing-admin-'));
 const usersFile=path.join(dir,'users.json'),communityFile=path.join(dir,'community.json');
 fs.writeFileSync(usersFile,JSON.stringify([makeUser('u1','member_one','普通用户'),makeUser('a1','site_admin',role)]));
 fs.writeFileSync(communityFile,JSON.stringify([{id:'p1',date:'2026-11-17',title:'An open dream',text:'A public shared text',image:'',tags:['sky'],author:'Dreamer A1B2C3',topic:'Warm dream',likes:['u1'],comments:[{id:'c1',text:'hello'}],owner:'u1'}]));
 const server=createServer({mysql:false,usersFile,communityFile,dataDir:path.join(dir,'health'),consultDir:path.join(dir,'consult'),dreamDir:path.join(dir,'dream'),testsDir:path.join(dir,'tests')});
 await server.ready;await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const base='http://127.0.0.1:'+server.address().port;
 async function login(account,mode){const response=await fetch(base+'/api/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({account,password:'TestPassword123!',mode})});assert.equal(response.status,200);return response.headers.get('set-cookie').split(';')[0]}
 try{
  const adminPage=await fetch(base+'/admin/');assert.equal(adminPage.status,200);assert.match(await adminPage.text(),/账号登录/);
  assert.equal((await fetch(base+'/api/admin/overview')).status,401);
  const memberCookie=await login('member_one','user');
  assert.equal((await fetch(base+'/api/admin/overview',{headers:{Cookie:memberCookie}})).status,403);
  const adminCookie=await login('site_admin','admin');
  const response=await fetch(base+'/api/admin/overview',{headers:{Cookie:adminCookie}});assert.equal(response.status,200);
  const data=await response.json();assert.equal(data.accounts.length,1);assert.equal(data.accounts[0].account,'member_one');assert.equal(data.accounts[0].loginCount,1);assert.ok(data.accounts[0].lastLoginAt);assert.equal(data.accounts[0].phone,undefined);assert.equal(data.accounts[0].passwordHash,undefined);assert.equal(data.accounts[0].salt,undefined);
  assert.equal(data.posts.length,1);assert.equal(data.posts[0].title,'An open dream');assert.equal(data.posts[0].likeCount,1);assert.equal(data.posts[0].commentCount,1);assert.equal(data.posts[0].owner,undefined);assert.equal(data.posts[0].likes,undefined);
  const stored=JSON.parse(fs.readFileSync(usersFile,'utf8'));assert.equal(stored.find(x=>x.id==='u1').loginCount,1);
 }finally{await new Promise(resolve=>server.close(resolve));fs.rmSync(dir,{recursive:true,force:true})}
});
