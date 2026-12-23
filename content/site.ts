import {identity} from './academy'
import {programs,subjects} from './programs'
import {faculty,results} from './people'
import {teaching,gallery} from './life'

// Server-side boundary. A future data source need only return this shape.
export function getSite(){
  return {
    identity, programs, subjects, gallery, teaching, faculty, results,
    about:{
      title:'Evening tuition for', emphasis:'Classes 8 to 12.',
      paragraphs:[
        'At Keystone, students bring the questions they couldn’t ask in class. Our teachers work through each step with them, from the first line of an equation to the final draft of an essay.',
        'A regular evening routine gives students time to practise, ask for individual guidance and revisit a difficult topic before moving on.'
      ],
      facultyNote:'Our teaching team includes senior educators with experience at APS schools. Keystone is independent and has no official affiliation with APS.',
      statistics:[
        {value:3, label:'Years of teaching'},
        {value:100, suffix:'+', label:'Students'},
        {value:10, prefix:'≈', label:'Educators'},
        {value:programs.length, label:'Academic levels'}
      ]
    },
    hours:{start:'4:00 PM',end:'8:00 PM',breaks:'Prayer breaks are provided during the evening schedule and follow local prayer times.'},
    location:{
      phone:'+92 300 0000001', address:'Near Chur Chowk, Rawalpindi, Punjab, Pakistan.',
      area:'Chur Chowk area', city:'Rawalpindi', phoneVerified:false, addressVerified:false
    },
    mode:'demo' as 'demo'|'live'
  }
}
export type Site=ReturnType<typeof getSite>
