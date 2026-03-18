import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { AlertTriangle, CheckCircle, Home, School } from "lucide-react";

export default function ParentTeacherComparison({ comparison }) {
  const getDiscrepancyColor = (level) => {
    if (level === "significant") return "bg-rose-50 text-rose-700 border-rose-200";
    if (level === "moderate") return "bg-amber-50 text-amber-700 border-amber-200";
    return "bg-emerald-50 text-emerald-700 border-emerald-200";
  };

  const getSettingIcon = (pattern) => {
    if (pattern === "home-predominant") return <Home className="w-4 h-4" />;
    if (pattern === "school-predominant") return <School className="w-4 h-4" />;
    return <CheckCircle className="w-4 h-4" />;
  };

  return (
    <div className="space-y-6">
      {/* Functional Impairment Comparison */}
      <Card className="border-slate-200">
        <CardContent className="p-4">
          <div className="flex items-center justify-between">
            <div>
              <h4 className="font-semibold text-slate-800">Performance Impairment</h4>
              <div className="flex items-center gap-2 mt-2">
                <Badge variant="outline" className={
                  comparison.functionalDiscrepancy.parentImpairment 
                    ? "bg-amber-50 text-amber-700 border-amber-200" 
                    : "bg-emerald-50 text-emerald-700 border-emerald-200"
                }>
                  <Home className="w-3 h-3 mr-1" />
                  Parent: {comparison.functionalDiscrepancy.parentImpairment ? "Impaired" : "Not Impaired"}
                </Badge>
                <Badge variant="outline" className={
                  comparison.functionalDiscrepancy.teacherImpairment 
                    ? "bg-amber-50 text-amber-700 border-amber-200" 
                    : "bg-emerald-50 text-emerald-700 border-emerald-200"
                }>
                  <School className="w-3 h-3 mr-1" />
                  Teacher: {comparison.functionalDiscrepancy.teacherImpairment ? "Impaired" : "Not Impaired"}
                </Badge>
              </div>
            </div>
            {comparison.functionalDiscrepancy.mismatch && (
              <div className="flex items-center gap-2 text-amber-600">
                <AlertTriangle className="w-5 h-5" />
                <span className="font-medium text-sm">Setting Discrepancy</span>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Domain Comparisons */}
      <div className="space-y-3">
        <h4 className="font-semibold text-slate-800">Symptom Domains</h4>
        {Object.entries(comparison.domainDiscrepancies).map(([domain, data]) => (
          <Card key={domain} className="border-slate-200">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <h5 className="font-medium text-slate-800 capitalize">
                      {domain.replace(/_/g, ' ')}
                    </h5>
                    {data.settingPattern !== "consistent" && (
                      <Badge className={
                        data.settingPattern === "home-predominant" 
                          ? "bg-blue-500 text-white" 
                          : "bg-purple-500 text-white"
                      }>
                        {getSettingIcon(data.settingPattern)}
                        <span className="ml-1">
                          {data.settingPattern === "home-predominant" ? "Home" : "School"} Predominant
                        </span>
                      </Badge>
                    )}
                  </div>
                  <div className="flex items-center gap-6">
                    <div className="text-sm">
                      <span className="text-slate-500">Parent: </span>
                      <span className="font-medium">{data.parentScore}</span>
                    </div>
                    <div className="text-sm">
                      <span className="text-slate-500">Teacher: </span>
                      <span className="font-medium">{data.teacherScore}</span>
                    </div>
                    <div className="text-sm font-medium">
                      <span className={
                        Math.abs(data.difference) >= 4 ? "text-rose-600" :
                        Math.abs(data.difference) >= 2 ? "text-amber-600" :
                        "text-emerald-600"
                      }>
                        Difference: {data.difference > 0 ? '+' : ''}{data.difference}
                      </span>
                    </div>
                  </div>
                </div>
                <Badge variant="outline" className={getDiscrepancyColor(data.discrepancyLevel)}>
                  <span className="capitalize">{data.discrepancyLevel}</span>
                </Badge>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Legend */}
      <div className="bg-slate-50 rounded-lg p-4 text-sm text-slate-600">
        <p className="font-semibold mb-2">Interpretation Guide:</p>
        <ul className="space-y-1 ml-4 list-disc">
          <li><strong>Consistent:</strong> Similar symptom levels in both settings</li>
          <li><strong>Home/School Predominant:</strong> Symptoms exceed threshold in one setting</li>
          <li><strong>Moderate Discrepancy:</strong> 2-3 point difference between raters</li>
          <li><strong>Significant Discrepancy:</strong> 4+ point difference between raters</li>
        </ul>
      </div>
    </div>
  );
}