import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,mkdirSync,writeFileSync,readFileSync,existsSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {gzipSync,gunzipSync} from 'node:zlib';
import wikiBuildAssets from '../wiki-build-assets.mjs';
import {loadData} from '../../public/wiki-assets/shared.js';

const data={schemaVersion:1,meta:{},events:[{body:'All history: café — “unchanged”.'}],editors:[]};
test('build publishes a smaller lossless archive without a duplicate raw file',()=>{
 const root=mkdtempSync(path.join(tmpdir(),'wiki-build-'));
 try {
  mkdirSync(path.join(root,'wiki-assets'));const bytes=Buffer.from(JSON.stringify(data).repeat(20));
  writeFileSync(path.join(root,'wiki-assets/data.json'),bytes);
  writeFileSync(path.join(root,'wiki-assets/other.txt'),'unchanged');
  wikiBuildAssets().hooks['astro:build:done']({dir:pathToFileURL(root+path.sep)});
  const packed=readFileSync(path.join(root,'wiki-assets/data.json.gz'));
  assert.deepEqual(gunzipSync(packed),bytes);assert.ok(packed.length<bytes.length);
  assert.equal(existsSync(path.join(root,'wiki-assets/data.json')),false);
  assert.equal(readFileSync(path.join(root,'wiki-assets/other.txt'),'utf8'),'unchanged');
 }finally{assert.equal(path.dirname(path.resolve(root)),path.resolve(tmpdir()));rmSync(root,{recursive:true,force:true});}
});
test('reader bypasses stale CDN keys, decodes complete gzip and falls back to raw development data',async t=>{
 const original=globalThis.fetch;const calls=[];
 let clock=100;t.mock.method(Date,'now',()=>clock++);
 try {
  globalThis.fetch=async url=>{calls.push(url);return new Response(gzipSync(Buffer.from(JSON.stringify(data))));};
  assert.deepEqual(await loadData(),data);assert.deepEqual(calls,['/wiki-assets/data.json.gz?load=2s']);
  calls.length=0;
  globalThis.fetch=async url=>{calls.push(url);return url.split('?')[0].endsWith('.gz')?new Response('',{status:404}):Response.json(data);};
  assert.deepEqual(await loadData(),data);assert.deepEqual(calls,['/wiki-assets/data.json.gz?load=2t','/wiki-assets/data.json?load=2t']);
  globalThis.fetch=async()=>new Response('corrupt archive');
  await assert.rejects(loadData());
 }finally{globalThis.fetch=original;}
});
