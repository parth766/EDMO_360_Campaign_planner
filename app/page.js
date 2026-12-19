'use client';

import { useCallback, useEffect, useState } from 'react';
import Navbar from '@/components/Navbar';
import StepRail from '@/components/StepRail';
import AccessDenied from '@/components/AccessDenied';
import BriefStep from '@/components/BriefStep';
import RecommendationsStep from '@/components/RecommendationsStep';
import DraftsStep from '@/components/DraftsStep';
import LaunchStep from '@/components/LaunchStep';
import AuditDrawer from '@/components/AuditDrawer';

async function apiRequest(url, options = {}) {
  const response = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const err = new Error(data.error || `Request failed (${response.status})`);
    err.status = response.status;
    err.issues = data.issues || [];
    err.blockers = data.blockers || [];
    throw err;
  }
  return data;
}

export default function HomePage() {
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState(null);
  const [users, setUsers] = useState([]);
  const [generatorProvider, setGeneratorProvider] = useState('template');
  const [campaigns, setCampaigns] = useState([]);
  const [activeCampaign, setActiveCampaign] = useState(null);
  const [activeStep, setActiveStep] = useState('brief');
  const [auditLogs, setAuditLogs] = useState([]);
  const [auditOpen, setAuditOpen] = useState(false);

  const [submittingBrief, setSubmittingBrief] = useState(false);
  const [savingPlan, setSavingPlan] = useState(false);
  const [approvingPlan, setApprovingPlan] = useState(false);
  const [launching, setLaunching] = useState(false);
  const [bannerError, setBannerError] = useState('');

  const loadWorkspaceData = useCallback(async (preferredCampaignId = null) => {
    setBannerError('');
    try {
      const [cmpRes, auditRes] = await Promise.all([
        apiRequest('/api/campaigns'),
        apiRequest('/api/audit'),
      ]);
      const list = cmpRes.campaigns || [];
      setCampaigns(list);
      setAuditLogs(auditRes.logs || []);

      const targetId = preferredCampaignId || list[0]?.id;
      if (targetId && preferredCampaignId !== '__new__') {
        const detail = await apiRequest(`/api/campaigns/${targetId}`);
        setActiveCampaign(detail.campaign);
        if (detail.campaign.status === 'launched') {
          setActiveStep('launch');
        } else if (detail.campaign.planApprovedAt) {
          setActiveStep('drafts');
        } else {
          setActiveStep('plan');
        }
      } else {
        setActiveCampaign(null);
        setActiveStep('brief');
      }
    } catch (err) {
      if (err.status === 403) {
        setCampaigns([]);
        setActiveCampaign(null);
        setAuditLogs([]);
      } else {
        setBannerError(err.message || 'Could not load campaigns.');
      }
    }
  }, []);

  const refreshAudit = useCallback(async () => {
    try {
      const auditRes = await apiRequest('/api/audit');
      setAuditLogs(auditRes.logs || []);
    } catch {
      // Ignore if current role lacks access.
    }
  }, []);

  useEffect(() => {
    async function init() {
      try {
        const authRes = await apiRequest('/api/auth');
        setUser(authRes.user);
        setUsers(authRes.users || []);
        setGeneratorProvider(authRes.generatorProvider || 'template');
        if (authRes.user?.role === 'marketing') {
          await loadWorkspaceData();
        }
      } catch (err) {
        setBannerError(err.message || 'Failed to initialize app.');
      } finally {
        setLoading(false);
      }
    }
    init();
  }, [loadWorkspaceData]);

  async function handleSwitchUser(userId) {
    setBannerError('');
    setAuditOpen(false);
    const res = await apiRequest('/api/auth', {
      method: 'POST',
      body: JSON.stringify({ userId }),
    });
    setUser(res.user);
    setGeneratorProvider(res.generatorProvider || 'template');
    if (res.user?.role === 'marketing') {
      await loadWorkspaceData(activeCampaign?.id || null);
    } else {
      setCampaigns([]);
      setActiveCampaign(null);
      setAuditLogs([]);
    }
  }

  async function handleSelectCampaign(campaignId) {
    setBannerError('');
    const detail = await apiRequest(`/api/campaigns/${campaignId}`);
    setActiveCampaign(detail.campaign);
    if (detail.campaign.status === 'launched') {
      setActiveStep('launch');
    } else if (detail.campaign.planApprovedAt) {
      setActiveStep('drafts');
    } else {
      setActiveStep('plan');
    }
  }

  function handleNewCampaign() {
    setActiveCampaign(null);
    setActiveStep('brief');
    setBannerError('');
  }

  function syncCampaignInList(updated) {
    setActiveCampaign(updated);
    setCampaigns((prev) => {
      const exists = prev.some((c) => c.id === updated.id);
      if (!exists) return [updated, ...prev];
      return prev.map((c) => (c.id === updated.id ? updated : c));
    });
  }

  async function handleCreateCampaign(brief) {
    setSubmittingBrief(true);
    try {
      const res = await apiRequest('/api/campaigns', {
        method: 'POST',
        body: JSON.stringify(brief),
      });
      syncCampaignInList(res.campaign);
      setActiveStep('plan');
      await refreshAudit();
    } finally {
      setSubmittingBrief(false);
    }
  }

  async function handleSavePlan(recommendations) {
    setSavingPlan(true);
    try {
      const res = await apiRequest(`/api/campaigns/${activeCampaign.id}/plan`, {
        method: 'PATCH',
        body: JSON.stringify({ recommendations }),
      });
      syncCampaignInList(res.campaign);
      await refreshAudit();
    } finally {
      setSavingPlan(false);
    }
  }

  async function handleApprovePlan(recommendations) {
    setApprovingPlan(true);
    try {
      const res = await apiRequest(`/api/campaigns/${activeCampaign.id}/plan`, {
        method: 'POST',
        body: JSON.stringify({ recommendations }),
      });
      syncCampaignInList(res.campaign);
      setActiveStep('drafts');
      await refreshAudit();
    } finally {
      setApprovingPlan(false);
    }
  }

  async function handleSaveAsset(assetId, content) {
    const res = await apiRequest(
      `/api/campaigns/${activeCampaign.id}/assets/${assetId}`,
      {
        method: 'PATCH',
        body: JSON.stringify({ content }),
      }
    );
    syncCampaignInList(res.campaign);
    await refreshAudit();
    return res;
  }

  async function handleApproveAsset(assetId, content) {
    try {
      const res = await apiRequest(
        `/api/campaigns/${activeCampaign.id}/assets/${assetId}`,
        {
          method: 'POST',
          body: JSON.stringify({ action: 'approve', content }),
        }
      );
      syncCampaignInList(res.campaign);
      await refreshAudit();
      return res;
    } catch (err) {
      await refreshAudit();
      throw err;
    }
  }

  async function handleRegenerateAsset(assetId) {
    const res = await apiRequest(
      `/api/campaigns/${activeCampaign.id}/assets/${assetId}`,
      {
        method: 'POST',
        body: JSON.stringify({ action: 'regenerate' }),
      }
    );
    syncCampaignInList(res.campaign);
    await refreshAudit();
    return res;
  }

  async function handleLaunch() {
    setLaunching(true);
    try {
      const res = await apiRequest(`/api/campaigns/${activeCampaign.id}/launch`, {
        method: 'POST',
      });
      syncCampaignInList(res.campaign);
      await refreshAudit();
    } finally {
      setLaunching(false);
    }
  }

  const marketingUser = users.find((u) => u.role === 'marketing');

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FAF9F6] text-sm text-[#646C7A]">
        Loading Connected University Campaign Planner...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAF9F6]">
      <Navbar
        user={user}
        users={users}
        onSwitchUser={handleSwitchUser}
        onOpenAudit={() => setAuditOpen(true)}
        auditCount={auditLogs.length}
        campaigns={campaigns}
        activeCampaignId={activeCampaign?.id || ''}
        onSelectCampaign={handleSelectCampaign}
        onNewCampaign={handleNewCampaign}
        generatorProvider={generatorProvider}
      />

      {user?.role !== 'marketing' ? (
        <AccessDenied
          user={user}
          marketingUser={marketingUser}
          onSwitchToMarketing={handleSwitchUser}
        />
      ) : (
        <main className="mx-auto max-w-6xl px-4 py-7 sm:px-6">
          {bannerError && (
            <div className="mb-5 rounded-xl border border-[#F3C8C2] bg-[#FEF3F2] px-4 py-3 text-sm text-[#B42318]">
              {bannerError}
            </div>
          )}

          <StepRail
            activeStep={activeStep}
            onStepChange={setActiveStep}
            campaign={activeCampaign}
          />

          {activeStep === 'brief' && (
            <BriefStep
              initialBrief={activeCampaign?.brief || null}
              onCreateCampaign={handleCreateCampaign}
              submitting={submittingBrief}
            />
          )}

          {activeStep === 'plan' && activeCampaign && (
            <RecommendationsStep
              campaign={activeCampaign}
              onSavePlan={handleSavePlan}
              onApprovePlan={handleApprovePlan}
              saving={savingPlan}
              approving={approvingPlan}
            />
          )}

          {activeStep === 'drafts' && activeCampaign && (
            <DraftsStep
              campaign={activeCampaign}
              onSaveAsset={handleSaveAsset}
              onApproveAsset={handleApproveAsset}
              onRegenerateAsset={handleRegenerateAsset}
              onGoToLaunch={() => setActiveStep('launch')}
            />
          )}

          {activeStep === 'launch' && activeCampaign && (
            <LaunchStep
              campaign={activeCampaign}
              onLaunch={handleLaunch}
              onBackToDrafts={() => setActiveStep('drafts')}
              launching={launching}
            />
          )}
        </main>
      )}

      <AuditDrawer
        open={auditOpen}
        onClose={() => setAuditOpen(false)}
        logs={auditLogs}
      />

      <footer className="mx-auto max-w-6xl px-4 py-8 text-center text-xs text-[#8A8F99] sm:px-6">
        EDMO 360 Campaign Planner Prototype · Fictional institution (Connected University,{' '}
        <code>@example.edu</code>) · All launches are simulated.
      </footer>
    </div>
  );
}
