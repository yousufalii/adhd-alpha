export function compareParentTeacher(parent, teacher) {
  const domainDiscrepancies = {};

  // Compare only domains that exist in BOTH assessments
  const parentDomains = Object.keys(parent.domainScores);
  const teacherDomains = Object.keys(teacher.domainScores);
  const commonDomains = parentDomains.filter(d => teacherDomains.includes(d));

  commonDomains.forEach(domain => {
    const parentScore = parent.domainScores[domain];
    const teacherScore = teacher.domainScores[domain] || 0;
    const difference = parentScore - teacherScore;

    let discrepancyLevel = "none";
    if (Math.abs(difference) >= 2) discrepancyLevel = "moderate";
    if (Math.abs(difference) >= 4) discrepancyLevel = "significant";

    let settingPattern = "consistent";

    if (parent.thresholdsMet[domain] && !teacher.thresholdsMet[domain]) {
      settingPattern = "home-predominant";
    } else if (!parent.thresholdsMet[domain] && teacher.thresholdsMet[domain]) {
      settingPattern = "school-predominant";
    }

    domainDiscrepancies[domain] = {
      parentScore,
      teacherScore,
      difference,
      discrepancyLevel,
      settingPattern
    };
  });

  const functionalDiscrepancy = {
    parentImpairment: parent.performance.impairmentPresent,
    teacherImpairment: teacher.performance.impairmentPresent,
    mismatch:
      parent.performance.impairmentPresent !==
      teacher.performance.impairmentPresent
  };

  return {
    domainDiscrepancies,
    functionalDiscrepancy
  };
}