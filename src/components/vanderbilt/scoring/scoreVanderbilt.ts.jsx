type VanderbiltSchema = {
  id: string;
  domains: Record<
    string,
    {
      label: string;
      items: number[];
      threshold: number;
    }
  >;
  performanceItems: number[];
};

type VanderbiltResponses = Record<number, number | null | undefined>;

export function scoreVanderbilt(
  schema: VanderbiltSchema,
  responses: VanderbiltResponses
) {
  const domainScores: Record<string, number> = {};
  const thresholdsMet: Record<string, boolean> = {};

  // Score symptom domains
  Object.entries(schema.domains).forEach(([domainKey, domain]) => {
    const count = domain.items.filter(itemId => {
      const value = responses[itemId];
      return value !== null && value !== undefined && value >= 2;
    }).length;

    domainScores[domainKey] = count;
    thresholdsMet[domainKey] = count >= domain.threshold;
  });

  // Score performance impairment
  const performanceImpairmentCount = schema.performanceItems.filter(itemId => {
    const value = responses[itemId];
    // On Vanderbilt, performance items are considered impaired if rated 4 or 5
    return value !== null && value !== undefined && value >= 4;
  }).length;

  const hasPerformanceImpairment = performanceImpairmentCount > 0;

  return {
    domainScores,
    thresholdsMet,
    performance: {
      impairedItemCount: performanceImpairmentCount,
      impairmentPresent: hasPerformanceImpairment
    }
  };
}