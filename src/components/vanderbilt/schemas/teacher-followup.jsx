export const TeacherFollowupVanderbilt = {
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
    }
  },
  performanceItems: ["tp1", "tp2", "tp3", "tp4", "tp5", "tp6", "tp7", "tp8"]
};