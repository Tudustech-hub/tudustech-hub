import fs from 'node:fs';import {lib} from './lib.mjs';
const cfg=JSON.parse(fs.readFileSync('profile.json','utf8')),T=process.env.GH_TOKEN,u=cfg.user;
const H={Accept:'application/vnd.github+json',...(T?{Authorization:'Bearer '+T}:{})};
const get=async p=>{try{const r=await fetch('https://api.github.com'+p,{headers:H});return r.ok?await r.json():null}catch{return null}};
const data=structuredClone(lib.SAMPLE);
const me=await get('/users/'+u);if(me){data.followers=me.followers;data.repoCount=me.public_repos}
if(me&&me.avatar_url){try{const r=await fetch(me.avatar_url+(me.avatar_url.includes('?')?'&':'?')+'s=200');if(r.ok)data.avatar='data:'+(r.headers.get('content-type')||'image/png')+';base64,'+Buffer.from(await r.arrayBuffer()).toString('base64')}catch{}}
const rs=((await get('/users/'+u+'/repos?per_page=100&sort=pushed'))||[]).filter(r=>!r.fork);
if(rs.length){data.stars=rs.reduce((a,r)=>a+r.stargazers_count,0);
data.repos=[...rs].sort((a,b)=>b.stargazers_count-a.stargazers_count).slice(0,3).map(r=>({name:r.name,desc:r.description||'',stars:r.stargazers_count,lang:r.language||''}));
const c={};rs.forEach(r=>{if(r.language)c[r.language]=(c[r.language]||0)+1+r.stargazers_count});
const e=Object.entries(c).sort((a,b)=>b[1]-a[1]),t=e.reduce((a,x)=>a+x[1],0)||1,top=e.slice(0,3).map(x=>({n:x[0],p:Math.round(x[1]/t*100)}));
const rest=100-top.reduce((a,x)=>a+x.p,0);if(top.length){if(rest>0)top.push({n:'Other',p:rest});data.langs=top}}
const q='query($u:String!){user(login:$u){contributionsCollection{contributionCalendar{totalContributions weeks{contributionDays{contributionCount}}}}}}';
const g=T?await fetch('https://api.github.com/graphql',{method:'POST',headers:H,body:JSON.stringify({query:q,variables:{u}})}).then(r=>r.json()).catch(()=>null):null;
const cal=g&&g.data&&g.data.user&&g.data.user.contributionsCollection.contributionCalendar;
if(cal){const d=cal.weeks.flatMap(w=>w.contributionDays);data.commits=cal.totalContributions;let cur=0,best=0,run=0;
for(const x of d){run=x.contributionCount?run+1:0;best=Math.max(best,run)}
for(let i=d.length-1;i>=0;i--){if(d[i].contributionCount)cur++;else if(i<d.length-1)break}
data.streak={cur,best,total:cal.totalContributions}}
if(cfg.repo){const r=await get('/repos/'+cfg.repo),v=await get('/repos/'+cfg.repo+'/releases/latest');
if(r)data.repo={stars:r.stargazers_count,forks:r.forks_count,issues:r.open_issues_count,version:(v&&v.tag_name)||'—'}}
for(const [p,c] of Object.entries(lib.files(cfg,data))){fs.mkdirSync(p.split('/').slice(0,-1).join('/')||'.',{recursive:true});fs.writeFileSync(p,c)}
