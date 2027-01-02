import fs from 'node:fs/promises';
import sharp from 'sharp';
import { fileURLToPath } from 'node:url';

const cfg = JSON.parse(await fs.readFile(new URL('./config.json', import.meta.url), 'utf8'));
const username = cfg.username;
const headers = { 'Accept': 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' };
if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;

async function get(url) {
  const res = await fetch(url, { headers });
  if (!res.ok) throw new Error(`GitHub API ${res.status} for ${url}`);
  return res.json();
}

const [user, repos] = await Promise.all([
  get(`https://api.github.com/users/${username}`),
  get(`https://api.github.com/users/${username}/repos?per_page=100&type=owner&sort=updated`)
]);
const publicRepos = repos.filter(r => !r.fork);
const languageBytes = {};
for (const repo of publicRepos) {
  if (!repo.languages_url) continue;
  try {
    const langs = await get(repo.languages_url);
    for (const [lang, bytes] of Object.entries(langs)) languageBytes[lang] = (languageBytes[lang] || 0) + bytes;
  } catch { /* keep other public repository data */ }
}
const totalBytes = Object.values(languageBytes).reduce((a,b)=>a+b,0) || 1;
const languages = Object.entries(languageBytes).map(([name,bytes])=>({name,bytes,percent:Math.round(bytes/totalBytes*100)})).sort((a,b)=>b.bytes-a.bytes).slice(0,8);
let contributions = null;
if (process.env.GITHUB_TOKEN) {
  const query = `query($login:String!){user(login:$login){contributionsCollection{contributionCalendar{totalContributions weeks{contributionDays{date contributionCount}}} totalCommitContributions totalIssueContributions totalPullRequestContributions totalPullRequestReviewContributions}}}`;
  const res = await fetch('https://api.github.com/graphql', {method:'POST',headers:{...headers,'Content-Type':'application/json'},body:JSON.stringify({query,variables:{login:username}})});
  if (res.ok) {
    const json = await res.json();
    contributions = json.data?.user?.contributionsCollection ?? null;
  }
}
const stats = {
  fetchedAt: new Date().toISOString(), username, name: user.name || username,
  publicRepos: user.public_repos, followers: user.followers, following: user.following,
  stars: publicRepos.reduce((n,r)=>n+r.stargazers_count,0),
  repos: publicRepos.map(r=>({name:r.name,html_url:r.html_url,description:r.description||'',language:r.language||'—',stars:r.stargazers_count})),
  languages, contributions
};
await fs.mkdir(new URL('./data/', import.meta.url), {recursive:true});
await fs.writeFile(new URL('./data/github.json', import.meta.url), JSON.stringify(stats,null,2));
// Create a tight, square avatar copy for the pixel-art header.
await sharp(fileURLToPath(new URL('./avatar.webp', import.meta.url))).resize(400,400,{fit:'cover'}).webp({quality:90}).toFile(fileURLToPath(new URL('./data/avatar.webp', import.meta.url)));
console.log(`Fetched public GitHub data for @${username}`);
