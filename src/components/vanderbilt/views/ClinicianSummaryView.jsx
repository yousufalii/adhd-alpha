import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { 
  TrendingUp, 
  TrendingDown, 
  Minus, 
  AlertTriangle, 
  CheckCircle,
  Home,
  School,
  FileText
} from "lucide-react";
import { MedicationTimeline } from "@/components/medication/MedicationTimeline";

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

function DomainTable({ baseline, followUp, comparison }) {
  return (
    <table className="w-full text-sm">
      <thead>
        <tr className="text-left text-gray-500">
          <th>Domain</th>
          <th>Baseline</th>
          {followUp && <th>Follow-Up</th>}
          {comparison && <th>Change</th>}
        </tr>
      </thead>
      <tbody>
        {Object.keys(baseline.domainScores).map(domain => (
          <tr key={domain} className="border-t">
            <td className="py-2 capitalize">{domain.replace(/_/g, ' ')}</td>
            <td>{baseline.domainScores[domain]}</td>
            {followUp && (
              <td>{followUp.domainScores[domain]}</td>
            )}
            {comparison && (
              <td
                className={
                  comparison.domainComparisons[domain].status === "improved"
                    ? "text-green-600"
                    : comparison.domainComparisons[domain].status === "worsened"
                    ? "text-red-600"
                    : "text-gray-600"
                }
              >
                {comparison.domainComparisons[domain].status}
              </td>
            )}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function ImpairmentSummary({ baseline, followUp }) {
  if (!followUp) {
    return (
      <p className="text-sm">
        Baseline impairment present:{" "}
        <strong>
          {baseline.performance.impairmentPresent ? "Yes" : "No"}
        </strong>
      </p>
    );
  }

  return (
    <p className="text-sm">
      Functional impairment:{" "}
      <strong>
        {baseline.performance.impairmentPresent && !followUp.performance.impairmentPresent
          ? "Resolved"
          : followUp.performance.impairmentPresent
          ? "Ongoing"
          : "None"}
      </strong>
    </p>
  );
}

function DiscrepancySummary({ data }) {
  return (
    <ul className="text-sm space-y-1">
      {Object.entries(data.domainDiscrepancies).map(
        ([domain, d]) => (
          <li key={domain}>
            <strong className="capitalize">{domain.replace(/_/g, ' ')}:</strong>{" "}
            {d.settingPattern.replace("-", " ")}
            {d.discrepancyLevel !== "none" &&
              ` (${d.discrepancyLevel} discrepancy)`}
          </li>
        )
      )}
    </ul>
  );
}

function ClinicalSnapshot({ comparison, discrepancy }) {
  if (!comparison) {
    return <p className="text-sm">Baseline assessment completed.</p>;
  }

  const improvedDomains = Object.values(
    comparison.domainComparisons
  ).filter(d => d.status === "improved").length;

  return (
    <p className="text-sm">
      {improvedDomains > 0
        ? `Symptoms improving in ${improvedDomains} domain(s).`
        : "No significant symptom improvement yet."}
      {comparison.performanceChange.improved &&
        " Functional impairment has improved."}
      {discrepancy?.functionalDiscrepancy.mismatch &&
        " Home and school reports differ; interpret in context."}
    </p>
  );
}

export default function ClinicianSummaryView({ data }) {
  const {
    patientName,
    age,
    baselineScore,
    followUpScore,
    baselineComparison,
    parentTeacherDiscrepancy,
    lastUpdated
  } = data;

  return (
    <div className="max-w-4xl mx-auto bg-white p-6 rounded-2xl shadow space-y-6">
      {/* Header */}
      <div className="flex justify-between items-start">
        <div>
          <h1 className="text-xl font-semibold text-slate-800">
            ADHD Visit Summary
          </h1>
          <p className="text-sm text-slate-600">
            {patientName}, age {age}
          </p>
        </div>
        <p className="text-xs text-slate-500">
          Updated {lastUpdated}
        </p>
      </div>

      {/* Symptom Summary */}
      <Section title="Symptom Domains">
        <DomainTable
          baseline={baselineScore}
          followUp={followUpScore}
          comparison={baselineComparison}
        />
      </Section>

      {/* Functional Impairment */}
      <Section title="Functional Impairment">
        <ImpairmentSummary
          baseline={baselineScore}
          followUp={followUpScore}
        />
      </Section>

      {/* Parent vs Teacher */}
      {parentTeacherDiscrepancy && (
        <Section title="Home vs School Comparison">
          <DiscrepancySummary data={parentTeacherDiscrepancy} />
        </Section>
      )}

      {/* Medication Timeline */}
      {data.medications && (
        <Section title="Medication Timeline">
          <MedicationTimeline events={data.medications} />
        </Section>
      )}

      {/* Clinical Interpretation */}
      <Section title="Clinical Snapshot">
        <ClinicalSnapshot
          comparison={baselineComparison}
          discrepancy={parentTeacherDiscrepancy}
        />
      </Section>
    </div>
  );
}