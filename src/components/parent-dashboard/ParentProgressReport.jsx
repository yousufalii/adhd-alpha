import React from "react";
import { MedicationTimeline } from "@/components/medication/MedicationTimeline";
import { Badge } from "@/components/ui/badge";
import { CheckCircle, AlertCircle, TrendingUp, TrendingDown } from "lucide-react";

function Section({ title, children }) {
  return (
    <div className="space-y-3">
      <h3 className="text-sm font-semibold text-slate-700 uppercase tracking-wide">
        {title}
      </h3>
      {children}
    </div>
  );
}

function OverallProgress({ comparison }) {
  if (!comparison) {
    return (
      <p className="text-sm">
        This is the first set of ratings we've collected.
        Future updates will show changes over time.
      </p>
    );
  }

  const improvedDomains = Object.values(
    comparison.domainComparisons
  ).filter(d => d.status === "improved").length;

  return (
    <p className="text-sm">
      {improvedDomains > 0
        ? "There are signs of improvement since the last check-in."
        : "So far, changes have been limited."}
      {comparison.performanceChange.improved &&
        " Daily functioning is also improving."}
    </p>
  );
}

function ImprovementSummary({ comparison }) {
  if (!comparison) return <p className="text-sm">—</p>;

  const improved = Object.entries(
    comparison.domainComparisons
  ).filter(([, d]) => d.status === "improved");

  if (!improved.length) {
    return (
      <p className="text-sm">
        We haven't seen clear improvements yet.
      </p>
    );
  }

  return (
    <ul className="list-disc pl-5 text-sm space-y-1">
      {improved.map(([domain]) => (
        <li key={domain}>
          Fewer challenges with{" "}
          <span className="capitalize">{domain}</span>
        </li>
      ))}
    </ul>
  );
}

function NeedsSupportSummary({ comparison }) {
  if (!comparison) return <p className="text-sm">—</p>;

  const unchanged = Object.entries(
    comparison.domainComparisons
  ).filter(([, d]) => d.status !== "improved");

  if (!unchanged.length) {
    return (
      <p className="text-sm">
        All tracked areas are moving in a positive direction.
      </p>
    );
  }

  return (
    <ul className="list-disc pl-5 text-sm space-y-1">
      {unchanged.map(([domain]) => (
        <li key={domain}>
          Ongoing support may be helpful for{" "}
          <span className="capitalize">{domain}</span>
        </li>
      ))}
    </ul>
  );
}

function HomeSchoolSummary({ discrepancy }) {
  if (!discrepancy.functionalDiscrepancy.mismatch) {
    return (
      <p className="text-sm">
        Home and school observations are generally similar.
      </p>
    );
  }

  return (
    <p className="text-sm">
      Home and school reports differ. This is common and can
      reflect differences in structure, expectations, or environment.
    </p>
  );
}

export function ParentProgressReport({ data }) {
  const { childName, reportDate, comparison, discrepancy, medications } = data;

  return (
    <div className="max-w-3xl mx-auto bg-white p-6 rounded-2xl shadow space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-xl font-semibold text-slate-800">
          {childName}'s Progress Update
        </h1>
        <p className="text-sm text-slate-600">
          Updated {reportDate}
        </p>
      </div>

      {/* Overall Progress */}
      <Section title="Overall Progress">
        <OverallProgress comparison={comparison} />
      </Section>

      {/* What's Improving */}
      <Section title="What's Improving">
        <ImprovementSummary comparison={comparison} />
      </Section>

      {/* What Still Needs Support */}
      <Section title="Areas Still Needing Support">
        <NeedsSupportSummary comparison={comparison} />
      </Section>

      {/* Home vs School */}
      {discrepancy && (
        <Section title="Home and School Observations">
          <HomeSchoolSummary discrepancy={discrepancy} />
        </Section>
      )}

      {/* Medications */}
      {medications && medications.length > 0 && (
        <Section title="Recent Medication Changes">
          <MedicationTimeline events={medications} />
        </Section>
      )}

      {/* Footer */}
      <p className="text-xs text-slate-400">
        This report summarizes rating scale results over time.
        Please discuss questions or concerns with your child's clinician.
      </p>
    </div>
  );
}