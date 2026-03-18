// vanderbilt/schemas/parent-initial.ts

export const ParentInitialVanderbilt = {
  id: "parent-initial",
  title: "Vanderbilt ADHD Parent Rating Scale – Initial",
  respondentRole: "parent",
  type: "initial",
  scale: [
    { value: 0, label: "Never" },
    { value: 1, label: "Occasionally" },
    { value: 2, label: "Often" },
    { value: 3, label: "Very Often" }
  ],

  domains: {
    inattentive: {
      label: "Inattention",
      items: [1,2,3,4,5,6,7,8,9],
      threshold: 6
    },
    hyperactive: {
      label: "Hyperactivity / Impulsivity",
      items: [10,11,12,13,14,15,16,17,18],
      threshold: 6
    },
    oppositional: {
      label: "Oppositional Defiant",
      items: [19,20,21,22,23,24,25,26],
      threshold: 4
    },
    conduct: {
      label: "Conduct Disorder",
      items: [27,28,29,30,31,32,33,34],
      threshold: 3
    },
    anxietyDepression: {
      label: "Anxiety / Depression",
      items: [35,36,37,38,39,40],
      threshold: 3
    }
  },

  performanceItems: [41,42,43,44,45,46,47,48],

  questions: [
    { id: 1, text: "Does not pay attention to details or makes careless mistakes" },
    { id: 2, text: "Has difficulty sustaining attention to tasks" },
    { id: 3, text: "Does not seem to listen when spoken to directly" },
    { id: 4, text: "Does not follow through on instructions" },
    { id: 5, text: "Has difficulty organizing tasks and activities" },
    { id: 6, text: "Avoids or dislikes tasks requiring sustained mental effort" },
    { id: 7, text: "Loses things necessary for tasks or activities" },
    { id: 8, text: "Is easily distracted by extraneous stimuli" },
    { id: 9, text: "Is forgetful in daily activities" },

    { id: 10, text: "Fidgets with hands or feet or squirms in seat" },
    { id: 11, text: "Leaves seat when remaining seated is expected" },
    { id: 12, text: "Runs about or climbs excessively" },
    { id: 13, text: "Has difficulty playing quietly" },
    { id: 14, text: "Is 'on the go' or acts as if 'driven by a motor'" },
    { id: 15, text: "Talks excessively" },
    { id: 16, text: "Blurts out answers before questions are completed" },
    { id: 17, text: "Has difficulty waiting turn" },
    { id: 18, text: "Interrupts or intrudes on others" },

    { id: 19, text: "Argues with adults" },
    { id: 20, text: "Loses temper" },
    { id: 21, text: "Actively defies or refuses to comply with requests" },
    { id: 22, text: "Deliberately annoys people" },
    { id: 23, text: "Blames others for mistakes or misbehavior" },
    { id: 24, text: "Is touchy or easily annoyed" },
    { id: 25, text: "Is angry or resentful" },
    { id: 26, text: "Is spiteful or vindictive" },

    { id: 27, text: "Bullies, threatens, or intimidates others" },
    { id: 28, text: "Initiates physical fights" },
    { id: 29, text: "Has used a weapon that can cause serious harm" },
    { id: 30, text: "Is physically cruel to people" },
    { id: 31, text: "Has stolen while confronting a victim" },
    { id: 32, text: "Has forced someone into sexual activity" },
    { id: 33, text: "Has deliberately destroyed others' property" },
    { id: 34, text: "Has broken into someone else's house or car" },

    { id: 35, text: "Is fearful, anxious, or worried" },
    { id: 36, text: "Is afraid to try new things for fear of making mistakes" },
    { id: 37, text: "Feels worthless or inferior" },
    { id: 38, text: "Blames self for problems, feels guilty" },
    { id: 39, text: "Feels lonely, unwanted, or unloved" },
    { id: 40, text: "Is sad, unhappy, or depressed" },

    { id: 41, text: "Overall school performance" },
    { id: 42, text: "Reading" },
    { id: 43, text: "Writing" },
    { id: 44, text: "Mathematics" },
    { id: 45, text: "Relationship with parents" },
    { id: 46, text: "Relationship with siblings" },
    { id: 47, text: "Relationship with peers" },
    { id: 48, text: "Participation in organized activities" }
  ]
};