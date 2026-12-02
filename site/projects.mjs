import {route,escape as e,arrow} from './layout.mjs';

const communityCopy={
 en:{title:'Community',discord:'Tips, discussions, screenshots and news about the game.',youtube:'Videos and development notes.',tiktok:'Short videos and news.'},
 uk:{title:'Спільнота',discord:'Підказки, обговорення, скриншоти та новини гри.',youtube:'Відео та нотатки з розробки.',tiktok:'Короткі відео та новини.'},
 de:{title:'Community',discord:'Tipps, Gespräche, Screenshots und Neuigkeiten zum Spiel.',youtube:'Videos und Entwicklungsnotizen.',tiktok:'Kurzvideos und Neuigkeiten.'}
};
const developmentCopy={
 en:{featuresTitle:'How it plays',capturesTitle:'Development captures'},
 uk:{featuresTitle:'Як влаштована гра',capturesTitle:'Кадри з розробки'},
 de:{featuresTitle:'Wie es sich spielt',capturesTitle:'Aufnahmen aus der Entwicklung'}
};

function communitySection(lang){
 const c=communityCopy[lang]||communityCopy.en;
 const links=[
  ['Discord','https://discord.gg/6Yz392QpH5',c.discord],
  ['YouTube','https://www.youtube.com/channel/UC_-F9CnsWtoEO_FsqwhjgTw',c.youtube],
  ['TikTok','https://www.tiktok.com/@kruty1918_games',c.tiktok]
 ];
 return `<section class="section" id="community" aria-labelledby="community-title"><h2 id="community-title">${e(c.title)}</h2><ul class="link-list">${links.map(([name,url,text])=>`<li><a href="${e(url)}" target="_blank" rel="noopener noreferrer"><span>${e(name)}</span><small>${e(text)}</small></a></li>`).join('')}</ul></section>`;
}

export function projectPage(p,lang,t,{image,button,textlink,studio:s,player}){
 const c=p[lang],quiet=p.slug==='quiet-camp';
 const headLinks=quiet
  ?[textlink(route('quiet-camp/legal',lang),s.documents),textlink(route('quiet-camp/privacy',lang),t.privacyShort),textlink(route('quiet-camp/account',lang),player.accountLabel)].join('')
  :p.links.map(l=>textlink(l.url,t[l.label])).join('');
 const head=`<header class="page-heading"><nav class="breadcrumbs" aria-label="${e(t.backGames)}"><a href="${route('games',lang)}">${e(t.nav[1])}</a><span aria-hidden="true">/</span><span>${e(c.name)}</span></nav><h1>${e(c.name)}</h1><p class="meta">${e(c.category)} · ${e(c.status)}</p><p class="intro">${e(quiet?c.summary:c.intro)}</p><nav class="project-links" aria-label="${e(s.projectSource)}">${headLinks}</nav></header>`;
 const gallery=p.gallery.filter(file=>file!==p.hero);
 const story=quiet?`<section class="section"><h2>${e(player.overviewTitle)}</h2><div class="reading">${c.paragraphs.map(p=>`<p>${e(p)}</p>`).join('')}</div></section>`:`<section class="section"><h2>${e(s.projectContext)}</h2><div class="reading">${c.paragraphs.map(p=>`<p>${e(p)}</p>`).join('')}<dl class="project-facts">${c.facts.map(([k,v])=>`<div><dt>${e(t[k])}</dt><dd>${e(v)}</dd></div>`).join('')}</dl></div></section>`;
 const allShots=[p.hero,...gallery];
 const shots=`<section class="section" aria-label="${e(t.screenshots)}"><h2>${e(quiet?developmentCopy[lang].capturesTitle:t.screenshots)}</h2><div class="image-grid${p.portrait?' portrait-grid':''}">${allShots.map((file,i)=>{const original=gallery.indexOf(file);return `<figure class="capture-frame"><a data-gallery href="/media/${file}">${image(file,file===p.hero?(c.heroAlt||c.name):(c.galleryAlt?.[original]||`${c.name} — ${t.image} ${i+1}`))}</a>${quiet?`<figcaption>${e((file===p.hero?null:c.galleryCaptions?.[original])||'')}</figcaption>`:''}</figure>`;}).join('')}</div><p class="media-note">${e(c.captureNote)}</p></section>`;
 const details=quiet?`<section class="section game-features" aria-labelledby="game-features-title"><h2 id="game-features-title">${e(developmentCopy[lang].featuresTitle)}</h2><ul class="feature-list">${c.features.map(([name,description])=>`<li><strong>${e(name)}</strong><span>${e(description)}</span></li>`).join('')}</ul></section>`:'';
 const qcLinks=quiet?`<section class="section"><h2>${e(s.documents)}</h2><ul class="link-list"><li><a href="${route('quiet-camp/account',lang)}"><span>${e(player.accountLabel)}</span></a></li><li><a href="${route('quiet-camp/delete-account',lang)}"><span>${e(player.deleteLabel)}</span></a></li><li><a href="${route('quiet-camp/privacy',lang)}"><span>${e(t.privacyShort)}</span></a></li></ul></section>`:'';
 return `<div class="container">${head}${story}${details}${shots}${quiet?communitySection(lang):''}${qcLinks}<section class="related-projects"><h2>${e(s.relatedTitle)}</h2>${textlink(route('games',lang),s.relatedLink)}</section></div>`;
}
