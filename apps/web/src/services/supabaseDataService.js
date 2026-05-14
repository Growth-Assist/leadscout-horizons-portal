
import { supabase } from '@/lib/supabaseClient.js';

// Re-export supabase for backward compatibility with any other direct importers
export { supabase };

class SupabaseDataService {
  async fetchDashboardSummary(clientId) {
    if (!clientId) return null;
    try {
      const { data, error } = await supabase
        .from('portal_dashboard_summary')
        .select('*')
        .eq('client_id', clientId)
        .maybeSingle();

      if (error) {
        console.error('Supabase query error in fetchDashboardSummary:', error);
        throw error;
      }

      if (!data) {
        return {
          total_companies: 0,
          target_companies: 0,
          non_target_companies: 0,
          companies_with_finalized_brief: 0,
          latest_final_brief_at: null,
          last_updated_at: null
        };
      }

      return {
        total_companies: data.total_companies || 0,
        target_companies: data.target_companies || 0,
        non_target_companies: data.non_target_companies || 0,
        companies_with_finalized_brief: data.companies_with_finalized_brief || 0,
        latest_final_brief_at: data.latest_final_brief_at || null,
        last_updated_at: data.last_updated_at || null
      };
    } catch (error) {
      console.error('Error in fetchDashboardSummary:', error);
      throw error;
    }
  }

  async fetchCompaniesList(clientId, filters = {}, sort = { field: 'latest_logged_at', direction: 'desc' }) {
    if (!clientId) return [];
    try {
      let query = supabase.from('portal_company_latest').select('*').eq('client_id', clientId);

      if (filters.searchQuery) {
        query = query.ilike('company_name', `%${filters.searchQuery}%`);
      }
      if (filters.decision && filters.decision !== 'all') {
        query = query.eq('decision', filters.decision);
      }
      if (filters.industry && filters.industry !== 'all') {
        query = query.ilike('industry', `%${filters.industry}%`);
      }
      if (filters.hasFinalizedBrief) {
        query = query.eq('has_finalized_brief', true);
      }
      if (filters.scoreBand && filters.scoreBand !== 'all') {
        if (filters.scoreBand === 'target') query = query.gte('fit_score', 70);
        if (filters.scoreBand === 'watch') query = query.gte('fit_score', 50).lt('fit_score', 70);
        if (filters.scoreBand === 'reject') query = query.lt('fit_score', 50);
      }

      if (sort.field) {
        query = query.order(sort.field, { ascending: sort.direction === 'asc' });
      }

      const { data, error } = await query;
      if (error) {
        console.error('Supabase query error in fetchCompaniesList:', error);
        throw error;
      }
      return data || [];
    } catch (error) {
      console.error('Error fetching companies list:', error);
      throw error;
    }
  }

  async fetchRecentFinalizedBriefs(clientId, limit = 5) {
    if (!clientId) return [];
    try {
      const { data, error } = await supabase
        .from('portal_recent_finalized_briefs')
        .select('client_id, company_id, company_name, website, industry, fit_score, decision, final_brief_run_id, final_brief_generated_at')
        .eq('client_id', clientId)
        .order('final_brief_generated_at', { ascending: false })
        .limit(limit);
        
      if (error) {
        console.error('Supabase query error in fetchRecentFinalizedBriefs:', error);
        return []; // Return empty array on failure to prevent cascading errors
      }
      return data || [];
    } catch (error) {
      console.error('Error fetching recent finalized briefs:', error);
      return []; // Return empty array on failure to prevent cascading errors
    }
  }

  async fetchCompanyDetail(clientId, companyId) {
    if (!clientId) return null;
    try {
      console.log('Executing fetchCompanyDetail query for:', { clientId, companyId });
      
      const { data, error } = await supabase
        .from('portal_company_detail')
        .select(`
          client_id,
          company_id,
          latest_run_id,
          score_run_id,
          final_brief_run_id,
          name,
          website,
          fit_score,
          decision,
          final_brief_generated_at,
          final_brief_fit_score,
          final_brief_decision,
          html_object_path,
          pdf_object_path,
          final_brief_json,
          has_finalized_brief
        `)
        .eq('client_id', clientId)
        .eq('company_id', companyId)
        .single();
        
      if (error) {
        console.error('fetchCompanyDetail Supabase error:', {
          message: error.message,
          code: error.code,
          details: error.details
        });
        throw error;
      }

      return data;
    } catch (error) {
      console.error('Exception in fetchCompanyDetail:', error.message);
      throw error;
    }
  }

