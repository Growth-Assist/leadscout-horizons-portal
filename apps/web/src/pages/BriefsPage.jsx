
import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Helmet } from 'react-helmet';
import { useSearchParams } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { DropdownMenu, DropdownMenuCheckboxItem, DropdownMenuContent, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Skeleton } from '@/components/ui/skeleton';
import Header from '@/components/Header.jsx';
import Sidebar from '@/components/Sidebar.jsx';
import BriefDetailDrawer from '@/components/BriefDetailDrawer.jsx';
import { Search, ArrowUpDown, FileText, AlertCircle, ExternalLink, Download, ChevronDown } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { supabase } from '@/services/supabaseDataService.js';
import { useAuth } from '@/contexts/AuthContext.jsx';
import { cn } from '@/lib/utils.js';

const PUBLIC_BASE_URL = 'https://poc.growth-assist.co.uk';

const normalizeDecision = (rawDecision) => {
  if (!rawDecision) return '';
  const lower = rawDecision.toLowerCase();
  if (lower.includes('target')) return 'Target';
  if (lower.includes('watch')) return 'Watch';
  if (lower.includes('reject') || lower.includes('disqualify')) return 'Reject';
  return rawDecision.charAt(0).toUpperCase() + rawDecision.slice(1);
};

const getDecisionBadge = (decision) => {
  const lower = decision?.toLowerCase() || '';
  if (lower === 'target') return <Badge className="bg-green-500/20 text-green-400 border-green-500/30">Target</Badge>;
  if (lower === 'watch') return <Badge className="bg-yellow-500/20 text-yellow-400 border-yellow-500/30">Watch</Badge>;
  if (lower === 'reject') return <Badge className="bg-red-500/20 text-red-400 border-red-500/30">Reject</Badge>;
  return <Badge className="bg-muted text-muted-foreground">{decision || 'N/A'}</Badge>;
};

