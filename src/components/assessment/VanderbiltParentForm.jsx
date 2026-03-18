export const VANDERBILT_PARENT_QUESTIONS = [
  // Inattention (1-9)
  { id: "1", text: "Does not pay attention to details or makes careless mistakes with, for example, homework", subscale: "inattention" },
  { id: "2", text: "Has difficulty keeping attention to what needs to be done", subscale: "inattention" },
  { id: "3", text: "Does not seem to listen when spoken to directly", subscale: "inattention" },
  { id: "4", text: "Does not follow through when given directions and fails to finish activities (not due to refusal or failure to understand)", subscale: "inattention" },
  { id: "5", text: "Has difficulty organizing tasks and activities", subscale: "inattention" },
  { id: "6", text: "Avoids, dislikes, or does not want to start tasks that require ongoing mental effort", subscale: "inattention" },
  { id: "7", text: "Loses things necessary for tasks or activities (toys, assignments, pencils, or books)", subscale: "inattention" },
  { id: "8", text: "Is easily distracted by noises or other stimuli", subscale: "inattention" },
  { id: "9", text: "Is forgetful in daily activities", subscale: "inattention" },
  
  // Hyperactivity/Impulsivity (10-18)
  { id: "10", text: "Fidgets with hands or feet or squirms in seat", subscale: "hyperactivity" },
  { id: "11", text: "Leaves seat when remaining seated is expected", subscale: "hyperactivity" },
  { id: "12", text: "Runs about or climbs too much when remaining seated is expected", subscale: "hyperactivity" },
  { id: "13", text: "Has difficulty playing or beginning quiet play activities", subscale: "hyperactivity" },
  { id: "14", text: "Is \"on the go\" or often acts as if \"driven by a motor\"", subscale: "hyperactivity" },
  { id: "15", text: "Talks too much", subscale: "hyperactivity" },
  { id: "16", text: "Blurts out answers before questions have been completed", subscale: "hyperactivity" },
  { id: "17", text: "Has difficulty waiting his or her turn", subscale: "hyperactivity" },
  { id: "18", text: "Interrupts or intrudes in on others' conversations and/or activities", subscale: "hyperactivity" },
  
  // Oppositional Defiant (19-26)
  { id: "19", text: "Argues with adults", subscale: "oppositional_defiant" },
  { id: "20", text: "Loses temper", subscale: "oppositional_defiant" },
  { id: "21", text: "Actively defies or refuses to go along with adults' requests or rules", subscale: "oppositional_defiant" },
  { id: "22", text: "Deliberately annoys people", subscale: "oppositional_defiant" },
  { id: "23", text: "Blames others for his or her mistakes or misbehaviors", subscale: "oppositional_defiant" },
  { id: "24", text: "Is touchy or easily annoyed by others", subscale: "oppositional_defiant" },
  { id: "25", text: "Is angry or resentful", subscale: "oppositional_defiant" },
  { id: "26", text: "Is spiteful and wants to get even", subscale: "oppositional_defiant" },
  
  // Conduct Disorder (27-40)
  { id: "27", text: "Bullies, threatens, or intimidates others", subscale: "conduct" },
  { id: "28", text: "Starts physical fights", subscale: "conduct" },
  { id: "29", text: "Lies to get out of trouble or to avoid obligations", subscale: "conduct" },
  { id: "30", text: "Is truant from school (skips school) without permission", subscale: "conduct" },
  { id: "31", text: "Is physically cruel to people", subscale: "conduct" },
  { id: "32", text: "Has stolen things that have value", subscale: "conduct" },
  { id: "33", text: "Deliberately destroys others' property", subscale: "conduct" },
  { id: "34", text: "Has used a weapon that could cause serious harm (bat, knife, brick, gun)", subscale: "conduct" },
  { id: "35", text: "Is physically cruel to animals", subscale: "conduct" },
  { id: "36", text: "Has deliberately set fires to cause damage", subscale: "conduct" },
  { id: "37", text: "Has broken into someone else's home, business, or car", subscale: "conduct" },
  { id: "38", text: "Has stayed out at night without permission", subscale: "conduct" },
  { id: "39", text: "Has run away from home overnight", subscale: "conduct" },
  { id: "40", text: "Has forced someone into sexual activity", subscale: "conduct" },
  
  // Anxiety/Depression (41-47)
  { id: "41", text: "Is fearful, anxious, or worried", subscale: "anxiety_depression" },
  { id: "42", text: "Is afraid to try new things for fear of making mistakes", subscale: "anxiety_depression" },
  { id: "43", text: "Feels worthless or inferior", subscale: "anxiety_depression" },
  { id: "44", text: "Blames self for problems; feels guilty", subscale: "anxiety_depression" },
  { id: "45", text: "Feels lonely, unwanted, or unloved; complains that \"no one loves him or her\"", subscale: "anxiety_depression" },
  { id: "46", text: "Is sad, unhappy, or depressed", subscale: "anxiety_depression" },
  { id: "47", text: "Is self-conscious or easily embarrassed", subscale: "anxiety_depression" }
];

export const VANDERBILT_PERFORMANCE_QUESTIONS = [
  { id: "p1", text: "Reading", category: "Academic Performance" },
  { id: "p2", text: "Mathematics", category: "Academic Performance" },
  { id: "p3", text: "Written expression", category: "Academic Performance" },
  { id: "p4", text: "Relationship with peers", category: "Classroom Behavior" },
  { id: "p5", text: "Following directions", category: "Classroom Behavior" },
  { id: "p6", text: "Disrupting class", category: "Classroom Behavior" },
  { id: "p7", text: "Assignment completion", category: "Classroom Behavior" },
  { id: "p8", text: "Organizational skills", category: "Classroom Behavior" }
];

export const ANSWER_OPTIONS = [
  { value: 0, label: "Never" },
  { value: 1, label: "Occasionally" },
  { value: 2, label: "Often" },
  { value: 3, label: "Very Often" }
];

export const PERFORMANCE_OPTIONS = [
  { value: 1, label: "Excellent" },
  { value: 2, label: "Above Average" },
  { value: 3, label: "Average" },
  { value: 4, label: "Somewhat of a Problem" },
  { value: 5, label: "Problematic" }
];