import React from "react";

export function MedicationTimeline({ events }) {
  if (!events.length) {
    return (
      <p className="text-sm text-gray-500">
        No medication changes recorded.
      </p>
    );
  }

  return (
    <div className="space-y-3">
      {events.map((event, idx) => (
        <div
          key={idx}
          className="flex items-start gap-3"
        >
          <div className="w-2 h-2 mt-2 rounded-full bg-blue-600" />

          <div className="text-sm">
            <p className="font-medium">
              {event.name} {event.dose}
            </p>
            <p className="text-gray-600">
              {event.action} ·{" "}
              {new Date(event.date).toLocaleDateString()}
            </p>
          </div>
        </div>
      ))}
    </div>
  );
}