import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { TrendingUp, TrendingDown, Minus, CheckCircle, XCircle } from "lucide-react";

type ComparisonResult = {
  domainComparisons: Record<string, {
    baselineScore: number;
    followUpScore: number;
    change: number;
    status: "improved" | "unchanged" | "worsened";
    thresholdResolved: boolean;
  }>;
  performanceChange: {
    baselineImpaired: boolean;
    followUpImpaired: boolean;
    improved: boolean;
    worsened: boolean;
  };
};

export default function AssessmentComparison({ comparison, baselineDate, followUpDate }: {
  comparison: ComparisonResult;
  baselineDate: string;
  followUpDate: string;
}) {
  const getStatusIcon = (status: string) => {
    if (status === "improved") return <TrendingDown className="w-4 h-4 text-emerald-600" />;
    if (status === "worsened") return <TrendingUp className="w-4 h-4 text-rose-600" />;
    return <Minus className="w-4 h-4 text-slate-400" />;
  };

  const getStatusColor = (status: string) => {
    if (status === "improved") return "bg-emerald-50 text-emerald-700 border-emerald-200";
    if (status === "worsened") return "bg-rose-50 text-rose-700 border-rose-200";
    return "bg-slate-50 text-slate-600 border-slate-200";
  };

  return (
    <div className="space-y-6">
      {/* Header with dates */}
      <div className="flex justify-between items-center">
        <div>
          <p className="text-sm text-slate-500">Baseline</p>
          <p className="font-medium">{baselineDate}</p>
        </div>
        <div className="text-slate-400">→</div>
        <div className="text-right">
          <p className="text-sm text-slate-500">Follow-up</p>
          <p className="font-medium">{followUpDate}</p>
        </div>
      </div>

      {/* Performance Impairment Change */}
      <Card className="border-slate-200">
        <CardContent className="p-4">
          <div className="flex items-center justify-between">
            <div>
              <h4 className="font-semibold text-slate-800">Performance Impairment</h4>
              <div className="flex items-center gap-2 mt-2">
                <Badge variant="outline" className={
                  comparison.performanceChange.baselineImpaired 
                    ? "bg-amber-50 text-amber-700 border-amber-200" 
                    : "bg-emerald-50 text-emerald-700 border-emerald-200"
                }>
                  Baseline: {comparison.performanceChange.baselineImpaired ? "Impaired" : "Not Impaired"}
                </Badge>
                <span className="text-slate-400">→</span>
                <Badge variant="outline" className={
                  comparison.performanceChange.followUpImpaired 
                    ? "bg-amber-50 text-amber-700 border-amber-200" 
                    : "bg-emerald-50 text-emerald-700 border-emerald-200"
                }>
                  Follow-up: {comparison.performanceChange.followUpImpaired ? "Impaired" : "Not Impaired"}
                </Badge>
              </div>
            </div>
            {comparison.performanceChange.improved && (
              <div className="flex items-center gap-2 text-emerald-600">
                <CheckCircle className="w-5 h-5" />
                <span className="font-medium">Improved</span>
              </div>
            )}
            {comparison.performanceChange.worsened && (
              <div className="flex items-center gap-2 text-rose-600">
                <XCircle className="w-5 h-5" />
                <span className="font-medium">Worsened</span>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Domain Comparisons */}
      <div className="space-y-3">
        <h4 className="font-semibold text-slate-800">Symptom Domains</h4>
        {Object.entries(comparison.domainComparisons).map(([domain, data]) => (
          <Card key={domain} className="border-slate-200">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <h5 className="font-medium text-slate-800 capitalize">
                      {domain.replace(/_/g, ' ')}
                    </h5>
                    {data.thresholdResolved && (
                      <Badge className="bg-emerald-500 text-white">
                        Threshold Resolved
                      </Badge>
                    )}
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="text-sm">
                      <span className="text-slate-500">Baseline: </span>
                      <span className="font-medium">{data.baselineScore}</span>
                    </div>
                    <span className="text-slate-400">→</span>
                    <div className="text-sm">
                      <span className="text-slate-500">Follow-up: </span>
                      <span className="font-medium">{data.followUpScore}</span>
                    </div>
                    <div className="text-sm font-medium">
                      <span className={
                        data.change < 0 ? "text-emerald-600" :
                        data.change > 0 ? "text-rose-600" :
                        "text-slate-600"
                      }>
                        ({data.change > 0 ? '+' : ''}{data.change})
                      </span>
                    </div>
                  </div>
                </div>
                <Badge variant="outline" className={getStatusColor(data.status)}>
                  {getStatusIcon(data.status)}
                  <span className="ml-1 capitalize">{data.status}</span>
                </Badge>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}