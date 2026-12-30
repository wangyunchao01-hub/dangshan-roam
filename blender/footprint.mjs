// Read-only contract at the Three.js / Blender boundary. Geometry in metres.
import {writeFileSync} from 'node:fs'
import {flower,petals,bridges} from '../src/landmark-plan.js'
const doc={flower,petals:petals.map(({a,l,w})=>({a,l,w})),north:bridges[0]}
writeFileSync(new URL('./footprint.json',import.meta.url),JSON.stringify(doc,null,2)+'\n')
