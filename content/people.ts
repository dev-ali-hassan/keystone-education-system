export type Teacher = {
  id: string
  name: string
  photo: string
  qualification: string
  years: number
  subjects: string[]
  background: string
  aps?: string
  intro: string
  status: 'demo' | 'verified'
}

export const faculty: Teacher[] = [
  {
    id: 'faculty-01',
    name: 'Faisal Mahmood',
    photo: '/photos/faculty/01.webp',
    qualification: 'MPhil Mathematics, B.Ed.',
    years: 22,
    subjects: ['Mathematics'],
    background: 'Faisal led a secondary mathematics department and taught algebra and calculus to intermediate students.',
    intro: 'Bring two different solutions to the same problem. We’ll compare the steps and see where each method saves time.',
    status: 'demo',
  },
  {
    id: 'faculty-02',
    name: 'Hina Farooq',
    photo: '/photos/faculty/02.webp',
    qualification: 'MA English Literature, B.Ed.',
    years: 11,
    subjects: ['English'],
    background: 'Hina taught secondary English and ran a writing workshop for students preparing for board exams.',
    intro: 'We revise one paragraph at a time. I ask students to read a draft aloud and mark the places where the meaning gets lost.',
    status: 'demo',
  },
  {
    id: 'faculty-03',
    name: 'Hamza Nadeem',
    photo: '/photos/faculty/03.webp',
    qualification: 'MSc Physics',
    years: 7,
    subjects: ['Physics', 'Mathematics'],
    background: 'Hamza began as a physics lab instructor before teaching mechanics and trigonometry at college level.',
    intro: 'Before we pick a formula, we sketch what’s moving and which forces act on it. That drawing often tells us what to do next.',
    status: 'demo',
  },
  {
    id: 'faculty-04',
    name: 'Samina Khalid',
    photo: '/photos/faculty/04.webp',
    qualification: 'MA Urdu, B.Ed.',
    years: 19,
    subjects: ['Urdu'],
    background: 'Samina taught Urdu language and literature across Classes 8 to 12 and coached a school poetry circle.',
    intro: 'I like to begin a ghazal with a single couplet. Once students can explain it in their own words, we look closely at the poet’s choices.',
    status: 'demo',
  },
  {
    id: 'faculty-05',
    name: 'Areeba Saeed',
    photo: '/photos/faculty/05.webp',
    qualification: 'BS Computer Science',
    years: 5,
    subjects: ['Computer Science'],
    background: 'Areeba worked as a software developer before leading programming classes for secondary students.',
    intro: 'We trace short programs on paper and predict the output. When the program behaves differently, we find the first line where our prediction went wrong.',
    status: 'demo',
  },
  {
    id: 'faculty-06',
    name: 'Tariq Iqbal',
    photo: '/photos/faculty/06.webp',
    qualification: 'MSc Chemistry, B.Ed.',
    years: 29,
    subjects: ['Chemistry'],
    background: 'Tariq taught higher secondary chemistry and coordinated practical assessments for intermediate classes.',
    intro: 'A balanced equation is easier to understand if you can picture the particles. We draw them on both sides, then count the atoms together.',
    status: 'demo',
  },
  {
    id: 'faculty-07',
    name: 'Nadia Rauf',
    photo: '/photos/faculty/07.webp',
    qualification: 'MA Islamic Studies, B.Ed.',
    years: 15,
    subjects: ['Islamiat', 'Urdu'],
    background: 'Nadia taught middle school Urdu and Islamiat before moving into secondary exam preparation.',
    intro: 'We talk through each passage, pause over unfamiliar words and practise writing a short answer supported by a relevant reference.',
    status: 'demo',
  },
  {
    id: 'faculty-08',
    name: 'Omar Siddiqui',
    photo: '/photos/faculty/08.webp',
    qualification: 'MPhil Computer Science',
    years: 12,
    subjects: ['Computer Science', 'Mathematics'],
    background: 'Omar taught introductory computing and discrete mathematics to first and second year college students.',
    intro: 'A classroom timetable makes a good first database. Students decide how to store lessons, then test whether their design catches a double booking.',
    status: 'demo',
  },
  {
    id: 'faculty-09',
    name: 'Sana Aftab',
    photo: '/photos/faculty/09.webp',
    qualification: 'MSc Chemistry',
    years: 8,
    subjects: ['Chemistry'],
    background: 'Sana taught secondary science and designed chemistry revision sessions for students entering Class 11.',
    intro: 'Students keep a small record of mistakes in their calculations. Each week we return to one example and work it through with different numbers.',
    status: 'demo',
  },
  {
    id: 'faculty-10',
    name: 'Bilal Aslam',
    photo: '/photos/faculty/10.webp',
    qualification: 'MPhil Physics, B.Ed.',
    years: 17,
    subjects: ['Physics'],
    background: 'Bilal taught physics to matric and intermediate classes and supervised school science projects.',
    intro: 'How long will a pendulum take to swing back? We make a prediction, measure several swings and use the difference to talk about experimental error.',
    status: 'demo',
  },
]

export type ResultGroup = {
  id: string
  grade: 9 | 10 | null
  year: number | null
  total: number
  students: { name: string; photo: string; marks: number; position: number }[]
  status: 'demo' | 'verified'
}

export const results: ResultGroup[] = [
  {
    id: 'results-01',
    grade: null,
    year: null,
    total: 1100,
    students: [
      { name: 'Marya', photo: '/photos/students/01.webp', marks: 1072, position: 1 },
      { name: 'Ahmed', photo: '/photos/students/02.webp', marks: 1050, position: 2 },
      { name: 'Ali', photo: '/photos/students/03.webp', marks: 1030, position: 3 },
    ],
    status: 'demo',
  },
  {
    id: 'results-02',
    grade: 9,
    year: 2024,
    total: 550,
    students: [
      { name: 'Hafsa', photo: '/photos/students/04.webp', marks: 532, position: 1 },
      { name: 'Zain', photo: '/photos/students/05.webp', marks: 526, position: 2 },
      { name: 'Eman', photo: '/photos/students/06.webp', marks: 511, position: 3 },
    ],
    status: 'demo',
  },
  {
    id: 'results-03',
    grade: 10,
    year: 2025,
    total: 1200,
    students: [
      { name: 'Saad', photo: '/photos/students/07.webp', marks: 1164, position: 1 },
      { name: 'Ayesha', photo: '/photos/students/08.webp', marks: 1142, position: 2 },
      { name: 'Huzaifa', photo: '/photos/students/09.webp', marks: 1129, position: 3 },
    ],
    status: 'demo',
  },
  {
    id: 'results-04', grade: 9, year: 2025, total: 550,
    students: [
      { name: 'Maham', photo: '/photos/students/10.webp', marks: 539, position: 1 },
      { name: 'Hassan', photo: '/photos/students/11.webp', marks: 527, position: 2 },
      { name: 'Fiza', photo: '/photos/students/12.webp', marks: 524, position: 3 },
    ],
    status: 'demo',
  },
  {
    id: 'results-05', grade: 10, year: 2024, total: 1100,
    students: [
      { name: 'Umair', photo: '/photos/students/13.webp', marks: 1062, position: 1 },
      { name: 'Zoya', photo: '/photos/students/14.webp', marks: 1041, position: 2 },
      { name: 'Ibrahim', photo: '/photos/students/15.webp', marks: 1032, position: 3 },
    ],
    status: 'demo',
  },
]
