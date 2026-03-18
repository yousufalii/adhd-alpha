type DomainResult = {
  score: number;
  thresholdMet: boolean;
};

type VanderbiltScore = {
  domainScores: Record<string, number>;
  thresholdsMet: Record<string, boolean>;
  performance: {
    impairedItemCount: number;
    impairmentPresent: boolean;
  };
};

export function compareVanderbilt(
  baseline: VanderbiltScore,
  followUp: VanderbiltScore
) {
  const domainComparisons: Record<
    string,
    {
      baselineScore: number;
      followUpScore: number;
      change: number;
      status: "improved" | "unchanged" | "worsened";
      thresholdResolved: boolean;
    }
  > = {};

  Object.keys(baseline.domainScores).forEach(domain => {
    const baselineScore = baseline.domainScores[domain];
    const followUpScore = followUp.domainScores[domain];
    const change = followUpScore - baselineScore;

    let status: "improved" | "unchanged" | "worsened" = "unchanged";
    if (change <= -2) status = "improved";
    if (change >= 2) status = "worsened";

    domainComparisons[domain] = {
      baselineScore,
      followUpScore,
      change,
      status,
      thresholdResolved:
        baseline.thresholdsMet[domain] && !followUp.thresholdsMet[domain]
    };
  });

  const performanceImproved =
    baseline.performance.impairmentPresent &&
    !followUp.performance.impairmentPresent;

  const performanceWorsened =
    !baseline.performance.impairmentPresent &&
    followUp.performance.impairmentPresent;

  return {
    domainComparisons,
    performanceChange: {
      baselineImpaired: baseline.performance.impairmentPresent,
      followUpImpaired: followUp.performance.impairmentPresent,
      improved: performanceImproved,
      worsened: performanceWorsened
    }
  };
}