import fs from 'node:fs';
const registry = JSON.parse(fs.readFileSync('career-accomplishments.json','utf8'));
if (registry.schemaVersion !== 1) throw Error('Unsupported career register schema');
const records = new Map(registry.accomplishments.map(r => [r.id,r]));
if (records.size !== registry.accomplishments.length) throw Error('Duplicate career ID');
const get = id => { const r=records.get(id); if(!r || !r.summary || !r.employer) throw Error('Invalid record '+id); return r; };
const hp=get('HP-INFRA-001'), nb=get('NB-INFRA-001');
const esc = s => String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
for(const r of [hp,nb]) if(!Array.isArray(r.details)||!r.details.length||!Number.isInteger(r.locationCount)||r.locationCount<1) throw Error('Invalid infrastructure record '+r.id);
const summary = [hp,nb].map(r=>r.employer+': '+r.summary).join(' ');
const detailed = summary+' '+hp.details.join('; ')+'. '+nb.details.join('; ')+'.';
const li = s=>'<li>'+esc(s)+'</li>';
const blocks={
  'resume.html':{ 'infra-summary':li(summary), 'hp-experience':[hp.summary,...hp.details].map(li).join(''), 'nb-experience':[nb.summary,...nb.details].map(li).join('') },
  'executive-impact.html':{'infra-impact':'<li><b>International infrastructure modernization:</b> '+esc(summary)+' Tested cellular failover supported business continuity.</li>'},
  'professional.html':{'infra-profile':'<p class="wide-copy">'+esc(detailed)+'</p>'},
  'index.html':{'infra-card':'<p>'+esc(summary)+'</p>'},
  'case-studies.html':{'infra-card':'<p>'+esc(summary)+'</p>'},
  'case-study-international-infrastructure.html':{'infra-metrics':'<div class="metrics"><div><strong>~'+esc(hp.locationCount)+'</strong><span>Harvest Power international locations</span></div><div><strong>'+esc(nb.locationCount)+'</strong><span>Neptune Benson international locations</span></div><div><strong>'+esc(hp.availability.description)+'</strong><span>Reported Harvest Power availability</span></div></div>','infra-outcome':'<p class="wide-copy">'+esc(detailed)+'</p>'}
};
const outputs=new Map();
for(const [file,sections] of Object.entries(blocks)){
 let html=fs.readFileSync(file,'utf8');
 for(const [key,value] of Object.entries(sections)){
  const start='<!-- career:'+key+' -->',end='<!-- /career:'+key+' -->';
  const a=html.indexOf(start),b=html.indexOf(end);
  if(a<0||b<a||html.indexOf(start,a+start.length)>=0||html.indexOf(end,b+end.length)>=0) throw Error('Missing or duplicate marker '+file+' '+key);
  html=html.slice(0,a+start.length)+value+html.slice(b);
 }
 outputs.set(file,html);
}
if(typeof registry.coverLetterReusable!=='string'||!registry.coverLetterReusable.trim()) throw Error('Missing cover letter language');
outputs.set('career-cover-letter-excerpt.txt',registry.coverLetterReusable.trim()+'\n');
for(const [file,value] of outputs) {
 if(process.argv.includes('--check')) {if(!fs.existsSync(file)||fs.readFileSync(file,'utf8')!==value) throw Error('Out of sync: '+file);}
 else fs.writeFileSync(file,value);
 console.log('Validated '+file);
}
