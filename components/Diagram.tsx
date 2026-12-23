import Image from 'next/image'
import type {Program} from '@/content/programs'

// Rendered from the live meshes by scripts/studies.mjs. The caption in
// Academics identifies the model, including when animation is disabled.
export default function Diagram({grade}:Pick<Program,'grade'>){
  return <Image src={'/scene/study-'+grade+'.webp'} width={896} height={800}
    alt="" className="diagram" unoptimized />
}
