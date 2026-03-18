export function scoreVanderbilt(schema, responses) {
  const domainScores = {};
  const thresholdsMet = {};

  // Score each symptom domain
  Object.entries(schema.symptomDomains).forEach(([domainName, domain]) => {
    // Count items rated 2 or 3 (Often or Very Often)
    const score = domain.questions.reduce((count, questionId) => {
      const value = responses[questionId] || 0;
      return count + (value >= 2 ? 1 : 0);
    }, 0);

    domainScores[domainName] = score;
    thresholdsMet[domainName] = score >= domain.threshold;
  });

  // Check performance impairment
  const impairedItemCount = schema.performanceItems.reduce((count, itemId) => {
    const value = responses[itemId] || 0;
    return count + (value >= 2 ? 1 : 0); // 2+ means "Somewhat of a problem" or worse
  }, 0);

  const impairmentPresent = impairedItemCount >= 2;

  return {
    domainScores,
    thresholdsMet,
    performance: {
      impairedItemCount,
      impairmentPresent
    }
  };
}