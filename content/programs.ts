export const subjects = {
  english:'English', urdu:'Urdu', islam:'Islamiat', maths:'Mathematics',
  physics:'Physics', chemistry:'Chemistry', computing:'Computer Science'
}

export type Program = {
  object: string
  grade: number
  level: string
  description: string
  subjects: (keyof typeof subjects)[]
}

export const programs: Program[] = [
  {grade:8, object:'The armillary sphere', level:'Middle school',
    description:'Build confidence with fractions, equations and written expression. Students work through examples together, then try a fresh problem on their own.',
    subjects:['maths','english','urdu','islam','computing']},
  {grade:9, object:'Newton’s cradle', level:'Secondary school',
    description:'Get to grips with secondary science and mathematics. Lessons connect classroom theory to worked examples and the steps expected in a board exam.',
    subjects:['maths','physics','chemistry','computing','english','urdu','islam']},
  {grade:10, object:'The benzene ring', level:'Secondary school',
    description:'Revisit difficult chapters and practise answering past-paper questions. Timed exercises help students decide how much detail each question needs.',
    subjects:['maths','english','urdu','physics','chemistry','computing']},
  {grade:11, object:'An electromagnetic wave', level:'Higher secondary',
    description:'Make the transition to intermediate study. Teachers break complex ideas into smaller steps and help students connect new concepts across their chosen subjects.',
    subjects:['physics','maths','computing','chemistry','english','urdu','islam']},
  {grade:12, object:'The trefoil knot', level:'Higher secondary',
    description:'Work through multi-step problems, refine longer written answers and plan revision around the topics that need the most attention before final exams.',
    subjects:['physics','chemistry','maths','computing','english','urdu']},
]