  async fetchCompanyContacts(clientId, companyId) {
    if (!clientId) return [];
    try {
      const { data, error } = await supabase
        .from('portal_company_contacts')
        .select('*')
        .eq('client_id', clientId)
        .eq('company_id', companyId);
        
      if (error) {
        console.error('Supabase query error in fetchCompanyContacts:', error);
        throw error;
      }
      return data || [];
    } catch (error) {
      console.error('Error fetching company contacts:', error);
      throw error;
    }
  }

  async fetchCompanyProperties(clientId, companyId) {
    if (!clientId) return [];
    try {
      const { data, error } = await supabase
        .from('portal_company_properties')
        .select('*')
        .eq('client_id', clientId)
        .eq('company_id', companyId);
        
      if (error) {
        console.error('Supabase query error in fetchCompanyProperties:', error);
        throw error;
      }
      return data || [];
    } catch (error) {
      console.error('Error fetching company properties:', error);
      throw error;
    }
  }

  async fetchCompanySignals(clientId, companyId) {
    if (!clientId) return [];
    try {
      const { data, error } = await supabase
        .from('portal_company_signals')
        .select('*')
        .eq('client_id', clientId)
        .eq('company_id', companyId);
        
      if (error) {
        console.error('Supabase query error in fetchCompanySignals:', error);
        throw error;
      }
      return data || [];
    } catch (error) {
      console.error('Error fetching company signals:', error);
      throw error;
    }
  }

  async fetchActiveICPRules(clientId) {
    if (!clientId) return null;
    try {
      const { data: current, error: currentError } = await supabase
        .from('client_config_current')
        .select('document_id')
        .eq('client_id', clientId)
        .eq('document_type', 'icp_rules')
        .maybeSingle();
        
      if (currentError) throw currentError;
      if (!current?.document_id) return null;

      const { data: document, error: documentError } = await supabase
        .from('client_config_documents')
        .select('id, client_id, document_type, version_id, created_at, content')
        .eq('id', current.document_id)
        .single();

      if (documentError) throw documentError;
      return document;
    } catch (error) {
      console.error('Error fetching active ICP rules:', error);
      return null;
    }
  }

  async fetchActiveClientContext(clientId) {
    if (!clientId) return null;
    try {
      const { data: current, error: currentError } = await supabase
        .from('client_config_current')
        .select('document_id')
        .eq('client_id', clientId)
        .eq('document_type', 'client_context')
        .single();
        
      if (currentError) throw currentError;
      if (!current?.document_id) throw new Error('No active client context document found.');

      const { data: document, error: documentError } = await supabase
        .from('client_config_documents')
        .select('content, version_id, created_at')
        .eq('id', current.document_id)
        .single();

      if (documentError) throw documentError;
      return document;
    } catch (error) {
      console.error('Error fetching active client context:', error);
      throw error;
    }
  }

  async fetchPortalTargetAnalyticsSnapshot(clientId, campaign = null, signalType = null, verdict = null) {
    if (!clientId) return null;
    try {
      const { data, error } = await supabase.rpc('portal_target_analytics_snapshot', {
        p_client_id: clientId,
        p_campaign: campaign,
        p_signal_type: signalType,
        p_verdict: verdict
      });

      if (error) {
        console.error('Supabase query error in fetchPortalTargetAnalyticsSnapshot:', {
          message: error.message,
          params: { clientId, campaign, signalType, verdict }
        });
        return null;
      }

      return data && data.length > 0 ? data[0] : null;
    } catch (error) {
      console.error('Exception in fetchPortalTargetAnalyticsSnapshot:', {
        error: error.message,
        params: { clientId, campaign, signalType, verdict }
      });
      return null;
    }
  }
}

const supabaseDataService = new SupabaseDataService();
export default supabaseDataService;
