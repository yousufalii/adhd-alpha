export const ADHD_SYMPTOMS = {
  inattention: {
    label: "Inattention",
    color: "violet",
    symptoms: [
      "Fails to give close attention to details or makes careless mistakes",
      "Has difficulty sustaining attention in tasks or activities",
      "Does not seem to listen when spoken to directly",
      "Does not follow through on instructions and fails to finish tasks",
      "Has difficulty organizing tasks and activities",
      "Avoids or dislikes tasks requiring sustained mental effort",
      "Loses things necessary for tasks or activities",
      "Is easily distracted by extraneous stimuli",
      "Is forgetful in daily activities"
    ]
  },
  hyperactivity: {
    label: "Hyperactivity/Impulsivity",
    color: "orange",
    symptoms: [
      "Fidgets with hands or feet or squirms in seat",
      "Leaves seat when remaining seated is expected",
      "Runs about or climbs excessively (restlessness in teens)",
      "Has difficulty playing or engaging in leisure activities quietly",
      "Is 'on the go' or acts as if 'driven by a motor'",
      "Talks excessively",
      "Blurts out answers before questions are completed",
      "Has difficulty awaiting turn",
      "Interrupts or intrudes on others"
    ]
  },
  oppositional: {
    label: "ODD",
    color: "rose",
    symptoms: [
      "Loses temper",
      "Actively defies or refuses to comply with requests",
      "Argues with adults",
      "Deliberately annoys people",
      "Blames others for mistakes or misbehavior",
      "Is touchy or easily annoyed",
      "Is angry and resentful",
      "Is spiteful or vindictive"
    ]
  },
  anxiety: {
    label: "Anxiety",
    color: "blue",
    symptoms: [
      "Is fearful, anxious, or worried",
      "Is self-conscious or easily embarrassed",
      "Is afraid to try new things",
      "Feels worthless or inferior",
      "Blames self for problems; feels guilty",
      "Feels lonely, unwanted, or unloved"
    ]
  },
  depression: {
    label: "Depression (PHQ-9)",
    color: "indigo",
    symptoms: [
      "Little interest or pleasure in doing things",
      "Feeling down, depressed, or hopeless",
      "Trouble falling or staying asleep, or sleeping too much",
      "Feeling tired or having little energy",
      "Poor appetite or overeating",
      "Feeling bad about yourself or that you are a failure or have let yourself or your family down",
      "Trouble concentrating on things, such as reading or watching television",
      "Moving or speaking so slowly that other people could have noticed, or being so fidgety or restless that you have been moving around a lot more than usual",
      "Thoughts that you would be better off dead, or of hurting yourself in some way"
    ]
  }
};

export const SIDE_EFFECTS = [
  { name: "Decreased appetite", category: "appetite" },
  { name: "Stomach ache", category: "physical" },
  { name: "Headache", category: "physical" },
  { name: "Trouble sleeping", category: "sleep" },
  { name: "Irritability", category: "mood" },
  { name: "Anxiety", category: "mood" },
  { name: "Sadness", category: "mood" },
  { name: "Dizziness", category: "physical" },
  { name: "Fatigue", category: "physical" },
  { name: "Tics", category: "physical" },
  { name: "Drowsiness", category: "physical" },
  { name: "Weight loss", category: "physical" }
];