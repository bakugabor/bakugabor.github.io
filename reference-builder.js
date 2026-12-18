export const services = {
  ppf: ['PPF ochrana laku','PPF fényezésvédelem','ppf-ochrana-laku'],
  tint: ['Tónovanie autoskiel','Autóüveg-fóliázás','tonovanie-autoskiel'],
  wrap: ['Car wrapping a dechrome','Car wrap és dechrome','dechrome-wrap'],
  seats: ['Autopoťahy na mieru','Méretpontos üléshuzatok','autopotahy'],
  building: ['Okenné fólie na budovy','Épületablak-fóliázás','folie-na-budovy'],
  lights: ['Fólie na svetlá','Lámpafóliázás','folie-na-svetla']
};
const host = 'https://www.autofolieds.sk';
const escape = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const path = value => { if (!/^\/[A-Za-z0-9_./-]+$/.test(value) || value.includes('..') || value.startsWith('//')) throw Error('Neplatná cesta fotografie.'); return value; };
const suffix = lang => lang === 'hu' ? '-hu' : '';
const listing = lang => '/referencie'+suffix(lang)+'.html';
const detail = (id,lang) => '/referencie/'+id+suffix(lang)+'.html';
export const referencePaths = entry => ['sk','hu'].map(lang=>detail(entry.id,lang).slice(1));
export const isReferenceId = id => typeof id === 'string' && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id) && !id.endsWith('-hu');
const tr = (lang,sk,hu) => lang === 'hu' ? hu : sk;
const absolute = value => host + value;
function image(photo,lang,priority=false) {
  const [width,height,variants] = photo.variants || [];
  const sources = variants?.map(([w,p]) => path(p)+' '+Number(w)+'w').join(', ');
  const fallback = variants?.find(([w])=>w>=960)?.[1] || photo.image;
  return '<img src="'+escape(path(fallback))+'"'+(sources?' srcset="'+escape(sources)+'" sizes="(max-width: 720px) 94vw, 600px" width="'+Number(width)+'" height="'+Number(height)+'"':'')+' alt="'+escape(photo[lang])+'" decoding="async" '+(priority?'fetchpriority="high"':'loading="lazy"')+'>';
}
function shell(lang,url,other,title,description,photo,body) {
  const cover = photo ? path(photo.shareImage || photo.image) : '/media/mustang-matte.jpg';
  return `<!doctype html>
<html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="referrer" content="strict-origin-when-cross-origin">
<meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'none'; style-src 'self'; img-src 'self' data:; object-src 'none'; base-uri 'none'; form-action 'none'">
<title>${escape(title)} | AutoFólie DS</title><meta name="description" content="${escape(description)}">
<link rel="canonical" href="${absolute(url)}"><link rel="alternate" hreflang="${lang}" href="${absolute(url)}"><link rel="alternate" hreflang="${lang==='sk'?'hu':'sk'}" href="${absolute(other)}">
<meta property="og:type" content="website"><meta property="og:title" content="${escape(title)}"><meta property="og:description" content="${escape(description)}"><meta property="og:url" content="${absolute(url)}"><meta property="og:image" content="${absolute(cover)}"><meta property="og:image:alt" content="${escape(photo?.[lang] || title)}"><meta name="twitter:card" content="summary_large_image">
<link rel="stylesheet" href="/style.css?v=33"><link rel="stylesheet" href="/references.css?v=1"></head>
<body class="references"><header class="reference-header"><a class="logo" href="${lang==='sk'?'/':'/index-hu.html'}"><span class="wordmark-main">AUTOFÓLIE</span><span class="wordmark-accent">DS</span></a><a href="${listing(lang)}">${tr(lang,'Referencie','Referenciák')}</a><a href="${other}" hreflang="${lang==='sk'?'hu':'sk'}">${lang==='sk'?'HU':'SK'}</a></header><main>${body}</main>
<footer class="reference-header"><a href="${lang==='sk'?'/':'/index-hu.html'}">AutoFólie DS · ${tr(lang,'Dolný Štál','Alistál')}</a><a href="/kontakt${suffix(lang)}.html">${tr(lang,'Kontakt','Kapcsolat')}</a></footer></body></html>\n`;
}
function validate(entry) {
  if (!isReferenceId(entry.id)||!Object.hasOwn(services,entry.service)) throw Error('Neplatný identifikátor alebo služba.');
  if (!entry.vehicle?.trim() || !entry.sk?.title?.trim() || !entry.hu?.title?.trim() || !entry.sk?.description?.trim() || !entry.hu?.description?.trim() || !entry.photos?.length) throw Error('Vyplňte vozidlo, názov, opis v oboch jazykoch a aspoň jednu fotografiu.');
  for(const photo of entry.photos) {
    path(photo.image);
    if(photo.shareImage)path(photo.shareImage);
    if(!photo.sk?.trim()||!photo.hu?.trim())throw Error('Doplňte slovenský aj maďarský opis fotografie.');
    const [width,height,variants] = photo.variants || [];
    if (!Number.isSafeInteger(width)||width<1||!Number.isSafeInteger(height)||height<1||!Array.isArray(variants)||!variants.length) throw Error('Fotografia nemá platné rozmery.');
    for(const [w,p] of variants){if(!Number.isSafeInteger(w)||w<1||w>width)throw Error('Neplatná veľkosť fotografie.');path(p);}
  }
  if(entry.video){
    let url;
    try{url=new URL(entry.video);}catch{}
    if(!url||url.protocol!=='https:'||url.username||url.password)throw Error('Video musí mať platnú HTTPS adresu.');
  }
}
export function generateReferences(entries,sitemap,date) {
  const output={}, dates={};
  const ids=new Set(), titles={sk:new Set(),hu:new Set()}, descriptions={sk:new Set(),hu:new Set()};
  for(const entry of entries){
    validate(entry);
    if(ids.has(entry.id))throw Error('Duplicitná referencia.');
    ids.add(entry.id);
    for(const lang of ['sk','hu']){
      const title=(entry.vehicle+' – '+entry[lang].title).trim().toLowerCase();
      const description=entry[lang].description.trim().toLowerCase();
      if(titles[lang].has(title)||descriptions[lang].has(description))throw Error('Každá referencia potrebuje vlastný názov a opis ('+lang.toUpperCase()+').');
      titles[lang].add(title);descriptions[lang].add(description);
    }
  }
  for(const lang of ['sk','hu']){
    const other=lang==='sk'?'hu':'sk';
    const title=tr(lang,'Referencie realizácií','Elkészült munkáink');
    const desc=tr(lang,'Skutočné realizácie AutoFólie DS v Dolnom Štále pri Dunajskej Strede.','Az AutoFólie DS valódi munkái Alistálon, Dunaszerdahely közelében.');
    const cards=entries.map(e=>`<article><a href="${detail(e.id,lang)}">${image(e.photos[0],lang)}<div><h2>${escape(e.vehicle)} · ${escape(e[lang].title)}</h2><p>${escape(e[lang].description)}</p><span>${tr(lang,'Detail realizácie','A munka részletei')} →</span></div></a></article>`).join('');
    dates[listing(lang).slice(1)]=date;
    output[listing(lang).slice(1)]=shell(lang,listing(lang),listing(other),title,desc,entries[0]?.photos[0],`<div class="reference-wrap"><h1>${title}</h1><p>${desc}</p><div class="reference-grid">${cards || '<p>'+tr(lang,'Zatiaľ nie sú zverejnené žiadne realizácie.','Jelenleg nincs közzétett referencia.')+'</p>'}</div></div>`);
    for(const entry of entries){
      const copy=entry[lang], name=entry.vehicle+' – '+copy.title, service=services[entry.service], href='/'+service[2]+suffix(lang)+'.html';
      const price=entry.service==='seats'?'/autopotahy-cennik'+suffix(lang)+'.html':href+'#cennik';
      const video=entry.video?`<p><a href="${escape(entry.video)}" rel="noopener noreferrer" target="_blank">${tr(lang,'Video realizácie','Videó a munkáról')}</a></p>`:'';
      const material=copy.material?`<p><strong>${tr(lang,'Materiál','Felhasznált anyag')}</strong> · ${escape(copy.material)}</p>`:'';
      const body=`<div class="reference-wrap"><a href="${listing(lang)}">← ${title}</a><h1>${escape(name)}</h1><div class="reference-feature">${image(entry.photos[0],lang,true)}<div><h2>${tr(lang,'Realizácia','Elvégzett munka')}</h2><p>${escape(copy.description)}</p>${material}${video}<div class="reference-links"><a href="${href}">${escape(service[lang==='hu'?1:0])}</a><a href="${price}">${tr(lang,'Cenník','Árlista')}</a><a class="reference-cta" href="/kontakt${suffix(lang)}.html">${tr(lang,'Nezáväzná ponuka','Ajánlatot kérek')}</a></div></div></div>${entry.photos.length>1?`<h2>${tr(lang,'Fotografie realizácie','A munka képei')}</h2><div class="reference-grid">${entry.photos.slice(1).map(p=>image(p,lang)).join('')}</div>`:''}</div>`;
      dates[detail(entry.id,lang).slice(1)]=/^\d{4}-\d{2}-\d{2}$/.test(entry.updated||'')?entry.updated:date;
      output[detail(entry.id,lang).slice(1)]=shell(lang,detail(entry.id,lang),detail(entry.id,other),name,copy.description,entry.photos[0],body);
    }
  }
  const clean=sitemap.replace(/\s*<url>\s*<loc>https:\/\/www\.autofolieds\.sk\/referencie(?:-hu\.html|\.html|\/[^<]+)<\/loc>[\s\S]*?<\/url>/g,'');
  const rows=Object.keys(output).map(file=>`  <url><loc>${host}/${file}</loc><lastmod>${dates[file]}</lastmod></url>`).join('\n');
  output['sitemap.xml']=clean.replace('</urlset>',rows+'\n</urlset>');
  return output;
}

// The surrounding service page is preserved, including edits made in the text editor.
export function updateServiceReferenceLinks(html, entries, service, lang) {
  const pattern = /<!-- reference-links:start -->[\s\S]*?<!-- reference-links:end -->/;
  if (!pattern.test(html)) throw Error('Chýba miesto pre odkazy na referencie: '+service+' '+lang);
  const links = entries.filter(entry=>entry.service===service).slice(0,3)
    .map(entry=>'<a data-reference-link href="'+detail(entry.id,lang)+'">'+escape(entry.vehicle+' – '+entry[lang].title)+' →</a>').join('');
  return html.replace(pattern,()=>'<!-- reference-links:start -->'+links+'<!-- reference-links:end -->');
}

export function updateSitemapDates(sitemap, files, date) {
  const urls = new Set(files.map(file=>host+'/'+file));
  return sitemap.replace(/(<url>\s*<loc>([^<]+)<\/loc>)(?:\s*<lastmod>[^<]+<\/lastmod>)?/g,(match,loc,url)=>urls.has(url)?loc+'<lastmod>'+date+'</lastmod>':match);
}
