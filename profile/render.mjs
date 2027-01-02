import fs from 'node:fs/promises';
import sharp from 'sharp';
import { fileURLToPath } from 'node:url';
const root = new URL('./', import.meta.url);
const cfg = JSON.parse(await fs.readFile(new URL('config.json', root),'utf8'));
let data;
try { data = JSON.parse(await fs.readFile(new URL('data/github.json',root),'utf8')); }
catch { data = {username:cfg.username,publicRepos:0,stars:0,followers:0,languages:[],repos:[],contributions:null}; }
const out = new URL('cards/',root); await fs.mkdir(out,{recursive:true});
const accent=cfg.accent||'#ef4444', dark='#101014', light='#fff8f5';
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const anim=`<style>@keyframes pop{0%,8%{opacity:0;transform:scale(.35)}18%,78%{opacity:1;transform:scale(1)}90%,100%{opacity:0;transform:scale(.35)}} .sq{transform-box:fill-box;transform-origin:center;animation:pop 12s ease-in-out infinite} @media(prefers-reduced-motion:reduce){.sq{animation:none;opacity:1;transform:none}}</style>`;
function svg(w,h,body,bg=dark){return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${anim}<rect width="100%" height="100%" rx="22" fill="${bg}"/>${body}</svg>`}
function squares(x,y,cols,rows,size,gap,seed=0){let s='';for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){const v=(r*17+c*31+seed*13)%11,op=[.12,.22,.35,.5,.7,.9][v%6];s+=`<rect class="sq" style="animation-delay:${((r*cols+c)%80)*.035}s" x="${x+c*(size+gap)}" y="${y+r*(size+gap)}" width="${size}" height="${size}" rx="2" fill="${accent}" opacity="${op}"/>`;}return s;}
function text(x,y,t,size=18,fill='#f5f5f5',weight=500){return `<text x="${x}" y="${y}" font-family="Inter,Arial,sans-serif" font-size="${size}" font-weight="${weight}" fill="${fill}">${esc(t)}</text>`;}
// Header: pixel portrait generated from supplied avatar + square-letter name.
const avatar=await sharp(fileURLToPath(new URL('avatar.webp',root))).resize(40,40,{fit:'cover'}).greyscale().raw().toBuffer({resolveWithObject:true});
let face='';for(let y=0;y<40;y++)for(let x=0;x<40;x++){const v=avatar.data[y*avatar.info.width+x];const op=Math.max(.12,1-v/255);face+=`<rect x="${30+x*7}" y="${35+y*7}" width="5.5" height="5.5" rx="1" fill="${accent}" opacity="${op.toFixed(2)}"/>`;}
const font={S:['11111','10000','11111','00001','11111'],O:['11111','10001','10001','10001','11111'],H:['10001','10001','11111','10001','10001'],A:['01110','10001','11111','10001','10001'],M:['10001','11011','10101','10001','10001']};
let letters='';[...cfg.name.toUpperCase().slice(0,8)].forEach((ch,i)=>{const rows=font[ch]||font.O;rows.forEach((row,r)=>[...row].forEach((bit,c)=>{if(bit==='1')letters+=`<rect class="sq" style="animation-delay:${(i*25+r*5+c)*.025}s" x="${340+i*48+c*8}" y="${95+r*8}" width="6.5" height="6.5" rx="1" fill="${accent}"/>`;}));});
await fs.writeFile(new URL('header.svg',out),svg(1280,360,face+letters+text(340,165,cfg.role,22,'#f5f5f5',600)+text(340,205,cfg.location,16,'#aaa')+text(30,345,'GITHUB PROFILE  /  CONTRIBUTION-SQUARE EDITION',12,'#888')));
// About card.
let about=text(28,42,'$ git log --oneline',19,accent,700);cfg.bio.forEach((line,i)=>{about+=`<path d="M38 ${76+i*43} V${105+i*43}" stroke="${accent}" stroke-width="2"/>`;about+=`<rect x="32" y="${70+i*43}" width="12" height="12" rx="2" fill="${accent}"/>`;about+=text(65,84+i*43,line,17,'#e8e8e8');});
await fs.writeFile(new URL('about.svg',out),svg(1280,260,about));
// Stack card - factual technologies used/listed in the profile configuration.
let stack=text(28,40,'STACK  /  TECHNOLOGIES',17,accent,700);cfg.stack.slice(0,12).forEach((t,i)=>{const x=28+(i%6)*205,y=70+Math.floor(i/6)*88;stack+=`<rect x="${x}" y="${y}" width="185" height="68" rx="12" fill="#1d1d24" stroke="#393943"/>`;stack+=squares(x+12,y+15,3,3,7,3,i);stack+=text(x+58,y+41,t,16,'#f5f5f5',600);});
await fs.writeFile(new URL('stack.svg',out),svg(1280,270,stack));
// Stats.
const statItems=[['PUBLIC REPOS',data.publicRepos??0],['STARS',data.stars??0],['FOLLOWERS',data.followers??0],['FOLLOWING',data.following??0],['COMMITS',data.contributions?.totalCommitContributions??'—'],['PULL REQUESTS',data.contributions?.totalPullRequestContributions??'—']];
let stats=text(28,42,'GITHUB  /  LIVE PUBLIC DATA',17,accent,700);statItems.forEach(([label,val],i)=>{const x=28+(i%3)*410,y=70+Math.floor(i/3)*115;stats+=`<rect x="${x}" y="${y}" width="380" height="92" rx="12" fill="#1d1d24"/>`;stats+=squares(x+18,y+18,5,4,8,4,i);stats+=text(x+90,y+42,String(val),28,'#fff',700)+text(x+90,y+67,label,12,'#aaa',600);});
await fs.writeFile(new URL('stats.svg',out),svg(1280,300,stats));
// Languages: percentages derived from public non-fork repositories.
let lang=text(28,40,'LANGUAGES  /  PUBLIC REPOSITORIES',17,accent,700);const langs=data.languages||[];if(langs.length){langs.slice(0,8).forEach((l,i)=>{const x=28+(i%2)*610,y=68+Math.floor(i/2)*56;lang+=text(x,y+17,l.name,14,'#eee',600);lang+=`<rect x="${x+145}" y="${y}" width="390" height="16" rx="8" fill="#292932"/><rect x="${x+145}" y="${y}" width="${Math.max(3,390*l.percent/100)}" height="16" rx="8" fill="${accent}"/>`;lang+=text(x+550,y+14,`${l.percent}%`,13,'#aaa');});}else lang+=text(28,100,'Language data will appear after the first successful fetch.',15,'#aaa');
await fs.writeFile(new URL('languages.svg',out),svg(1280,320,lang));
// Streak / calendar (real contribution calendar if token available).
const days=(data.contributions?.contributionCalendar?.weeks||[]).flatMap(w=>w.contributionDays);let streak=text(28,42,'CONTRIBUTION CALENDAR',17,accent,700);if(days.length){const cell=13,gap=4;days.forEach((d,i)=>{const x=28+Math.floor(i/7)*(cell+gap),y=70+(i%7)*(cell+gap);const op=d.contributionCount===0?.12:Math.min(.95,.25+d.contributionCount*.13);streak+=`<rect class="sq" style="animation-delay:${(i%100)*.02}s" x="${x}" y="${y}" width="${cell}" height="${cell}" rx="3" fill="${accent}" opacity="${op}"/>`;});streak+=text(28,220,`${data.contributions.contributionCalendar.totalContributions} contributions in the last year`,15,'#bbb');}else streak+=text(28,100,'Contribution calendar appears after adding the GITHUB_TOKEN secret.',15,'#aaa');
await fs.writeFile(new URL('streak.svg',out),svg(1280,250,streak));
// Project cards, only repositories configured above and resolved from live API.
let proj=text(28,42,'PROJECTS  /  PUBLIC REPOSITORIES',17,accent,700);cfg.projects.forEach((p,i)=>{const x=28+(i%2)*610,y=65+Math.floor(i/2)*145;const live=(data.repos||[]).find(r=>r.name===p.repo);proj+=`<a href="${esc(live?.html_url||`https://github.com/${cfg.username}/${p.repo}`)}"><rect x="${x}" y="${y}" width="575" height="120" rx="14" fill="#1d1d24" stroke="#393943"/>`;proj+=text(x+20,y+34,p.repo,20,'#fff',700)+text(x+20,y+62,p.description,14,'#bbb');proj+=text(x+20,y+94,(p.tags||[]).join('  /  '),12,accent,600)+'</a>';});
await fs.writeFile(new URL('projects.svg',out),svg(1280,370,proj));
// Links + footer.
let links=text(28,42,'FIND ME',17,accent,700);Object.entries(cfg.links).forEach(([key,u],i)=>{const n=key[0].toUpperCase()+key.slice(1);const x=28+i*405;links+=`<a href="${esc(u)}"><rect x="${x}" y="70" width="370" height="58" rx="12" fill="#1d1d24" stroke="#393943"/>`;links+=text(x+22,106,n,17,'#fff',600)+'</a>';});
await fs.writeFile(new URL('links.svg',out),svg(1280,165,links));
await fs.writeFile(new URL('footer.svg',out),svg(1280,110,text(28,50,'git push origin main',15,'#aaa')+squares(240,32,35,2,9,5,9)+text(850,50,'Everything up-to-date.',15,'#eee')));
const readme=`<div align="center">\n\n<picture><source media="(prefers-color-scheme: light)" srcset="./profile/cards/header.svg"><img src="./profile/cards/header.svg" alt="Soham — contribution-square profile header" width="100%"></picture>\n\n<picture><source media="(prefers-color-scheme: light)" srcset="./profile/cards/about.svg"><img src="./profile/cards/about.svg" alt="About Soham" width="100%"></picture>\n\n<picture><source media="(prefers-color-scheme: light)" srcset="./profile/cards/stack.svg"><img src="./profile/cards/stack.svg" alt="Technologies" width="100%"></picture>\n\n<table><tr><td width="50%"><img src="./profile/cards/stats.svg" alt="GitHub statistics" width="100%"></td><td width="50%"><img src="./profile/cards/languages.svg" alt="Language distribution" width="100%"></td></tr><tr><td colspan="2"><img src="./profile/cards/streak.svg" alt="Contribution calendar" width="100%"></td></tr></table>\n\n<picture><source media="(prefers-color-scheme: light)" srcset="./profile/cards/projects.svg"><img src="./profile/cards/projects.svg" alt="Projects" width="100%"></picture>\n\n<picture><source media="(prefers-color-scheme: light)" srcset="./profile/cards/links.svg"><img src="./profile/cards/links.svg" alt="Links" width="100%"></picture>\n\n<img src="./profile/cards/footer.svg" alt="Everything up-to-date" width="100%">\n\n</div>\n`;
await fs.writeFile(new URL('../README.md',root),readme);
console.log('Rendered SVG cards and README.md');
