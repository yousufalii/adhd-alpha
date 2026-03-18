import React from "react";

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

function OverallClassroomProgress({ comparison }) {
  if (!comparison) {
    return (
      <p className="text-sm">
        This is the first set of classroom ratings collected.
        Future summaries may show changes over time.
      </p>
    );
  }

  const improvedDomains = Object.values(
    comparison.domainComparisons
  ).filter(d => d.status === "improved").length;

  return (
    <p className="text-sm">
      {improvedDomains > 0
        ? "Recent ratings suggest improvement in classroom behaviors."
        : "Recent ratings suggest behaviors are similar to prior observations."}
      {comparison.performanceChange.improved &&
        " Classroom functioning has also improved."}
    </p>
  );
}

function translateDomainForTeacher(domain) {
  const map = {
    inattentive: "attention and task completion",
    hyperactive: "activity level and movement",
    impulsive: "impulse control and waiting turns",
    performance: "overall classroom functioning"
  };

  return map[domain] || domain;
}

function TeacherImprovementSummary({ comparison }) {
  if (!comparison) return <p className="text-sm">—</p>;

  const improved = Object.entries(
    comparison.domainComparisons
  ).filter(([, d]) => d.status === "improved");

  if (!improved.length) {
    return (
      <p className="text-sm">
        No clear improvements noted yet.
      </p>
    );
  }

  return (
    <ul className="list-disc pl-5 text-sm space-y-1">
      {improved.map(([domain]) => (
        <li key={domain}>
          Improved consistency with{" "}
          <span className="capitalize">
            {translateDomainForTeacher(domain)}
          </span>
        </li>
      ))}
    </ul>
  );
}

function TeacherSupportSummary({ comparison }) {
  if (!comparison) return <p className="text-sm">—</p>;

  const needsSupport = Object.entries(
    comparison.domainComparisons
  ).filter(([, d]) => d.status !== "improved");

  if (!needsSupport.length) {
    return (
      <p className="text-sm">
        No ongoing classroom concerns noted at this time.
      </p>
    );
  }

  return (
    <ul className="list-disc pl-5 text-sm space-y-1">
      {needsSupport.map(([domain]) => (
        <li key={domain}>
          Continued support may be helpful for{" "}
          <span className="capitalize">
            {translateDomainForTeacher(domain)}
          </span>
        </li>
      ))}
    </ul>
  );
}

export function TeacherProgressSummary({ data }) {
  const { studentName, reportDate, comparison } = data;

  return (
    <div className="max-w-3xl mx-auto bg-white p-6 rounded-2xl shadow space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-xl font-semibold text-slate-800">
          Classroom Progress Summary
        </h1>
        <p className="text-sm text-slate-600">
          Student: {studentName}
        </p>
        <p className="text-sm text-slate-500">
          Updated {reportDate}
        </p>
      </div>

      {/* Overall Classroom Functioning */}
      <Section title="Overall Classroom Functioning">
        <OverallClassroomProgress comparison={comparison} />
      </Section>

      {/* Areas of Improvement */}
      <Section title="Areas of Improvement">
        <TeacherImprovementSummary comparison={comparison} />
      </Section>

      {/* Areas Needing Continued Support */}
      <Section title="Areas Needing Continued Support">
        <TeacherSupportSummary comparison={comparison} />
      </Section>

      {/* Footer */}
      <p className="text-xs text-slate-400">
        This summary reflects classroom observation ratings over time.
        It is intended to support educational planning and communication.
      </p>
    </div>
  );
}