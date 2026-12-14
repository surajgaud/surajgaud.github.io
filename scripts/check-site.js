import assert from 'node:assert/strict'
import { readFileSync, readdirSync, existsSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import vm from 'node:vm'

const read = path => readFileSync(path, 'utf8')
const pages = ['index.html', 'journal.html', 'blog.html', ...readdirSync('essays').filter(f=>f.endsWith('.html')).map(f=>'essays/'+f)]
for (const page of pages) {
    const html = read(page)
    assert.equal(html.match(/<h1\b/g)?.length, 1, page)
    for(const [,json] of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) JSON.parse(json)
    for(const [,link] of html.matchAll(/\b(?:src|href|srcset)="([^"]+)"/g)) {
        if (/^(https:|mailto:)/.test(link)) continue
        const [path,id] = link.split('#')
        const file = path ? resolve(dirname(page),path) : page
        assert(existsSync(file), page+' missing '+link)
        if(id) assert(read(file).includes('id="'+id+'"'), page+' missing anchor '+link)
    }
    if (page.startsWith('essays/')) {
        assert(read('index.html').includes('href="'+page+'"'), page+' missing from homepage')
        assert(read('journal.html').includes('href="'+page+'"'), page+' missing from journal')
    }
}

// Exercise production counting with a fake transport so tests never register a visit.
const script = new vm.Script(read('site.js'))
const values = new Map()
const operations = []
const production = 'https://surajgaud.github.io'
async function visit(origin = production, privacy = false, fail = false) {
    const visits = {hidden:true}
    const context = {
        document: {
            documentElement:{}, visibilityState:'visible', addEventListener(){}, removeEventListener(){},
            querySelector: id => id==='#visits'?visits:{addEventListener(){}}
        },
        navigator: {globalPrivacyControl:privacy},
        location: {origin}, getComputedStyle:()=>({}), matchMedia:()=>({addEventListener(){}}),
        localStorage:{getItem:key=>values.get(key),setItem:(key,value)=>values.set(key,value)},
        AbortSignal,
        async fetch(url,options) {
            operations.push(new URL(url).pathname.split('/')[1])
            assert.equal(options.referrerPolicy,'no-referrer')
            assert.equal(options.credentials,'omit')
            if(fail) throw Error('offline')
            return {ok:true,json:async()=>({value:1234})}
        }
    }
    script.runInNewContext(context)
    await new Promise(resolve=>setImmediate(resolve))
    return visits
}
assert((await visit('http://localhost:4173')).hidden)
assert((await visit(production,true)).hidden)
assert.equal((await visit()).textContent,'1,234 site visits')
await visit()
values.set('sg-visit',String(Date.now()-31*60000))
await visit()
assert((await visit(production,false,true)).hidden)
assert.deepEqual(operations,['hit','get','hit','get'])
console.log('Verified',pages.length,'pages, local links, structured data and visit counting')
