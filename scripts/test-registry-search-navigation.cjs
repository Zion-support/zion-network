const assert=require('node:assert/strict');
const fs=require('node:fs');const vm=require('node:vm');
const source=fs.readFileSync(process.argv[2]||'registry-explorer.js','utf8');
async function run(initial,mode='ok',declaredUrl='https://meeting-copilot.ziontechgroup.com/'){
 let url=new URL(initial);const handlers={},elements={};
 class Element{constructor(tag){this.tag=tag;this.children=[];this.hidden=false;this.value='';this.events={};this.textContent='';this.attributes={};this.target='';}append(...x){this.children.push(...x);}replaceChildren(...x){this.children=x;}addEventListener(n,f){this.events[n]=f;}scrollIntoView(){}focus(options){document.activeElement=this;this.focusOptions=options;}hasAttribute(name){return Object.hasOwn(this.attributes,name);}set href(v){this._href=new URL(v,url).href;}get href(){return this._href;}}
 const document={documentElement:{lang:''},querySelectorAll:()=>[],getElementById:id=>elements[id]||(elements[id]=new Element(id)),createElement:t=>new Element(t),createTextNode:t=>({textContent:t}),addEventListener:(n,f)=>handlers[n]=f};
 const records=[{i:'ticket-triage',d:'Support ticket triage',u:declaredUrl},{i:'ticket-audit',d:'Support ticket audit'},{i:'finance-watch',d:'Finance forecasting'}];
 const files=Array.from({length:5},(_,i)=>`network/apps-part${i+1}.json`);
 const location={get href(){return url.href;},get search(){return url.search;},get origin(){return url.origin;},get pathname(){return url.pathname;}};
 const history={pushState:(_a,_b,u)=>url=new URL(u,url),replaceState:(_a,_b,u)=>url=new URL(u,url)};
 const context={document,location,history,URL,URLSearchParams,AbortController,setTimeout,clearTimeout,window:{addEventListener:(n,f)=>handlers[n]=f},fetch:async u=>({ok:mode!=='offline',json:async()=>u.endsWith('network.json')?{apps_files:files,apps_total:3}:u.endsWith('part1.json')?(mode==='duplicate'?[...records,records[0]]:records):[]})};
 vm.runInNewContext(source,context);for(let i=0;i<8;i++)await new Promise(r=>setImmediate(r));
 return {document,elements,handlers,url:()=>url,go:u=>url=new URL(u,url)};
}
(async()=>{
 const c=await run('https://example.test/registry-explorer.html?q=ticket&app=ticket-triage');
 assert.equal(c.elements.search.value,'ticket');assert.match(c.elements.status.textContent,/2 \/ 3 \/ 2$/);assert.equal(c.elements.detail.hidden,false);
 assert.equal(c.elements.discovery.href,'https://ziontechgroup.com/en/discovery/');
 const titleLink=c.elements.results.children[0].children[0].children[0];assert.equal(new URL(titleLink.href).searchParams.get('q'),'ticket');
 assert.equal(c.elements.detail.children[3].children[2].href,'https://meeting-copilot.ziontechgroup.com/');
 for(const modifier of [{ctrlKey:true},{metaKey:true},{shiftKey:true},{altKey:true},{button:1},{defaultPrevented:true}]){let blocked=false;const before=c.url().href;c.handlers.click({...modifier,target:{closest:()=>titleLink},preventDefault(){blocked=true;}});assert.equal(blocked,false);assert.equal(c.url().href,before);}
 assert.equal(c.document.activeElement,undefined,'initial loading does not move focus');
 const target=c.elements.detail.children.find(x=>x.tag==='ul').children[0].children[0];let prevented=false;c.handlers.click({button:0,detail:0,target:{closest:()=>target},preventDefault(){prevented=true;}});assert.equal(prevented,true);assert.equal(c.url().searchParams.get('q'),'ticket');assert.equal(c.url().searchParams.get('app'),'ticket-audit');
 assert.equal(c.document.activeElement?.id,'app-detail-title','detail navigation moves focus to its heading');assert.equal(c.document.activeElement,c.elements.detail.children[0]);assert.equal(c.document.activeElement.tabIndex,-1);assert.equal(c.document.activeElement.focusOptions.preventScroll,true);
 for(const native of ['target','download']){const before=c.url().href,focused=c.document.activeElement;let blocked=false;if(native==='target')titleLink.target='_blank';else titleLink.attributes.download='';c.handlers.click({button:0,target:{closest:()=>titleLink},preventDefault(){blocked=true;}});assert.equal(blocked,false,native+' keeps native behavior');assert.equal(c.url().href,before);assert.equal(c.document.activeElement,focused);titleLink.target='';delete titleLink.attributes.download;}
 c.elements.search.value='finance';c.elements.search.events.input();assert.equal(c.url().searchParams.get('q'),'finance');assert.equal(c.url().searchParams.has('app'),false);assert.equal(c.elements.detail.hidden,true);assert.match(c.elements.status.textContent,/1 \/ 3 \/ 1$/);
 c.go('https://example.test/registry-explorer.html?q=ticket&app=ticket-triage');c.handlers.popstate();assert.equal(c.elements.search.value,'ticket');assert.equal(c.elements.detail.hidden,false);assert.match(c.elements.status.textContent,/2 \/ 3 \/ 2$/);
 c.elements.search.value='';c.elements.search.events.input();assert.equal(c.url().searchParams.has('q'),false);assert.match(c.elements.status.textContent,/3 \/ 3 \/ 3$/);
 for(const lang of ['pt','es','fr','de','en']){c.elements.language.value=lang;c.elements.language.events.change();assert.equal(c.document.documentElement.lang,lang==='pt'?'pt-BR':lang);assert.equal(c.elements.discovery.href,'https://ziontechgroup.com/'+lang+'/discovery/');assert.equal(c.url().searchParams.get('lang'),lang);}
 const bounded=await run('https://example.test/registry-explorer.html?q='+('x'.repeat(250)));assert.equal(bounded.elements.search.value.length,200);
 bounded.elements.search.value='x'.repeat(250);bounded.elements.search.events.input();assert.equal(bounded.elements.search.value.length,200);assert.equal(bounded.url().searchParams.get('q').length,200);
 c.elements.search.value='support ';c.elements.search.events.input();assert.equal(c.elements.search.value,'support ');c.elements.search.value+='ticket';c.elements.search.events.input();assert.match(c.elements.status.textContent,/2 \/ 3 \/ 2$/);
 for(const unsafe of ['javascript:alert(1)','http://example.test/','https://name:password@example.test/','https://name@example.test/','data:text/html,test','relative-route','not a URL',null]){const safe=await run('https://example.test/registry-explorer.html?app=ticket-triage','ok',unsafe);assert.equal(safe.elements.detail.children[3].children[2].href,'https://ziontechgroup.com/ticket-triage/');}
 for(const mode of ['duplicate','offline']){const e=await run('https://example.test/registry-explorer.html',mode);assert.equal(e.elements.retry.hidden,false);assert.match(e.elements.status.textContent,/could not be verified or loaded/);assert.equal((e.elements.results?.children.length||0),0);}
 console.log('PASS: initial search, shared links, app navigation, search reset, Back/Forward, clear, bounded query, duplicate and offline fallback, five-language Discovery routing, declared HTTPS routes, native modified clicks, bounded typed query, multiword search, focused detail heading and native target/download links');
})().catch(e=>{console.error(e);process.exitCode=1;});
