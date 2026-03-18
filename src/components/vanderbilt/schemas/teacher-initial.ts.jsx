// vanderbilt/schemas/teacher-initial.ts

export const TeacherInitialVanderbilt = {
  id: "teacher-initial",
  title: "Vanderbilt ADHD Teacher Rating Scale – Initial",
  respondentRole: "teacher",
  type: "initial",

  scale: [
    { value: 0, label: "Never" },
    { value: 1, label: "Occasionally" },
    { value: 2, label: "Often" },
    { value: 3, label: "Very Often" }
  ],

  domains: {
    inattentive: { label: "Inattention", items: [1,2,3,4,5,6,7,8,9], threshold: 6 },
    hyperactive: { label: "Hyperactivity / Impulsivity", items: [10,11,12,13,14,15,16,17,18], threshold: 6 },
    oppositional: { label: "Oppositional Defiant", items: [19,20,21,22,23,24,25,26], threshold: 4 },
    anxietyDepression: { label: "Anxiety / Depression", items: [27,28,29,30,31,32,33], threshold: 3 }
  },

  performanceItems: [34,35,36,37,38,39,40,41],

  questions: [
    { id: 1, text: "Fails to give attention to details or makes careless mistakes" },
    { id: 2, text: "Has difficulty sustaining attention" },
    { id: 3, text: "Does not seem to listen when spoken to directly" },
    { id: 4, text: "Does not follow through on instructions" },
    { id: 5, text: "Has difficulty organizing tasks" },
    { id: 6, text: "Avoids tasks requiring sustained mental effort" },
    { id: 7, text: "Loses things necessary for tasks" },
    { id: 8, text: "Is easily distracted" },
    { id: 9, text: "Is forgetful in daily activities" },

    { id: 10, text: "Fidgets or squirms in seat" },
    { id: 11, text: "Leaves seat when remaining seated is expected" },
    { id: 12, text: "Runs about or climbs excessively" },
    { id: 13, text: "Has difficulty playing or working quietly" },
    { id: 14, text: "Is 'on the go' or acts as if 'driven by a motor'" },
    { id: 15, text: "Talks excessively" },
    { id: 16, text: "Blurts out answers" },
    { id: 17, text: "Has difficulty waiting turn" },
    { id: 18, text: "Interrupts or intrudes on others" },

    { id: 19, text: "Argues with adults" },
    { id: 20, text: "Loses temper" },
    { id: 21, text: "Actively defies or refuses to comply" },
    { id: 22, text: "Deliberately annoys people" },
    { id: 23, text: "Blames others for mistakes" },
    { id: 24, text: "Is touchy or easily annoyed" },
    { id: 25, text: "Is angry or resentful" },
    { id: 26, text: "Is spiteful or vindictive" },

    { id: 27, text: "Is fearful or anxious" },
    { id: 28, text: "Is afraid to try new things" },
    { id: 29, text: "Feels worthless or inferior" },
    { id: 30, text: "Blames self, feels guilty" },
    { id: 31, text: "Feels lonely or unwanted" },
    { id: 32, text: "Is sad or depressed" },
    { id: 33, text: "Complains of aches or pains" },

    { id: 34, text: "Academic performance" },
    { id: 35, text: "Reading" },
    { id: 36, text: "Mathematics" },
    { id: 37, text: "Written expression" },
    { id: 38, text: "Relationship with peers" },
    { id: 39, text: "Following directions" },
    { id: 40, text: "Disrupting class" },
    { id: 41, text: "Assignment completion" }
  ]
};