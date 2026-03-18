// vanderbilt/schemas/parent-followup.ts

import { ParentInitialVanderbilt } from './parent-initial';

export const ParentFollowUpVanderbilt = {
  ...ParentInitialVanderbilt,
  id: "parent-followup",
  title: "Vanderbilt ADHD Parent Rating Scale – Follow-Up",
  type: "followup"
};