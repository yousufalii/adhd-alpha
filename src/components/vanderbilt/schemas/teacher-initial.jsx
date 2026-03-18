
export const TeacherInitialVanderbilt = {
  symptomDomains: {
    inattention: {
      questions: ["t1", "t2", "t3", "t4", "t5", "t6", "t7", "t8", "t9"],
      threshold: 6
    },
    hyperactivity: {
      questions: ["t10", "t11", "t12", "t13", "t14", "t15", "t16", "t17", "t18"],
      threshold: 6
    },
    combined: {
      questions: ["t1", "t2", "t3", "t4", "t5", "t6", "t7", "t8", "t9", "t10", "t11", "t12", "t13", "t14", "t15", "t16", "t17", "t18"],
      threshold: 12
    },
    oppositional_defiant: {
      questions: ["t19", "t20", "t21", "t22", "t23", "t24", "t25", "t26"],
      threshold: 4
    },
    anxiety_depression: {
      questions: ["t27", "t28", "t29", "t30", "t31", "t32", "t33", "t34", "t35"],
      threshold: 3
    }
  },
  performanceItems: ["tp1", "tp2", "tp3", "tp4", "tp5", "tp6", "tp7", "tp8"]
};
