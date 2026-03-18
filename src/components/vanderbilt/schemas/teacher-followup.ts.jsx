// vanderbilt/schemas/teacher-followup.ts

import { TeacherInitialVanderbilt } from './teacher-initial';

export const TeacherFollowUpVanderbilt = {
  ...TeacherInitialVanderbilt,
  id: "teacher-followup",
  title: "Vanderbilt ADHD Teacher Rating Scale – Follow-Up",
  type: "followup"
};