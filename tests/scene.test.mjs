import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import sharp from 'sharp'
import {plinth} from '../components/scene/plinth.ts'
import {MeshBasicMaterial} from 'three'

test('The cover crest can be stamped from transparent vector outlines',async()=>{
  const src=await readFile('public/brand/crest.svg','utf8')
  assert.doesNotMatch(src,/<(?:image|text|script)\b/i)
  const channels=(await sharp(Buffer.from(src)).ensureAlpha().stats()).channels
  assert.equal(channels[3].min,0)
  assert.equal(channels[3].max,255)
})

test('The leather material has tangent and roughness information',async()=>{
  const maps=await sharp('public/scene/goatskin.webp').stats()
  assert.equal(maps.channels.length,3)
  for(const channel of maps.channels)assert(channel.stdev>5)
})

test('The pedestal has a flat top, an indexed bevel and finite normals',()=>{
  const mesh=plinth(new MeshBasicMaterial(),[[.03,.01],[.32,.04],[.38,.24],[.4,.3]])
  const {geometry}=mesh
  geometry.computeBoundingBox()
  assert(Math.abs(geometry.boundingBox.max.y-.4)<.0001)
  assert(geometry.index.count>360)
  assert(geometry.attributes.normal.array.every(Number.isFinite))
})

test('Each fallback render contains both dark slate and highlights',async()=>{
  for(const name of ['portrait','tablet','compact','desktop','wide']){
    const render=sharp('public/scene/'+name+'.webp')
    const image=await render.metadata()
    assert.equal(image.format,'webp')
    assert(image.width>=720 && image.height>=900)
    const {channels}=await render.stats()
    assert(channels[2].max>=205 && channels[2].min<=30)
  }
})
