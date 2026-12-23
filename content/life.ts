export type Photograph = {
  src: string
  title: string
  alt: string
  focus: string
  origin: 'generated' | 'approved'
}

export const teaching:Photograph = {
  src:'/photos/life/teaching.webp', title:'An evening lesson',
  alt:'A teacher explains a right triangle at the chalkboard.',focus:'52% 42%',origin:'generated'
}

const archive:Photograph[] = [
  {src:'/photos/life/museum.webp',title:'A visit to the museum',focus:'36% 50%',
    alt:'Students examine a carved stone relief in a museum.',origin:'generated'},
  {src:'/photos/life/study.webp',title:'Working through a problem',focus:'50% 46%',
    alt:'Three students compare notes around a desk.',origin:'generated'},
  {src:'/photos/life/cricket.webp',title:'An afternoon of cricket',focus:'18% 50%',
    alt:'A batter plays a shot as friends field in a sunlit park.',origin:'generated'},
  {src:'/photos/life/classroom.webp',title:'In the classroom',focus:'47% 45%',
    alt:'Students listen to a lesson with notebooks open.',origin:'generated'},
  {src:'/photos/life/celebration.webp',title:'A moment to celebrate',focus:'52% 45%',
    alt:'Students laugh together below strings of courtyard bunting.',origin:'generated'}
]

export type Album={title:string; heading:string; emphasis:string; description:string; photos:Photograph[]}
const scene=(name:string,title:string,alt:string,focus='50% 50%'):Photograph=>({
  src:'/photos/life/'+name+'.webp',title,alt,focus,origin:'generated'
})
const [museum,study,cricket,classroom,celebration]=archive
export const gallery:Album[]=[
  {title:'Murree Trip',heading:'Beyond the',emphasis:'classroom.',
    description:'Learning extends beyond textbooks. Explore new places, build friendships, and create unforgettable memories.',
    photos:[scene('murree','Among the pines','Students follow a hillside path through the pine forest.'),
      scene('pines','Overlooking Murree','Green rooftops sit among trees along a mountain ridge.')]},
  {title:'Prayer Space',heading:'A moment',emphasis:'of peace.',
    description:"Dedicated prayer breaks and a peaceful environment that respects students' spiritual values.",
    photos:[scene('prayer','Evening light','Light falls across a blue carpet from arched prayer room windows.','37% 50%'),
      scene('window','Before prayer','Folded prayer rugs rest beside a lattice window.')]},
  {title:'Classroom Life',heading:'The daily',emphasis:'grind.',
    description:'Focused minds, challenging questions, and the determination to improve every day.',
    photos:[classroom,study,teaching]},
  {title:'Activities',heading:'Growing',emphasis:'together.',
    description:'Building confidence, teamwork, and meaningful connections beyond academics.',
    photos:[cricket,museum]},
  {title:'Achievements',heading:'Celebrating',emphasis:'excellence.',
    description:'Recognizing dedication, progress, and the achievements of our students.',
    photos:[scene('award','Recognition day','A student holds a certificate beside his teacher.'),celebration]}
]
