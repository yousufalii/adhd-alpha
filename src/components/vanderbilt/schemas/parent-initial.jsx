
export const ParentInitialVanderbilt = {
  symptomDomains: {
    inattention: {
      questions: ["q1", "q2", "q3", "q4", "q5", "q6", "q7", "q8", "q9"],
      threshold: 6
    },
    hyperactivity: {
      questions: ["q10", "q11", "q12", "q13", "q14", "q15", "q16", "q17", "q18"],
      threshold: 6
    },
    combined: {
      questions: ["q1", "q2", "q3", "q4", "q5", "q6", "q7", "q8", "q9", "q10", "q11", "q12", "q13", "q14", "q15", "q16", "q17", "q18"],
      threshold: 12
    },
    oppositional_defiant: {
      questions: ["q19", "q20", "q21", "q22", "q23", "q24", "q25", "q26"],
      threshold: 4
    },
    conduct_disorder: {
      questions: ["q27", "q28", "q29", "q30", "q31", "q32", "q33", "q34", "q35", "q36", "q37", "q38", "q39", "q40"],
      threshold: 3
    },
    anxiety_depression: {
      questions: ["q41", "q42", "q43", "q44", "q45", "q46", "q47"],
      threshold: 3
    }
  },
  performanceItems: ["p1", "p2", "p3", "p4", "p5", "p6", "p7", "p8"]
};
