import {readFileSync, writeFileSync, unlinkSync} from 'node:fs';
import {gzipSync} from 'node:zlib';

// Keep the audited export unchanged in Git; publish its lossless compressed form.
export default function wikiBuildAssets() {
  return {name:'wiki-build-assets', hooks:{'astro:build:done':({dir})=>{
    const source=new URL('wiki-assets/data.json',dir);
    const bytes=readFileSync(source);
    writeFileSync(new URL('wiki-assets/data.json.gz',dir),gzipSync(bytes,{level:9}));
    unlinkSync(source);
  }}};
}