const BriefsPage = () => {
  const { client_id } = useAuth();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  
  // Drawer state management synced with URL
  const [searchParams, setSearchParams] = useSearchParams();
  const [selectedCompanyId, setSelectedCompanyId] = useState(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  useEffect(() => {
    const compId = searchParams.get('company');
    if (compId) {
      setSelectedCompanyId(compId);
      setIsDrawerOpen(true);
    } else {
      setIsDrawerOpen(false);
      const timer = setTimeout(() => setSelectedCompanyId(null), 300); // Wait for exit animation
      return () => clearTimeout(timer);
    }
  }, [searchParams]);

  const onSelectCompany = useCallback((companyId) => {
    setSearchParams(prev => {
      prev.set('company', companyId);
      return prev;
    });
  }, [setSearchParams]);

  const onCloseDrawer = () => {
    setSearchParams(prev => {
      prev.delete('company');
      return prev;
    });
  };

  // Data fetching and UI state
  const [rawData, setRawData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  const [searchQuery, setSearchQuery] = useState('');
  const [industryFilter, setIndustryFilter] = useState('all');
  const [campaignFilter, setCampaignFilter] = useState('all');
  const [signalTypeFilter, setSignalTypeFilter] = useState('all');
  const [verdictFilter, setVerdictFilter] = useState([]);
  const [contactedFilter, setContactedFilter] = useState('all');
  const [reviewStatusFilter, setReviewStatusFilter] = useState('all');
  
  const [sortField, setSortField] = useState('latest_logged_at');
  const [sortDirection, setSortDirection] = useState('desc');
  
  const [currentPage, setCurrentPage] = useState(1);
  const [rowsPerPage] = useState(10);

  const fetchBriefs = useCallback(async () => {
    if (!client_id) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);
      
      if (!supabase) {
        throw new Error('Supabase client is not initialized');
      }

      const { data: detailData, error: fetchError } = await supabase
        .from('portal_target_company_detail')
        .select('client_id, company_id, latest_run_id, final_brief_run_id, name, website, industry, fit_score, decision, latest_logged_at, campaign_id, signal_id, has_finalized_brief, final_brief_generated_at')
        .eq('client_id', client_id)
        .order('latest_logged_at', { ascending: false, nullsFirst: false });

      if (fetchError) throw fetchError;

      let signalsData = [];
      try {
        const { data: sigData, error: sigError } = await supabase
          .from('portal_company_signals')
          .select('client_id, company_id, signal_id, type, summary, date')
          .eq('client_id', client_id);
          
        if (sigError) throw sigError;
        signalsData = sigData || [];
      } catch (sigErr) {
        console.warn('Failed to fetch company signals, continuing without them:', sigErr);
      }

      let feedbackData = [];
      try {
        const { data: fbData, error: fbError } = await supabase
          .from('portal_brief_feedback')
          .select('client_id, company_id, run_id, brief_verdict, contacted')
          .eq('client_id', client_id);
          
        if (fbError) throw fbError;
        feedbackData = fbData || [];
      } catch (fbErr) {
        console.warn('Failed to fetch brief feedback, continuing without it:', fbErr);
      }

      const signalTypesByCompanyId = new Map();
      signalsData.forEach(sig => {
        if (sig.company_id && sig.type) {
          if (!signalTypesByCompanyId.has(sig.company_id)) {
            signalTypesByCompanyId.set(sig.company_id, new Set());
          }
          signalTypesByCompanyId.get(sig.company_id).add(sig.type);
        }
      });

      const feedbackMap = new Map();
      feedbackData.forEach(fb => {
        if (fb.company_id && fb.run_id) {
          feedbackMap.set(`${fb.company_id}_${fb.run_id}`, fb);
        }
      });

      const enrichedData = (detailData || []).map(c => {
        const fb = feedbackMap.get(`${c.company_id}_${c.final_brief_run_id}`);
        return {
          ...c,
          signal_types: Array.from(signalTypesByCompanyId.get(c.company_id) || []),
          feedback_verdict: fb?.brief_verdict || null,
          feedback_contacted: fb?.contacted || false
        };
      });

      setRawData(enrichedData);
    } catch (err) {
      console.error('Failed to fetch briefs:', err);
      setError('Failed to load companies from Supabase. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [client_id]);

  useEffect(() => {
    fetchBriefs();
  }, [fetchBriefs]);

  const formatLabel = (str) => {
    if (!str) return '';
    return str.replace(/[_-]/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
  };

  const toggleVerdict = (v) => {
    setVerdictFilter(prev => 
      prev.includes(v) ? prev.filter(item => item !== v) : [...prev, v]
    );
    setCurrentPage(1);
  };

  const processedData = useMemo(() => {
    let mapped = rawData.map(row => {
      const fb = row.final_brief_json || {};
      const fbCompany = fb.research_appendix?.company || {};

      const rawScoreVal = row.fit_score;
      const parsedScore = rawScoreVal !== null && rawScoreVal !== undefined && rawScoreVal !== '' 
        ? Number(rawScoreVal) 
        : null;

      const snapshotScore = Number.isFinite(parsedScore) ? parsedScore : null;
      const snapshotDecision = row.decision || '';

      return {
        ...row,
        mappedName: row.name || fb.company_name || row.company_id,
        mappedWebsite: row.website,
        mappedIndustry: row.industry || fbCompany.industry || 'Unknown',
        mappedLocation: row.locations || row.postcode || fbCompany.address || 'Unknown',
        mappedScore: snapshotScore,
        mappedDecision: normalizeDecision(snapshotDecision),
        mappedUpdated: row.score_updated_at || row.latest_logged_at || null,
        hasFinalizedBrief: row.has_finalized_brief,
        finalBriefRunId: row.final_brief_run_id
      };
    });

    let filtered = mapped.filter(item => {
      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        const match = (item.mappedName?.toLowerCase().includes(q)) ||
                      (item.mappedWebsite?.toLowerCase().includes(q)) ||
                      (item.mappedIndustry?.toLowerCase().includes(q)) ||
                      (item.company_id?.toLowerCase().includes(q));
        if (!match) return false;
      }
      
      if (industryFilter !== 'all' && item.mappedIndustry !== industryFilter) return false;
      if (campaignFilter !== 'all' && item.campaign_id !== campaignFilter) return false;
      if (signalTypeFilter !== 'all' && !(item.signal_types || []).includes(signalTypeFilter)) return false;

      if (verdictFilter.length > 0) {
        if (!verdictFilter.includes(item.feedback_verdict)) return false;
      }

      if (contactedFilter !== 'all') {
        const isContacted = !!item.feedback_contacted;
        if (contactedFilter === 'yes' && !isContacted) return false;
        if (contactedFilter === 'no' && isContacted) return false;
      }

      if (reviewStatusFilter !== 'all') {
        const isReviewed = item.feedback_verdict !== null && item.feedback_verdict !== undefined && item.feedback_verdict !== '';
        if (reviewStatusFilter === 'reviewed' && !isReviewed) return false;
        if (reviewStatusFilter === 'not_reviewed' && isReviewed) return false;
      }

      return true;
    });

    filtered.sort((a, b) => {
      let valA = a[sortField];
      let valB = b[sortField];
      
      if (sortField === 'company_name') { valA = a.mappedName; valB = b.mappedName; }
      if (sortField === 'industry') { valA = a.mappedIndustry; valB = b.mappedIndustry; }
      if (sortField === 'fit_score') { valA = a.mappedScore; valB = b.mappedScore; }
      if (sortField === 'latest_logged_at') { valA = a.mappedUpdated; valB = b.mappedUpdated; }

      if (sortField === 'industry') {
        const isAUnknown = !valA || valA === 'Unknown';
        const isBUnknown = !valB || valB === 'Unknown';
        if (isAUnknown && isBUnknown) return 0;
        if (isAUnknown) return 1;
        if (isBUnknown) return -1;
      } else if (sortField === 'fit_score') {
        if (valA === null && valB === null) return 0;
        if (valA === null) return 1;
        if (valB === null) return -1;
      } else {
        if (valA === null || valA === undefined) valA = '';
        if (valB === null || valB === undefined) valB = '';
      }

      if (valA < valB) return sortDirection === 'asc' ? -1 : 1;
      if (valA > valB) return sortDirection === 'asc' ? 1 : -1;
      return 0;
    });

    return filtered;
  }, [rawData, searchQuery, industryFilter, campaignFilter, signalTypeFilter, verdictFilter, contactedFilter, reviewStatusFilter, sortField, sortDirection]);

  const industries = [...new Set(rawData.map(b => b.industry || (b.final_brief_json?.research_appendix?.company?.industry) || 'Unknown').filter(i => i && i !== 'Unknown'))].sort();
  const campaigns = [...new Set(rawData.map(b => b.campaign_id).filter(Boolean))].sort();
  const signalTypes = [...new Set(rawData.flatMap(b => b.signal_types).filter(Boolean))].sort();
  const verdicts = [...new Set(rawData.map(b => b.feedback_verdict).filter(Boolean))].sort();

  const totalPages = Math.max(1, Math.ceil(processedData.length / rowsPerPage));
  const paginatedBriefs = processedData.slice(
    (currentPage - 1) * rowsPerPage,
    currentPage * rowsPerPage
  );

  // Drawer Navigation Logic
  const selectedIndex = selectedCompanyId ? processedData.findIndex(b => b.company_id === selectedCompanyId) : -1;
  const hasPrevious = selectedIndex > 0;
  const hasNext = selectedIndex >= 0 && selectedIndex < processedData.length - 1;

  const goToPreviousBrief = useCallback(() => {
    if (hasPrevious) {
      onSelectCompany(processedData[selectedIndex - 1].company_id);
    }
  }, [hasPrevious, processedData, selectedIndex, onSelectCompany]);

  const goToNextBrief = useCallback(() => {
    if (hasNext) {
      onSelectCompany(processedData[selectedIndex + 1].company_id);
    }
  }, [hasNext, processedData, selectedIndex, onSelectCompany]);

  const handleSort = (field) => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('desc');
    }
  };

  const handleRowClick = (event, brief) => {
    event.stopPropagation();
    onSelectCompany(brief.company_id);
  };

  if (!client_id) {
    return (
      <>
        <Helmet>
          <title>Companies - LeadScout Portal</title>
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

  return (
    <>
      <Helmet>
        <title>Companies - LeadScout Portal</title>
        <meta name="description" content="Browse and filter scored companies and intelligence briefs" />
      </Helmet>
      <div className="flex h-screen overflow-hidden bg-background">
        <Sidebar isOpen={isSidebarOpen} onClose={() => setIsSidebarOpen(false)} />
        <div className="flex-1 flex flex-col overflow-hidden relative">
          <Header onMenuClick={() => setIsSidebarOpen(true)} />
          <main className="flex-1 overflow-y-auto">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5 }}
              >
                <div className="mb-8">
                  <h1 className="text-3xl font-bold mb-2 text-foreground" style={{ letterSpacing: '-0.02em' }}>Companies</h1>
                  <p className="text-muted-foreground">Browse scored target companies and generated intelligence reports</p>
                </div>

                <Card className="mb-6 bg-card border-border/50 text-card-foreground shadow-sm">
                  <CardHeader>
                    <CardTitle>Search and Filter</CardTitle>
                    <CardDescription>Find specific target companies or filter by criteria</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-7 gap-4">
                      <div className="relative md:col-span-2 lg:col-span-2 xl:col-span-2">
                        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input
                          placeholder="Search by name, website, industry, or ID..."
                          value={searchQuery}
                          onChange={(e) => {
                            setSearchQuery(e.target.value);
                            setCurrentPage(1);
                          }}
                          className="pl-10 text-foreground bg-background"
                        />
                      </div>
                      
                      <Select value={industryFilter} onValueChange={(v) => { setIndustryFilter(v); setCurrentPage(1); }}>
                        <SelectTrigger className="bg-background">
                          <SelectValue placeholder="Industry" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">All industries</SelectItem>
                          {industries.map(industry => (
                            <SelectItem key={industry} value={industry}>{industry}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      
                      <Select value={campaignFilter} onValueChange={(v) => { setCampaignFilter(v); setCurrentPage(1); }}>
                        <SelectTrigger className="bg-background">
                          <SelectValue placeholder="Campaign ID" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">All campaigns</SelectItem>
                          {campaigns.map(camp => (
                            <SelectItem key={camp} value={camp}>{camp}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      
                      <Select value={signalTypeFilter} onValueChange={(v) => { setSignalTypeFilter(v); setCurrentPage(1); }}>
                        <SelectTrigger className="bg-background">
                          <SelectValue placeholder="Signal Type" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">All signal types</SelectItem>
                          {signalTypes.map(sig => (
                            <SelectItem key={sig} value={sig}>{formatLabel(sig)}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>

                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button 
                            variant="outline" 
                            className="w-full justify-between bg-background font-normal border-input hover:bg-background/90"
                            style={{ 
                              color: verdictFilter.length === 0 ? "hsl(var(--muted-foreground))" : "hsl(var(--foreground))"
                            }}
                          >
                            <span className="truncate">
                              {verdictFilter.length === 0 
                                ? "Brief Verdict" 
                                : verdictFilter.length === 1 
                                ? verdictFilter[0] 
                                : `${verdictFilter.length} selected`}
                            </span>
                            <ChevronDown className="h-4 w-4 opacity-50 shrink-0 ml-2" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent className="w-56" align="start">
                          {verdicts.map(v => (
                            <DropdownMenuCheckboxItem
                              key={v}
                              checked={verdictFilter.includes(v)}
                              onCheckedChange={() => toggleVerdict(v)}
                            >
                              {v}
                            </DropdownMenuCheckboxItem>
                          ))}
                          {verdicts.length === 0 && (
                            <div className="p-2 text-sm text-muted-foreground text-center">No verdicts found</div>
                          )}
                        </DropdownMenuContent>
                      </DropdownMenu>

                      <Select value={contactedFilter} onValueChange={(v) => { setContactedFilter(v); setCurrentPage(1); }}>
                        <SelectTrigger className="bg-background">
                          <SelectValue placeholder="Contacted" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">Contacted: All</SelectItem>
                          <SelectItem value="yes">Yes</SelectItem>
                          <SelectItem value="no">No</SelectItem>
                        </SelectContent>
                      </Select>

                      <Select value={reviewStatusFilter} onValueChange={(v) => { setReviewStatusFilter(v); setCurrentPage(1); }}>
                        <SelectTrigger className="bg-background">
                          <SelectValue placeholder="Review Status" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">Review Status: All</SelectItem>
                          <SelectItem value="reviewed">Reviewed</SelectItem>
                          <SelectItem value="not_reviewed">Not reviewed</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </CardContent>
                </Card>

                {error && (
                  <Card className="mb-6 border-destructive/30 bg-destructive/5 text-destructive-foreground">
                    <CardContent className="pt-6">
                      <div className="flex items-center gap-2 text-destructive mb-2">
                        <AlertCircle className="h-5 w-5" />
                        <p className="font-semibold">Error Loading Companies</p>
                      </div>
                      <p className="text-destructive/80 text-sm">{error}</p>
                    </CardContent>
                  </Card>
                )}

                <Card className="bg-card border-border/50 text-card-foreground shadow-sm">
                  <CardHeader className="flex flex-row items-center justify-between bg-muted/10 border-b border-border/50">
                    <div>
                      <CardTitle className="text-base text-foreground">Scored Companies</CardTitle>
                      <CardDescription>
                        Showing {paginatedBriefs.length} of {processedData.length} target companies
                      </CardDescription>
                    </div>
                  </CardHeader>
                  <CardContent className="p-0">
                    <div className="overflow-x-auto">
                      <Table>
                        <TableHeader>
                          <TableRow className="hover:bg-transparent">
                            <TableHead className="cursor-pointer text-foreground" onClick={() => handleSort('company_name')}>
                              <div className="flex items-center gap-2">
                                Company
                                <ArrowUpDown className="h-4 w-4" />
                              </div>
                            </TableHead>
                            <TableHead className="cursor-pointer text-foreground" onClick={() => handleSort('industry')}>
                              <div className="flex items-center gap-2">
                                Industry
                                <ArrowUpDown className="h-4 w-4" />
                              </div>
                            </TableHead>
                            <TableHead className="text-foreground">Location</TableHead>
                            <TableHead className="cursor-pointer text-foreground" onClick={() => handleSort('fit_score')}>
                              <div className="flex items-center gap-2">
                                Score
                                <ArrowUpDown className="h-4 w-4" />
                              </div>
                            </TableHead>
                            <TableHead className="text-foreground">Decision</TableHead>
                            <TableHead className="cursor-pointer text-foreground" onClick={() => handleSort('latest_logged_at')}>
                              <div className="flex items-center gap-2">
                                Updated
                                <ArrowUpDown className="h-4 w-4" />
                              </div>
                            </TableHead>
                            <TableHead className="text-right text-foreground">Actions</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {loading ? (
                            Array.from({ length: 5 }).map((_, i) => (
                              <TableRow key={i}>
                                <TableCell><Skeleton className="h-8 w-48" /></TableCell>
                                <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                                <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                                <TableCell><Skeleton className="h-6 w-10" /></TableCell>
                                <TableCell><Skeleton className="h-6 w-16" /></TableCell>
                                <TableCell><Skeleton className="h-4 w-20" /></TableCell>
                                <TableCell><Skeleton className="h-8 w-8 ml-auto" /></TableCell>
                              </TableRow>
                            ))
                          ) : paginatedBriefs.length === 0 ? (
                            <TableRow>
                              <TableCell colSpan={7} className="h-32 text-center text-muted-foreground">
                                No companies found matching your criteria.
                              </TableCell>
                            </TableRow>
                          ) : (
                            paginatedBriefs.map((brief) => (
                              <TableRow
                                key={brief.company_id}
                                className={cn(
                                  "cursor-pointer hover:bg-muted/50 transition-colors",
                                  selectedCompanyId === brief.company_id && "bg-muted/30"
                                )}
                                onClick={(e) => handleRowClick(e, brief)}
                              >
                                <TableCell>
                                  <div className="font-medium text-primary">{brief.mappedName}</div>
                                  <div className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
                                    {brief.mappedWebsite || brief.company_id.substring(0, 8)}
                                    {brief.mappedWebsite && (
                                      <a 
                                        href={brief.mappedWebsite.startsWith('http') ? brief.mappedWebsite : `https://${brief.mappedWebsite}`} 
                                        target="_blank" 
                                        rel="noreferrer" 
                                        className="text-muted-foreground hover:text-primary transition-colors inline-flex"
                                        onClick={(e) => e.stopPropagation()}
                                        aria-label={`Visit ${brief.mappedName} website`}
                                      >
                                        <ExternalLink className="h-3 w-3" />
                                      </a>
                                    )}
                                  </div>
                                </TableCell>
                                <TableCell className="text-muted-foreground">{brief.mappedIndustry}</TableCell>
                                <TableCell className="text-muted-foreground truncate max-w-[200px]" title={brief.mappedLocation}>{brief.mappedLocation}</TableCell>
                                <TableCell>
                                  <span className={cn(
                                    "text-lg font-bold tabular-nums",
                                    brief.mappedScore !== null ? "text-foreground" : "text-muted-foreground font-normal text-sm"
                                  )}>
                                    {brief.mappedScore !== null ? brief.mappedScore : 'N/A'}
                                  </span>
                                </TableCell>
                                <TableCell>{getDecisionBadge(brief.mappedDecision)}</TableCell>
                                <TableCell className="text-muted-foreground tabular-nums text-sm">
                                  {brief.mappedUpdated ? new Date(brief.mappedUpdated).toLocaleDateString() : 'N/A'}
                                </TableCell>
                                <TableCell>
                                  <div className="flex items-center justify-end gap-1">
                                    {Boolean(brief.hasFinalizedBrief && brief.company_id && brief.client_id && brief.finalBriefRunId) && (
                                      <>
                                        <Button
                                          variant="ghost"
                                          size="icon"
                                          className="h-8 w-8 text-muted-foreground hover:text-foreground"
                                          title="Open HTML Brief"
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            const htmlUrl = `${PUBLIC_BASE_URL}/outputs/final-brief/${encodeURIComponent(brief.company_id)}/html?client=${encodeURIComponent(brief.client_id)}&run_id=${encodeURIComponent(brief.finalBriefRunId)}`;
                                            window.open(htmlUrl, '_blank');
                                          }}
                                        >
                                          <ExternalLink className="h-4 w-4" />
                                          <span className="sr-only">Open HTML</span>
                                        </Button>
                                        <Button
                                          variant="ghost"
                                          size="icon"
                                          className="h-8 w-8 text-muted-foreground hover:text-foreground"
                                          title="Download PDF"
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            const pdfUrl = `${PUBLIC_BASE_URL}/outputs/final-brief/${encodeURIComponent(brief.company_id)}/pdf-share?client=${encodeURIComponent(brief.client_id)}&run_id=${encodeURIComponent(brief.finalBriefRunId)}`;
                                            window.open(pdfUrl, '_blank');
                                          }}
                                        >
                                          <Download className="h-4 w-4" />
                                          <span className="sr-only">Download PDF</span>
                                        </Button>
                                      </>
                                    )}
                                    <Button
                                      variant="ghost"
                                      size="icon"
                                      className="h-8 w-8 text-muted-foreground hover:text-primary"
                                      title="View Details"
                                      onClick={(e) => handleRowClick(e, brief)}
                                    >
                                      <FileText className="h-4 w-4" />
                                      <span className="sr-only">View Details</span>
                                    </Button>
                                  </div>
                                </TableCell>
                              </TableRow>
                            ))
                          )}
                        </TableBody>
                      </Table>
                    </div>
                    {!loading && totalPages > 1 && (
                      <div className="flex items-center justify-between p-4 border-t border-border/50">
                        <Button
                          variant="outline"
                          size="sm"
                          className="bg-transparent"
                          onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                          disabled={currentPage === 1}
                        >
                          Previous
                        </Button>
                        <span className="text-sm font-medium text-muted-foreground">
                          Page {currentPage} of {totalPages}
                        </span>
                        <Button
                          variant="outline"
                          size="sm"
                          className="bg-transparent"
                          onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                          disabled={currentPage === totalPages}
                        >
                          Next
                        </Button>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </motion.div>
            </div>
          </main>
          
          <AnimatePresence>
            {isDrawerOpen && selectedCompanyId && (
              <BriefDetailDrawer
                companyId={selectedCompanyId}
                clientId={client_id}
                isOpen={isDrawerOpen}
                onClose={onCloseDrawer}
                onPrevious={goToPreviousBrief}
                onNext={goToNextBrief}
                hasPrevious={hasPrevious}
                hasNext={hasNext}
                currentIndex={selectedIndex >= 0 ? selectedIndex + 1 : 0}
                totalCount={processedData.length}
              />
            )}
          </AnimatePresence>
          
        </div>
      </div>
    </>
  );
};

export default BriefsPage;
