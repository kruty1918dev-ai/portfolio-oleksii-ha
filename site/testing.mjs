import {escape as e,route} from './layout.mjs';
export function assertTestingPublication(content){if(content.releaseApproved!==true||!content.approvedBy||!content.approvedAt||content.revision.includes('draft')||!['host','locations','contracts','transfers','retention','ageRules','translations'].every(k=>typeof content.infrastructureEvidence?.[k]==='string'&&content.infrastructureEvidence[k].length>=12)||['en','uk','de'].some(lang=>/draft|проєкт|проект|entwurf/i.test(content[lang].intro)))throw Error('TESTER PRIVACY RELEASE BLOCKED: controller, actual infrastructure and translations need approval');}
const registrationLabel = { en: 'Back to registration', uk: 'Повернутися до реєстрації', de: 'Zurück zur Anmeldung' };
export function testingMarkup(content, lang) {
 const t = content[lang];
 const registration = `<p><a class="button" href="https://quietcamp-testers.oleksiy-havryliuk.workers.dev${route('register',lang)}">${e(registrationLabel[lang])}</a></p>`;
 return `<div class="container"><header class="page-heading"><p class="eyebrow">Quiet Camp</p><h1>${e(t.title)}</h1><p class="intro">${e(t.intro)}</p><p>${e(content.revision)}</p>${registration}</header><article class="policy-document">${t.sections.map(s=>`<section class="policy-section"><h2>${e(s.title)}</h2><p>${e(s.text)}</p></section>`).join('')}${registration}<p><a href="mailto:privacy@oleksiy-havryliuk.de">privacy@oleksiy-havryliuk.de</a></p><p><a href="${route('quiet-camp/privacy',lang)}">Quiet Camp</a></p></article></div>`;
}
