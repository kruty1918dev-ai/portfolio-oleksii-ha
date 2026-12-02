import {readFile,mkdir,writeFile,cp,rm} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import {playtestingMarkup,playtestCopy} from '../site/playtesting.mjs';
import {playerPage} from '../site/player-pages.mjs';
import {contentSecurityPolicy,scriptHash} from '../site/search.mjs';
import {page,route,escape as e,arrow} from '../site/layout.mjs';
import {projectPage} from '../site/projects.mjs';
import {testingMarkup,assertTestingPublication} from '../site/testing.mjs';
import {legalMarkup} from '../site/legal.mjs';
import {assertReleaseReady} from './check-release.mjs';
const releaseMode=process.argv.includes('--release');
if(releaseMode)await assertReleaseReady();
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const json=async name=>JSON.parse(await readFile(path.join(root,name),'utf8'));
const [data,policy,websitePolicy,controller,imprint,media,playerPages,search]=await Promise.all(['site/content.json','legal/quiet-camp/content.json','legal/website/content.json','legal/controller.json','legal/impressum/content.json','docs/media-sources.json','site/player-pages.json','site/search.json'].map(json));
const testing=await json('legal/quiet-camp-testing/content.json');
if(releaseMode||process.env.VERCEL_ENV==='production')assertTestingPublication(testing);
data.playerPages=playerPages;
const schemaHashes=new Set();
const out=path.join(root,'dist'),langs=['en','uk','de'];
const dimensions=Object.fromEntries(media.map(m=>[path.basename(m.file),m]));
for(const lang of langs){
 for(const collection of ['languages','studio'])if(JSON.stringify(Object.keys(data[collection][lang]).sort())!==JSON.stringify(Object.keys(data[collection].en).sort()))throw Error(`Incomplete ${collection}/${lang}`);
 for(const p of data.projects)if(!p[lang]||!p[lang].captureNote)throw Error(`Incomplete project ${p.slug}/${lang}`);
 for(const source of [policy,websitePolicy])if(source[lang].sections.map(s=>s.id).join()!==source.en.sections.map(s=>s.id).join())throw Error(`Incomplete policy ${lang}`);
}
if(data.projects.filter(p=>p.featured).length!==1)throw Error('Mark exactly one current project');
await rm(out,{recursive:true,force:true});await mkdir(out,{recursive:true});await cp(path.join(root,'public'),out,{recursive:true});
await cp(path.join(root,'legal/quiet-camp/policy.css'),path.join(out,'assets/legal.css'));
await cp(path.join(root,'legal/quiet-camp/policy.css'),path.join(out,'quiet-camp/privacy/policy.css'));
const routes=[];
async function emit(slug,lang,options){const rel=route(slug,lang).slice(1),dir=path.join(out,rel);await mkdir(dir,{recursive:true});const html=page(data,{lang,slug,...options,...(search[lang]?.[slug]||{})});for(const match of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g))schemaHashes.add(scriptHash(match[1]));await writeFile(path.join(dir,'index.html'),html);routes.push({slug,lang,path:route(slug,lang),file:path.posix.join(rel,'index.html')});}
const button=(url,label,secondary=false)=>`<a class="button${secondary?' secondary':''}" href="${url}">${e(label)}${arrow}</a>`;
const textlink=(url,label)=>`<a class="text-link" href="${url}">${e(label)}</a>`;
const image=(file,alt,cls='',eager=false,sizes=null)=>{
 const m=dimensions[file];if(!m)throw Error('No provenance/dimensions for '+file);
 const responsive=m.variants?` srcset="${m.variants.map(v=>`/media/${v.file} ${v.width}w`).join(', ')}" sizes="${sizes||(eager?'100vw':'(min-width: 900px) 45vw, 100vw')}"`:'';
 return `<img src="/media/${file}"${responsive} alt="${e(alt)}"${cls?` class="${cls}"`:''} width="${m.width}" height="${m.height}"${eager?' fetchpriority="high"':' loading="lazy"'} decoding="async">`;
};
function gameRow(p,lang){const c=p[lang];return `<a class="game-row" href="${route(p.slug,lang)}"><span class="game-thumb${p.portrait?' contain':''}">${image(p.hero,c.heroAlt||c.name,'',false,'128px')}</span><span class="game-row-copy"><strong>${e(c.name)}</strong><span class="game-row-summary">${e(c.summary)}</span><span class="game-row-meta">${e(c.category)} · ${e(c.status)}</span></span></a>`;}
function gameEntry(p,lang){const t=data.languages[lang],c=p[lang];return `<article class="game-entry"><a class="game-thumb${p.portrait?' contain':''}" href="${route(p.slug,lang)}" aria-label="${e(c.name)}">${image(p.hero,c.heroAlt||c.name,'',false,'(min-width: 760px) 200px, 100vw')}</a><div><h2><a href="${route(p.slug,lang)}">${e(c.name)}</a></h2><p class="meta">${e(c.category)} · ${e(c.status)}</p><p>${e(c.summary)}</p>${textlink(route(p.slug,lang),t.viewGame)}</div></article>`;}
function contact(lang){const t=data.languages[lang],s=data.studio[lang];return `<section class="contact-section" id="contact"><div class="container"><h2>${e(s.contactTitle)}</h2><p class="intro">${e(s.contactText)}</p><dl class="contact-list">${[[t.general,data.profile.email],[t.support,controller.supportEmail],[t.privacyContact,controller.privacyEmail]].map(([name,email])=>`<div><dt>${e(name)}</dt><dd><a href="mailto:${email}">${email}</a></dd></div>`).join('')}</dl></div></section>`;}
const crumbs=(lang,label)=>`<nav class="breadcrumbs" aria-label="${e(data.languages[lang].navigation)} — ${e(label)}"><a href="${route('',lang)}">${e(data.languages[lang].nav[0])}</a><span aria-hidden="true">/</span><span>${e(label)}</span></nav>`;
function documentLink(url,title,text=''){return `<a class="document-link" href="${url}"><span><strong>${e(title)}</strong>${text?`<small>${e(text)}</small>`:''}</span>${arrow}</a>`;}
function toc(c){return `<ol>${c.sections.map(s=>`<li><a href="#${s.id}">${e(s.title)}</a></li>`).join('')}</ol>`;}
function renderPolicy(c,lang,kind){
 const s=data.studio[lang],game=kind==='game';
 const markup=value=>legalMarkup(value,controller,lang);
 const body=c.sections.map((section,i)=>{
  let content=section.paragraphs.map(p=>`<p>${markup(p)}</p>`).join('');
  if(section.table)content+=`<table role="table"><caption>${e(c.tableCaption)}</caption><thead role="rowgroup"><tr role="row">${c.tableHead.map((h,j)=>`<th scope="col" id="col-${j}" role="columnheader">${e(h)}</th>`).join('')}</tr></thead><tbody role="rowgroup">${c.rows.map(row=>`<tr role="row">${row.map((v,j)=>`<td headers="col-${j}" role="cell"><span class="cell-label" aria-hidden="true">${e(c.tableHead[j])}</span>${e(v)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
  return `<section class="policy-section" id="${section.id}" aria-labelledby="heading-${section.id}"><h2 id="heading-${section.id}"><span>${String(i+1).padStart(2,'0')}</span>${e(section.title)}</h2>${content}</section>`;
 }).join('');
 return `<header class="document-heading"><div class="container">${crumbs(lang,game?s.gamePrivacy:s.sitePrivacy)}<p class="eyebrow">${e(s.legalTitle)}</p><h1>${e(c.title)}</h1><p class="intro">${e(c.intro)}</p><div class="policy-meta"><p>${e(c.updated)}: <time datetime="${e(c.dateISO||'2026-10-22')}">${e(c.date)}</time></p><a href="mailto:${controller.privacyEmail}">${controller.privacyEmail}</a></div><nav class="policy-switch" aria-label="${e(s.legalTitle)}"><a href="${route('privacy',lang)}"${game?'':' aria-current="page"'}>${e(s.sitePrivacy)}</a><a href="${route('quiet-camp/privacy',lang)}"${game?' aria-current="page"':''}>${e(s.gamePrivacy)}</a></nav></div></header><div class="container policy-layout"><aside class="policy-sidebar"><nav aria-label="${e(c.toc)}"><h2>${e(c.toc)}</h2>${toc(c)}</nav></aside><div class="policy-document"><details class="policy-mobile-toc"><summary>${e(c.toc)}</summary>${toc(c)}</details>${body}<p class="legal-footer-note">${e(c.footerNote)}</p></div></div>`;
}
for(const lang of langs){
 const t=data.languages[lang],s=data.studio[lang],quiet=data.projects.find(p=>p.featured),q=quiet[lang];
 await emit('',lang,{title:data.profile.name+' — '+t.role,description:s.heroIntro,ogImage:'portrait.webp',body:`<div class="container"><header class="page-heading"><h1>${e(data.profile.name)}</h1><p class="intro">${e(s.heroIntro)}</p></header><section class="section" aria-labelledby="home-games"><div class="section-head"><h2 id="home-games">${e(t.nav[1])}</h2></div><div class="game-list">${data.projects.map(p=>gameRow(p,lang)).join('')}</div></section><section class="section"><h2>${e(s.aboutTitle)}</h2>${image('portrait.webp',t.portraitAlt,'about-portrait')}<p class="intro">${e(s.aboutShort)}</p><p>${textlink(route('about',lang),s.aboutAction)} · ${textlink(route('portfolio',lang),s.portfolioLink||s.projectsNav)}</p></section></div>${contact(lang)}`});
 await emit('games',lang,{active:'games',title:s.gamesTitle,description:s.gamesIntro,ogImage:quiet.hero,body:`<div class="container"><header class="page-heading">${crumbs(lang,t.nav[1])}<h1>${e(s.gamesTitle)}</h1><p class="intro">${e(s.gamesIntro)}</p></header><section class="section listing-section">${data.projects.map(p=>gameEntry(p,lang)).join('')}</section><div class="section-tail">${textlink(route('portfolio',lang),s.toolsTitle)}</div></div>`});
 await emit('portfolio',lang,{active:'portfolio',title:s.portfolioTitle,description:s.portfolioIntro,ogImage:quiet.hero,body:`<div class="container"><header class="page-heading">${crumbs(lang,s.projectsNav)}<h1>${e(s.portfolioTitle)}</h1><p class="intro">${e(s.portfolioIntro)}</p></header><section id="tools" class="section"><div class="tool-list">${data.tools.map(tool=>`<article class="tool-row"><div><h3>${e(tool.name)}</h3><p>${e(tool[lang])}</p></div>${textlink(tool.url,t.source)}</article>`).join('')}</div></section><div class="section-tail">${textlink(route('games',lang),t.nav[1])}</div></div>`});
 await emit('about',lang,{active:'about',title:s.aboutTitle,description:s.aboutShort,ogImage:'portrait.webp',body:`<div class="container"><header class="page-heading">${crumbs(lang,t.nav[3])}<h1>${e(s.aboutTitle)}</h1><p class="intro">${e(s.aboutShort)}</p></header><section class="section"><figure>${image('portrait.webp',t.portraitAlt,'about-portrait',true,'180px')}<figcaption>Oleksiy Havryliuk</figcaption></figure><div class="reading">${t.aboutParagraphs.map(p=>`<p>${e(p)}</p>`).join('')}<p>${textlink(data.profile.github,'GitHub')} · ${textlink(route('portfolio',lang),s.projectsNav)}</p></div></section></div>${contact(lang)}`});
 for(const p of data.projects)await emit(p.slug,lang,{active:'games',title:p[lang].name,description:p[lang].summary,ogImage:p.hero,gallery:true,body:projectPage(p,lang,t,{image,button,textlink,studio:s,player:playerPages[lang]})+(p.slug==='quiet-camp'?'<div class="container section-tail">'+textlink(route('quiet-camp/playtesting',lang),playtestCopy[lang].title)+'</div>':'')});
 await emit('quiet-camp/legal',lang,{title:s.helpTitle+' — Quiet Camp',description:s.helpIntro,legal:true,body:`<div class="container"><header class="page-heading">${crumbs(lang,s.documents)}<h1>${e(s.helpTitle)}</h1><p class="intro">${e(s.helpIntro)}</p></header><div class="help-grid"><section id="support"><h2>${e(s.supportTitle)}</h2><p>${e(s.supportText)}</p>${textlink('mailto:'+controller.supportEmail,controller.supportEmail)}</section><section id="data"><h2>${e(s.dataTitle)}</h2><p>${e(s.dataText)}</p>${textlink('mailto:'+controller.privacyEmail,controller.privacyEmail)}</section></div><section class="section" id="documents"><h2>${e(s.legalTitle)}</h2><p class="intro">${e(s.legalIntro)}</p><div class="document-list">${documentLink(route('quiet-camp/account',lang),playerPages[lang].accountLabel)}${documentLink(route('quiet-camp/delete-account',lang),playerPages[lang].deleteLabel)}${documentLink(route('quiet-camp/privacy',lang),s.gamePrivacy)}${documentLink(route('quiet-camp/playtesting/privacy',lang),testing[lang].title)}${documentLink(route('privacy',lang),s.sitePrivacy)}${documentLink(route('impressum',lang),t.impressum)}</div></section><div class="section-tail">${textlink(route('quiet-camp',lang),t.legalBack)}</div></div>`});
 for(const [slug,kind] of [['quiet-camp/account','account'],['quiet-camp/delete-account','delete']])await emit(slug,lang,{title:playerPages[lang][kind].title,description:playerPages[lang][kind].intro,body:playerPage(playerPages[lang],lang,kind,s)});
 const im=imprint[lang],markup=p=>legalMarkup(p,controller,lang);
 await emit('impressum',lang,{title:im.title,description:im.intro,legal:true,body:`<div class="container"><header class="page-heading">${crumbs(lang,im.title)}<h1>${e(im.title)}</h1><p class="intro">${e(im.intro)}</p></header><div class="imprint-document"><section class="policy-section"><h2>${e(im.operator)}</h2><p>${markup(im.identity)}</p><p>${e(im.brand)}</p></section><section class="policy-section"><h2>${e(im.contact)}</h2><p>${e(im.privacy)} <a href="mailto:${controller.privacyEmail}">${controller.privacyEmail}</a></p><p>${e(im.support)} <a href="mailto:${controller.supportEmail}">${controller.supportEmail}</a></p></section><section class="policy-section"><h2>${e(im.documents)}</h2><p><a href="${route('privacy',lang)}">${e(im.website)}</a></p><p><a href="${route('quiet-camp/privacy',lang)}">${e(im.game)}</a></p></section></div></div>`});
 const w=websitePolicy[lang],c=policy[lang];
 await emit('privacy',lang,{title:w.title,description:w.description,legal:true,body:renderPolicy(w,lang,'website')});
 await emit('quiet-camp/playtesting',lang,{title:playtestCopy[lang].title,description:playtestCopy[lang].intro,body:playtestingMarkup(lang)});
 await emit('quiet-camp/playtesting/privacy',lang,{title:testing[lang].title,description:testing[lang].intro,legal:true,noindex:!testing.releaseApproved,body:testingMarkup(testing,lang)});
 await emit('quiet-camp/privacy',lang,{title:c.title+' — Quiet Camp',description:c.description,legal:true,policyRevision:c.revision,body:renderPolicy(c,lang,'game')});
}
const s=data.studio.en;
await writeFile(path.join(out,'404.html'),page(data,{active:null,title:'404 — Page not found',description:s.notFoundIntro,noindex:true,body:`<div class="container not-found"><h1>${e(s.notFound)}</h1><p class="intro">${e(s.notFoundIntro)}</p><div class="actions">${textlink('/',data.languages.en.home)}${textlink('/games',data.languages.en.nav[1])}</div></div>`}));
const rewrites=routes.filter(r=>r.path!=='/').map(r=>({source:r.path,destination:'/'+r.file}));
const security=[{key:'X-Content-Type-Options',value:'nosniff'},{key:'Referrer-Policy',value:'no-referrer'},{key:'Content-Security-Policy',value:contentSecurityPolicy([...schemaHashes])},{key:'Permissions-Policy',value:'camera=(), microphone=(), geolocation=()'}];
const config={$schema:'https://openapi.vercel.sh/vercel.json',buildCommand:'npm run build',installCommand:'npm ci',outputDirectory:'dist',framework:null,rewrites,redirects:[{source:'/cv',destination:'/about',permanent:true},{source:'/lebenslauf',destination:'/about/de',permanent:true},{source:'/funandball',destination:'/fun-and-ball',permanent:true},{source:'/contact',destination:'/about#contact',permanent:true}],headers:[{source:'/(.*)',headers:security},{source:'/app-ads.txt',headers:[{key:'Content-Type',value:'text/plain; charset=utf-8'},{key:'Cache-Control',value:'public, max-age=300'}]}]};
const committed=JSON.stringify(config,null,2)+'\n';
if(process.argv.includes('--write-routing'))await writeFile(path.join(root,'vercel.json'),committed);
else{const actual=await json('vercel.json'),stable=v=>Array.isArray(v)?v.map(stable):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,stable(v[k])])):v;for(const key of ['rewrites','redirects','headers'])if(JSON.stringify(stable(actual[key]))!==JSON.stringify(stable(config[key])))throw Error(`Routing/security changed (${key}). Run npm run routes and review vercel.json.`);}
await writeFile(path.join(out,'sitemap.xml'),'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+routes.map(r=>`<url><loc>${data.profile.domain+r.path}</loc></url>`).join('')+'</urlset>\n');
await writeFile(path.join(out,'robots.txt'),`User-agent: *\nAllow: /\n\nSitemap: ${data.profile.domain}/sitemap.xml\n`);
await writeFile(path.join(out,'routes.json'),JSON.stringify(routes,null,2)+'\n');
console.log(`Built ${routes.length} complete pages (${langs.join(', ')}) + 404. Shared design; static content; no deployment.`);
