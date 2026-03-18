import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { createPageUrl } from "../../utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar } from "recharts";
import { Activity, Pill, AlertTriangle, Moon, Brain, CheckSquare, TrendingUp, ChevronDown } from "lucide-react";
import { format, parseISO } from "date-fns";
import { logAudit } from "@/components/utils/auditLog";

export default function PatientReportView({ 
  patient, 
  metrics, 
  symptomLogs, 
  medications,
  medicationLogs,
  sideEffectLogs,
  homeworkTasks
}) {
  const [expandedDates, setExpandedDates] = useState({});

  // Log audit when viewing detailed patient data
  useEffect(() => {
    if (patient) {
      logAudit({
        action: 'view_patient',
        patientId: patient.id,
        patientName: patient.name,
        details: 'Viewed detailed patient report with charts and logs'
      });
    }
  }, [patient?.id]);
  // Prepare chart data
  const symptomChartData = symptomLogs
    .slice(0, 14)
    .reverse()
    .map(log => ({
      date: log.date ? format(parseISO(log.date), 'MM/dd') : '',
      rating: log.overall_rating || 0
    }));

  const adherenceChartData = medicationLogs
    .slice(0, 14)
    .reverse()
    .reduce((acc, log) => {
      const date = log.date ? format(parseISO(log.date), 'MM/dd') : '';
      const existing = acc.find(item => item.date === date);
      if (existing) {
        existing.total += 1;
        if (log.status === 'taken') existing.taken += 1;
      } else {
        acc.push({
          date,
          total: 1,
          taken: log.status === 'taken' ? 1 : 0
        });
      }
      return acc;
    }, [])
    .map(item => ({
      date: item.date,
      adherence: item.total > 0 ? Math.round((item.taken / item.total) * 100) : 0
    }));

  const sideEffectChartData = sideEffectLogs
    .slice(0, 7)
    .reverse()
    .map(log => {
      const avgSeverity = log.side_effects?.length > 0
        ? log.side_effects.reduce((sum, se) => sum + (se.severity || 0), 0) / log.side_effects.length
        : 0;
      return {
        date: log.date ? format(parseISO(log.date), 'MM/dd') : '',
        severity: avgSeverity
      };
    });

  return (
    <div className="space-y-6">
      {/* Patient Header */}
      <Card>
        <CardContent className="p-6">
          <div className="flex items-start justify-between">
            <div>
              <h2 className="text-2xl font-bold text-slate-800">{patient.name}</h2>
              <div className="flex gap-4 mt-2 text-sm text-slate-600">
                <span>Age: {patient.age || 'N/A'}</span>
                {patient.grade && <span>Grade: {patient.grade}</span>}
                {patient.school && <span>School: {patient.school}</span>}
              </div>
            </div>
            {metrics.hasAlerts && (
              <div className="text-right">
                <Badge className="bg-rose-100 text-rose-700">
                  <AlertTriangle className="w-3 h-3 mr-1" />
                  Needs Attention
                </Badge>
                <div className="mt-1 text-xs text-rose-600 space-y-0.5">
                  {metrics.avgRating < 4 && <div>• Low symptom rating ({metrics.avgRating}/10)</div>}
                  {metrics.adherenceRate < 70 && <div>• Low medication adherence ({metrics.adherenceRate}%)</div>}
                  {metrics.sideEffectsCount > 5 && <div>• High side effects count ({metrics.sideEffectsCount})</div>}
                </div>
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6">
            <div className="p-3 bg-violet-50 rounded-lg">
              <p className="text-xs text-slate-600">Avg Rating</p>
              <p className="text-xl font-bold text-violet-700">{metrics.avgRating}/10</p>
            </div>
            <div className="p-3 bg-emerald-50 rounded-lg">
              <p className="text-xs text-slate-600">Med Adherence</p>
              <p className="text-xl font-bold text-emerald-700">{metrics.adherenceRate}%</p>
            </div>
            <div className="p-3 bg-amber-50 rounded-lg">
              <p className="text-xs text-slate-600">Side Effects</p>
              <p className="text-xl font-bold text-amber-700">{metrics.sideEffectsCount}</p>
            </div>
            <div className="p-3 bg-blue-50 rounded-lg">
              <p className="text-xs text-slate-600">Homework</p>
              <p className="text-xl font-bold text-blue-700">{metrics.completedHomework}/{metrics.totalHomework}</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Data Tabs */}
      <Tabs defaultValue="symptoms">
        <TabsList className="grid grid-cols-5 gap-2">
          <TabsTrigger value="symptoms">Symptoms</TabsTrigger>
          <TabsTrigger value="medications">Medications</TabsTrigger>
          <TabsTrigger value="side-effects">Side Effects</TabsTrigger>
          <TabsTrigger value="homework">Homework</TabsTrigger>
          <TabsTrigger value="trends">Trends</TabsTrigger>
        </TabsList>

        <TabsContent value="symptoms" className="mt-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Activity className="w-5 h-5 text-violet-600" />
                Symptom Tracking (Last 14 Days)
              </CardTitle>
            </CardHeader>
            <CardContent>
              {symptomChartData.length > 0 ? (
                <>
                  <ResponsiveContainer width="100%" height={300}>
                    <LineChart data={symptomChartData}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="date" />
                      <YAxis domain={[0, 10]} />
                      <Tooltip />
                      <Line type="monotone" dataKey="rating" stroke="#8b5cf6" strokeWidth={2} />
                    </LineChart>
                  </ResponsiveContainer>
                  <div className="mt-6 space-y-2">
                    <h4 className="font-medium text-slate-700">Recent Logs</h4>
                    {Object.entries(
                      symptomLogs.slice(0, 10).reduce((acc, log) => {
                        const dateKey = log.date || '';
                        if (!acc[dateKey]) acc[dateKey] = [];
                        acc[dateKey].push(log);
                        return acc;
                      }, {})
                    ).slice(0, 5).map(([date, logs]) => {
                      const hasMultiple = logs.length > 1;
                      const avgRating = logs.reduce((sum, l) => sum + (l.overall_rating || 0), 0) / logs.length;
                      const isExpanded = expandedDates[date] || false;

                      return (
                        <div key={date} className="bg-slate-50 rounded-lg overflow-hidden">
                          {!hasMultiple ? (
                            <Link
                              to={createPageUrl('SymptomTracker') + `?logId=${logs[0].id}`}
                              className="flex items-center justify-between p-3 hover:bg-slate-100 transition-colors"
                            >
                              <div>
                                <p className="text-sm font-medium text-slate-800">
                                  {date && format(parseISO(date), 'MMM d, yyyy')}
                                </p>
                                <p className="text-xs text-slate-500 capitalize">{logs[0].time_of_day} • {logs[0].reporter_role}</p>
                              </div>
                              <Badge variant="outline">{logs[0].overall_rating || 'N/A'}/10</Badge>
                            </Link>
                          ) : (
                            <>
                              <div 
                                className="flex items-center justify-between p-3 cursor-pointer hover:bg-slate-100 transition-colors"
                                onClick={() => setExpandedDates(prev => ({ ...prev, [date]: !prev[date] }))}
                              >
                                <div>
                                  <p className="text-sm font-medium text-slate-800">
                                    {date && format(parseISO(date), 'MMM d, yyyy')}
                                  </p>
                                  <p className="text-xs text-slate-500">{logs.length} entries this day</p>
                                </div>
                                <div className="flex items-center gap-2">
                                  <Badge variant="outline">{avgRating.toFixed(1)}/10</Badge>
                                  <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform ${isExpanded ? 'rotate-180' : ''}`} />
                                </div>
                              </div>

                              {isExpanded && (
                                <div className="px-3 pb-3 space-y-2 border-t border-slate-200 pt-2">
                                  {logs.map(log => (
                                    <Link
                                      key={log.id}
                                      to={createPageUrl('SymptomTracker') + `?logId=${log.id}`}
                                      className="flex items-center justify-between p-2 bg-white rounded border border-slate-200 hover:border-violet-400 hover:bg-violet-50 transition-colors"
                                    >
                                      <div>
                                        <p className="text-xs font-medium text-slate-700 capitalize">
                                          {log.time_of_day} • {log.reporter_role}
                                        </p>
                                      </div>
                                      <Badge variant="outline" className="text-xs">{log.overall_rating || 'N/A'}/10</Badge>
                                    </Link>
                                  ))}
                                </div>
                              )}
                            </>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </>
              ) : (
                <p className="text-center py-8 text-slate-500">No symptom data available</p>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="medications" className="mt-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Pill className="w-5 h-5 text-emerald-600" />
                Medication Adherence (Last 14 Days)
              </CardTitle>
            </CardHeader>
            <CardContent>
              {adherenceChartData.length > 0 ? (
                <>
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={adherenceChartData}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="date" />
                      <YAxis domain={[0, 100]} />
                      <Tooltip />
                      <Bar dataKey="adherence" fill="#10b981" />
                    </BarChart>
                  </ResponsiveContainer>
                  <div className="mt-6 space-y-2">
                    <h4 className="font-medium text-slate-700">Active Medications</h4>
                    {medications.filter(m => m.is_active !== false).map(med => (
                      <div key={med.id} className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
                        <div>
                          <p className="text-sm font-medium text-slate-800">{med.name}</p>
                          <p className="text-xs text-slate-500">{med.dosage} • {med.frequency?.replace(/_/g, ' ')}</p>
                        </div>
                        <Badge className="bg-emerald-100 text-emerald-700">Active</Badge>
                      </div>
                    ))}
                  </div>
                </>
              ) : (
                <p className="text-center py-8 text-slate-500">No medication data available</p>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="side-effects" className="mt-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-amber-600" />
                Side Effects (Last 7 Days)
              </CardTitle>
            </CardHeader>
            <CardContent>
              {sideEffectChartData.length > 0 ? (
                <>
                  <ResponsiveContainer width="100%" height={300}>
                    <LineChart data={sideEffectChartData}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="date" />
                      <YAxis domain={[0, 3]} />
                      <Tooltip />
                      <Line type="monotone" dataKey="severity" stroke="#f59e0b" strokeWidth={2} />
                    </LineChart>
                  </ResponsiveContainer>
                  <div className="mt-6 space-y-2">
                    <h4 className="font-medium text-slate-700">Recent Reports</h4>
                    {sideEffectLogs.slice(0, 5).map(log => (
                      <Link 
                        key={log.id} 
                        to={createPageUrl('SideEffects') + `?logId=${log.id}`}
                        className="p-3 bg-slate-50 rounded-lg cursor-pointer hover:bg-slate-100 transition-colors block"
                      >
                        <div className="flex items-center justify-between mb-2">
                          <p className="text-sm font-medium text-slate-800">
                            {log.date && format(parseISO(log.date), 'MMM d, yyyy')}
                          </p>
                          <Badge variant="outline" className="text-xs capitalize">{log.reporter_role}</Badge>
                        </div>
                        {log.side_effects?.length > 0 && (
                          <p className="text-xs text-slate-600">
                            {log.side_effects.map(se => se.name).join(', ')}
                          </p>
                        )}
                      </Link>
                    ))}
                  </div>
                </>
              ) : (
                <p className="text-center py-8 text-slate-500">No side effect data available</p>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="homework" className="mt-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CheckSquare className="w-5 h-5 text-blue-600" />
                Executive Function & Homework
              </CardTitle>
            </CardHeader>
            <CardContent>
              {homeworkTasks.length > 0 ? (
                <div className="space-y-2">
                  {homeworkTasks.slice(0, 10).map(task => (
                    <div key={task.id} className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
                      <div>
                        <p className="text-sm font-medium text-slate-800">{task.title}</p>
                        <p className="text-xs text-slate-500">{task.subject}</p>
                      </div>
                      <Badge className={
                        task.status === 'completed' ? 'bg-emerald-100 text-emerald-700' :
                        task.status === 'in_progress' ? 'bg-blue-100 text-blue-700' :
                        'bg-slate-100 text-slate-700'
                      }>
                        {task.status?.replace(/_/g, ' ')}
                      </Badge>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-center py-8 text-slate-500">No homework data available</p>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="trends" className="mt-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-violet-600" />
                Overall Trends & Insights
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Summary Stats */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="p-4 bg-violet-50 rounded-lg border border-violet-200">
                  <div className="flex items-center gap-2 mb-2">
                    <Activity className="w-4 h-4 text-violet-600" />
                    <h4 className="font-medium text-violet-900">Symptom Logs</h4>
                  </div>
                  <p className="text-3xl font-bold text-violet-700">{symptomLogs.length}</p>
                  <p className="text-xs text-violet-600 mt-1">Total entries recorded</p>
                </div>
                <div className="p-4 bg-emerald-50 rounded-lg border border-emerald-200">
                  <div className="flex items-center gap-2 mb-2">
                    <Pill className="w-4 h-4 text-emerald-600" />
                    <h4 className="font-medium text-emerald-900">Med Logs</h4>
                  </div>
                  <p className="text-3xl font-bold text-emerald-700">{medicationLogs.length}</p>
                  <p className="text-xs text-emerald-600 mt-1">Doses tracked</p>
                </div>
                <div className="p-4 bg-amber-50 rounded-lg border border-amber-200">
                  <div className="flex items-center gap-2 mb-2">
                    <AlertTriangle className="w-4 h-4 text-amber-600" />
                    <h4 className="font-medium text-amber-900">Side Effects</h4>
                  </div>
                  <p className="text-3xl font-bold text-amber-700">{sideEffectLogs.length}</p>
                  <p className="text-xs text-amber-600 mt-1">Reports filed</p>
                </div>
              </div>

              {/* Detailed Insights */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 border border-slate-200 rounded-lg">
                  <h4 className="font-medium text-slate-800 mb-3 flex items-center gap-2">
                    <Activity className="w-4 h-4 text-violet-600" />
                    Focus & Attention
                  </h4>
                  <div className="space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-slate-600">Current Average Rating:</span>
                      <Badge className={metrics.avgRating >= 7 ? "bg-emerald-100 text-emerald-700" : metrics.avgRating >= 5 ? "bg-amber-100 text-amber-700" : "bg-rose-100 text-rose-700"}>
                        {metrics.avgRating}/10
                      </Badge>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-slate-600">Total Logs:</span>
                      <span className="text-sm font-medium text-slate-800">{symptomLogs.length} entries</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-slate-600">Last Entry:</span>
                      <span className="text-sm font-medium text-slate-800">
                        {symptomLogs.length > 0 && symptomLogs[0].date ? format(parseISO(symptomLogs[0].date), 'MMM d') : 'No data'}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="p-4 border border-slate-200 rounded-lg">
                  <h4 className="font-medium text-slate-800 mb-3 flex items-center gap-2">
                    <Moon className="w-4 h-4 text-blue-600" />
                    Sleep & Wellbeing
                  </h4>
                  <div className="space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-slate-600">Poor Sleep Reports:</span>
                      <span className="text-sm font-medium text-slate-800">
                        {sideEffectLogs.filter(l => l.sleep_quality === 'poor' || l.sleep_quality === 'fair').length} of {sideEffectLogs.length}
                      </span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-slate-600">Low Mood Reports:</span>
                      <span className="text-sm font-medium text-slate-800">
                        {sideEffectLogs.filter(l => l.mood === 'very_low' || l.mood === 'low').length} of {sideEffectLogs.length}
                      </span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-slate-600">Low Appetite Reports:</span>
                      <span className="text-sm font-medium text-slate-800">
                        {sideEffectLogs.filter(l => l.appetite_level === 'very_low' || l.appetite_level === 'low').length} of {sideEffectLogs.length}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="p-4 border border-slate-200 rounded-lg">
                  <h4 className="font-medium text-slate-800 mb-3 flex items-center gap-2">
                    <Pill className="w-4 h-4 text-emerald-600" />
                    Medication Response
                  </h4>
                  <div className="space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-slate-600">Adherence Rate:</span>
                      <Badge className={metrics.adherenceRate >= 80 ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"}>
                        {metrics.adherenceRate}%
                      </Badge>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-slate-600">Active Medications:</span>
                      <span className="text-sm font-medium text-slate-800">{medications.filter(m => m.is_active !== false).length}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-slate-600">Doses Taken:</span>
                      <span className="text-sm font-medium text-slate-800">
                        {medicationLogs.filter(l => l.status === 'taken').length} of {medicationLogs.length}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="p-4 border border-slate-200 rounded-lg">
                  <h4 className="font-medium text-slate-800 mb-3 flex items-center gap-2">
                    <CheckSquare className="w-4 h-4 text-blue-600" />
                    Executive Function
                  </h4>
                  <div className="space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-slate-600">Completion Rate:</span>
                      <Badge className={metrics.completedHomework / Math.max(metrics.totalHomework, 1) >= 0.7 ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"}>
                        {metrics.totalHomework > 0 ? Math.round((metrics.completedHomework / metrics.totalHomework) * 100) : 0}%
                      </Badge>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-slate-600">Tasks Completed:</span>
                      <span className="text-sm font-medium text-slate-800">{metrics.completedHomework} of {metrics.totalHomework}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-slate-600">In Progress:</span>
                      <span className="text-sm font-medium text-slate-800">
                        {homeworkTasks.filter(t => t.status === 'in_progress').length}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Clinical Notes Section */}
              <div className="p-4 bg-slate-50 rounded-lg border border-slate-200">
                <h4 className="font-medium text-slate-800 mb-3 flex items-center gap-2">
                  <Brain className="w-4 h-4 text-violet-600" />
                  Clinical Summary
                </h4>
                <div className="space-y-2 text-sm text-slate-700">
                  {metrics.avgRating < 5 && (
                    <div className="flex items-start gap-2">
                      <span className="text-rose-500 mt-0.5">•</span>
                      <span><strong>Low symptom ratings</strong> (avg {metrics.avgRating}/10) - Consider medication adjustment or behavioral interventions</span>
                    </div>
                  )}
                  {metrics.adherenceRate < 70 && (
                    <div className="flex items-start gap-2">
                      <span className="text-amber-500 mt-0.5">•</span>
                      <span><strong>Medication adherence at {metrics.adherenceRate}%</strong> - Discuss barriers with family and consider reminder systems</span>
                    </div>
                  )}
                  {sideEffectLogs.filter(l => l.sleep_quality === 'poor').length > 3 && (
                    <div className="flex items-start gap-2">
                      <span className="text-amber-500 mt-0.5">•</span>
                      <span><strong>Sleep concerns reported</strong> - Review medication timing and sleep hygiene</span>
                    </div>
                  )}
                  {metrics.totalHomework > 0 && (metrics.completedHomework / metrics.totalHomework) < 0.6 && (
                    <div className="flex items-start gap-2">
                      <span className="text-amber-500 mt-0.5">•</span>
                      <span><strong>Low task completion</strong> - Consider executive function support or accommodations</span>
                    </div>
                  )}
                  {metrics.avgRating >= 7 && metrics.adherenceRate >= 80 && (
                    <div className="flex items-start gap-2">
                      <span className="text-emerald-500 mt-0.5">•</span>
                      <span><strong>Treatment progressing well</strong> - Continue current plan and monitor</span>
                    </div>
                  )}
                  {symptomLogs.length === 0 && medicationLogs.length === 0 && (
                    <div className="flex items-start gap-2">
                      <span className="text-slate-400 mt-0.5">•</span>
                      <span className="text-slate-500">No data available yet - Encourage family to begin tracking</span>
                    </div>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}