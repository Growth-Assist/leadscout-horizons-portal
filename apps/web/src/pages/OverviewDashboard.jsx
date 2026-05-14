
import React, { useState, useEffect } from 'react';
import { Helmet } from 'react-helmet';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import Header from '@/components/Header.jsx';
import Sidebar from '@/components/Sidebar.jsx';
import { FileText, Target, Eye, TrendingUp, ArrowRight, AlertCircle, Clock, ThumbsUp, ThumbsDown } from 'lucide-react';
import { motion } from 'framer-motion';
import supabaseDataService, { supabase } from '@/services/supabaseDataService.js';
import { useAuth } from '@/contexts/AuthContext.jsx';

const OverviewDashboard = () => {
  const navigate = useNavigate();
  const { client_id } = useAuth();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  
  // Independent state for Summary
  const [summaryData, setSummaryData] = useState(null);
  const [summaryLoading, setSummaryLoading] = useState(true);
  const [summaryError, setSummaryError] = useState(null);

  // Independent state for Briefs
  const [briefsData, setBriefsData] = useState([]);
  const [briefsLoading, setBriefsLoading] = useState(true);
  const [briefsError, setBriefsError] = useState(null);

  // Independent state for Feedback
  const [feedbackData, setFeedbackData] = useState([]);
  const [feedbackLoading, setFeedbackLoading] = useState(true);
  const [feedbackError, setFeedbackError] = useState(null);

  // 1. Fetch Dashboard Summary
  useEffect(() => {
    const fetchSummary = async () => {
      if (!client_id) {
        setSummaryLoading(false);
        return;
      }
      try {
        setSummaryLoading(true);
        setSummaryError(null);
        const data = await supabaseDataService.fetchDashboardSummary(client_id);
        setSummaryData(data);
      } catch (err) {
        console.error('Failed to fetch dashboard summary:', err);
        setSummaryError('Failed to load dashboard summary. Please try again later.');
      } finally {
        setSummaryLoading(false);
      }
    };
    fetchSummary();
  }, [client_id]);

  // 2. Fetch Recent Briefs
  useEffect(() => {
    const fetchBriefs = async () => {
      if (!client_id) {
        setBriefsLoading(false);
        return;
      }
      try {
        setBriefsLoading(true);
        setBriefsError(null);
        const briefs = await supabaseDataService.fetchRecentFinalizedBriefs(client_id, 5);
        setBriefsData(briefs || []);
      } catch (err) {
        console.error('Failed to fetch recent briefs:', err);
        setBriefsError('Unable to load recent briefs.');
      } finally {
        setBriefsLoading(false);
      }
    };
    fetchBriefs();
  }, [client_id]);

  // 3. Fetch Recent Feedback
  useEffect(() => {
    const fetchFeedback = async () => {
      if (!client_id) {
        setFeedbackLoading(false);
        return;
      }
      try {
        setFeedbackLoading(true);
        setFeedbackError(null);
        const { data, error } = await supabase
          .from('portal_brief_feedback')
          .select('*')
          .eq('client_id', client_id)
          .order('updated_at', { ascending: false })
          .limit(5);

        if (error) throw error;
        setFeedbackData(data || []);
      } catch (err) {
        console.error('Failed to fetch recent feedback:', err);
        setFeedbackError('Unable to load recent feedback.');
      } finally {
        setFeedbackLoading(false);
      }
    };
    fetchFeedback();
  }, [client_id]);

  if (!client_id) {
    return (
      <>
        <Helmet>
          <title>Overview - LeadScout Portal</title>
        </Helmet>
        <div className="flex h-screen overflow-hidden bg-background">
          <Sidebar isOpen={isSidebarOpen} onClose={() => setIsSidebarOpen(false)} />
          <div className="flex-1 flex flex-col overflow-hidden">
            <Header onMenuClick={() => setIsSidebarOpen(true)} />
            <main className="flex-1 overflow-y-auto">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                <Card className="border-muted bg-muted/10">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <AlertCircle className="h-5 w-5 text-muted-foreground" />
                      No Client Assigned
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-muted-foreground">Your account is not currently assigned to a specific client workspace. Please contact your administrator.</p>
                  </CardContent>
                </Card>
              </div>
            </main>
          </div>
        </div>
      </>
    );
  }

  const getScoreBadge = (score) => {
    if (score >= 70) return <Badge className="bg-green-500/20 text-green-400 border-green-500/30">Target</Badge>;
    if (score >= 50) return <Badge className="bg-yellow-500/20 text-yellow-400 border-yellow-500/30">Watch</Badge>;
    return <Badge className="bg-red-500/20 text-red-400 border-red-500/30">Reject</Badge>;
  };

  const getVerdictConfig = (verdict) => {
    switch(verdict) {
      case 'good': return { icon: ThumbsUp, color: 'text-green-500', bg: 'bg-green-500/10', label: 'Good', rotate: '' };
      case 'mixed': return { icon: ThumbsUp, color: 'text-yellow-500', bg: 'bg-yellow-500/10', label: 'Mixed', rotate: '-rotate-90' };
      case 'bad': return { icon: ThumbsDown, color: 'text-red-500', bg: 'bg-red-500/10', label: 'Bad', rotate: '' };
      default: return { icon: ThumbsUp, color: 'text-muted-foreground', bg: 'bg-muted', label: 'Unknown', rotate: '' };
    }
  };

  const getReasonLabel = (reason) => {
    const map = {
      good_fit: 'Good fit',
      useful_trigger: 'Useful trigger',
      right_contact: 'Right contact',
      weak_fit: 'Weak fit',
      weak_or_missing_evidence: 'Weak/missing evidence',
      wrong_or_missing_contact: 'Wrong/missing contact',
      other: 'Other'
    };
    return map[reason] || reason || 'No reason provided';
  };

  return (
    <>
      <Helmet>
        <title>Overview - LeadScout Portal</title>
        <meta name="description" content="Dashboard overview of your lead intelligence and briefs" />
      </Helmet>
      <div className="flex h-screen overflow-hidden bg-background">
        <Sidebar isOpen={isSidebarOpen} onClose={() => setIsSidebarOpen(false)} />
        <div className="flex-1 flex flex-col overflow-hidden">
          <Header onMenuClick={() => setIsSidebarOpen(true)} />
          <main className="flex-1 overflow-y-auto">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5 }}
              >
                <div className="mb-8">
                  <h1 className="text-3xl font-bold mb-2" style={{ letterSpacing: '-0.02em' }}>Overview</h1>
                  <p className="text-muted-foreground">Your lead intelligence dashboard</p>
                </div>

                {/* Summary Section */}
                {summaryLoading ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
                    {[1, 2, 3, 4].map((i) => (
                      <Card key={i}>
                        <CardHeader className="pb-2">
                          <Skeleton className="h-4 w-24" />
                        </CardHeader>
                        <CardContent>
                          <Skeleton className="h-10 w-16 mb-2" />
                          <Skeleton className="h-3 w-32" />
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                ) : summaryError ? (
                  <Card className="border-destructive/30 bg-destructive/5 mb-8">
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2 text-destructive">
                        <AlertCircle className="h-5 w-5" />
                        Error Loading Summary
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="text-muted-foreground">{summaryError}</p>
                    </CardContent>
                  </Card>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
                    <Card>
                      <CardHeader className="flex flex-row items-center justify-between pb-2">
                        <CardTitle className="text-sm font-medium">Total Companies</CardTitle>
                        <FileText className="h-4 w-4 text-muted-foreground" />
                      </CardHeader>
                      <CardContent>
                        <div className="text-3xl font-bold">{summaryData?.total_companies || 0}</div>
                        <p className="text-xs text-muted-foreground mt-1">Processed accounts</p>
                      </CardContent>
                    </Card>

                    <Card>
                      <CardHeader className="flex flex-row items-center justify-between pb-2">
                        <CardTitle className="text-sm font-medium">Target Accounts</CardTitle>
                        <Target className="h-4 w-4 text-muted-foreground" />
                      </CardHeader>
                      <CardContent>
                        <div className="text-3xl font-bold text-green-400">{summaryData?.target_companies || 0}</div>
                        <p className="text-xs text-muted-foreground mt-1">Score 70+</p>
                      </CardContent>
                    </Card>

                    <Card>
                      <CardHeader className="flex flex-row items-center justify-between pb-2">
                        <CardTitle className="text-sm font-medium">Non-Target Accounts</CardTitle>
                        <Eye className="h-4 w-4 text-muted-foreground" />
                      </CardHeader>
                      <CardContent>
                        <div className="text-3xl font-bold text-yellow-400">{summaryData?.non_target_companies || 0}</div>
                        <p className="text-xs text-muted-foreground mt-1">Watch & Reject</p>
                      </CardContent>
                    </Card>

                    <Card>
                      <CardHeader className="flex flex-row items-center justify-between pb-2">
                        <CardTitle className="text-sm font-medium">Generated Briefs</CardTitle>
                        <TrendingUp className="h-4 w-4 text-muted-foreground" />
                      </CardHeader>
                      <CardContent>
                        <div className="text-3xl font-bold">{summaryData?.companies_with_finalized_brief || 0}</div>
                        <p className="text-xs text-muted-foreground mt-1">Accounts with full briefs</p>
                      </CardContent>
                    </Card>
                  </div>
                )}

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
                  {/* Recent Briefs Section */}
                  <Card>
                    <CardHeader>
                      <CardTitle>Recent Finalized Briefs</CardTitle>
                      <CardDescription>Latest generated company intelligence reports</CardDescription>
                    </CardHeader>
                    <CardContent>
                      {briefsLoading ? (
                        <div className="space-y-4">
                          {[1, 2, 3].map((i) => (
                            <div key={i} className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
                              <div className="space-y-2">
                                <Skeleton className="h-4 w-32" />
                                <Skeleton className="h-3 w-24" />
                              </div>
                              <Skeleton className="h-6 w-16" />
                            </div>
                          ))}
                        </div>
                      ) : briefsError ? (
                        <div className="p-4 bg-destructive/10 border border-destructive/20 rounded-lg flex items-start gap-3">
                          <AlertCircle className="h-5 w-5 text-destructive shrink-0 mt-0.5" />
                          <p className="text-sm text-destructive">{briefsError}</p>
                        </div>
                      ) : (
                        <>
                          <div className="space-y-4">
                            {briefsData.length > 0 ? briefsData.map((brief) => (
                              <div
                                key={brief.company_id}
                                className="flex items-center justify-between p-3 rounded-lg bg-muted/50 hover:bg-muted transition-all duration-200 cursor-pointer"
                                onClick={() => navigate(`/briefs/${brief.company_id}`)}
                              >
                                <div className="flex-1 min-w-0">
                                  <p className="font-medium truncate">{brief.company_name}</p>
                                  <p className="text-sm text-muted-foreground truncate">{brief.industry || 'Unknown Industry'}</p>
                                </div>
                                <div className="flex items-center gap-3 ml-4">
                                  <div className="text-right">
                                    <p className="text-lg font-bold">{brief.fit_score || 0}</p>
                                  </div>
                                  {getScoreBadge(brief.fit_score || 0)}
                                </div>
                              </div>
                            )) : (
                              <p className="text-sm text-muted-foreground text-center py-4">No finalized briefs found.</p>
                            )}
                          </div>
                          <Button
                            variant="outline"
                            className="w-full mt-4"
                            onClick={() => navigate('/briefs')}
                          >
                            View all briefs
                            <ArrowRight className="ml-2 h-4 w-4" />
                          </Button>
                        </>
                      )}
                    </CardContent>
                  </Card>

                  {/* Latest Activity Section */}
                  <Card>
                    <CardHeader>
                      <CardTitle>Latest Activity</CardTitle>
                      <CardDescription>System processing and updates</CardDescription>
                    </CardHeader>
                    <CardContent>
                       <div className="space-y-6">
                          <div className="flex items-center gap-3 p-4 rounded-lg bg-muted/50 border border-border">
                            <Clock className="h-8 w-8 text-primary opacity-80" />
                            <div>
                              <p className="font-medium">Latest Brief Generation</p>
                              <p className="text-sm text-muted-foreground">
                                {summaryData?.latest_final_brief_at 
                                  ? new Date(summaryData.latest_final_brief_at).toLocaleString() 
                                  : briefsData?.length > 0
                                  ? new Date(briefsData[0].final_brief_generated_at || briefsData[0].created_at || Date.now()).toLocaleString()
                                  : 'No activity recorded'}
                              </p>
                            </div>
                          </div>

                          <div>
                            <h4 className="text-xs font-semibold mb-3 text-muted-foreground uppercase tracking-wider">Latest Brief Feedback</h4>
                            {feedbackLoading ? (
                              <div className="space-y-2">
                                {[1, 2, 3].map((i) => (
                                  <div key={i} className="flex items-center justify-between p-3 rounded-lg bg-muted/30">
                                    <div className="flex items-center gap-3">
                                      <Skeleton className="h-8 w-8 rounded-full" />
                                      <div className="space-y-2">
                                        <Skeleton className="h-4 w-24" />
                                        <Skeleton className="h-3 w-32" />
                                      </div>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            ) : feedbackError ? (
                              <div className="p-4 bg-destructive/10 border border-destructive/20 rounded-lg flex items-start gap-3">
                                <AlertCircle className="h-5 w-5 text-destructive shrink-0 mt-0.5" />
                                <p className="text-sm text-destructive">{feedbackError}</p>
                              </div>
                            ) : (
                              <div className="space-y-2">
                                {feedbackData.length > 0 ? feedbackData.map((fb) => {
                                  const config = getVerdictConfig(fb.brief_verdict);
                                  const Icon = config.icon;
                                  // Try to find company name from recent briefs, fallback to ID
                                  const companyName = briefsData.find(b => b.company_id === fb.company_id)?.company_name || fb.company_id;

                                  return (
                                    <div 
                                      key={fb.id} 
                                      onClick={() => navigate(`/briefs/${fb.company_id}`)}
                                      className="flex items-center justify-between p-3 rounded-lg bg-muted/30 hover:bg-muted transition-all cursor-pointer border border-transparent hover:border-border"
                                    >
                                      <div className="flex items-center gap-3 min-w-0">
                                        <div className={`p-2 rounded-full shrink-0 ${config.bg} ${config.color}`}>
                                          <Icon className={`h-4 w-4 ${config.rotate}`} />
                                        </div>
                                        <div className="min-w-0">
                                          <p className="font-medium text-sm truncate">{companyName}</p>
                                          <div className="flex items-center gap-1.5 text-xs text-muted-foreground mt-0.5">
                                            <span className={`font-medium ${config.color}`}>{config.label}</span>
                                            <span>•</span>
                                            <span className="truncate">{getReasonLabel(fb.quick_reason)}</span>
                                          </div>
                                        </div>
                                      </div>
                                      <div className="text-xs text-muted-foreground shrink-0 ml-3">
                                        {new Date(fb.updated_at || fb.created_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                                      </div>
                                    </div>
                                  );
                                }) : (
                                  <p className="text-sm text-muted-foreground text-center py-6 border border-dashed border-border rounded-lg">
                                    No brief feedback recorded yet.
                                  </p>
                                )}
                              </div>
                            )}
                          </div>
                       </div>
                    </CardContent>
                  </Card>
                </div>
              </motion.div>
            </div>
          </main>
        </div>
      </div>
    </>
  );
};

export default OverviewDashboard;
