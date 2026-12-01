"use client";
import RazorpaySubscriptionActions from './razorpay-subscription-actions';
import AdvancedTemplateComposer from './advanced-template-composer';
import TemplateParameterFields from './template-parameter-fields';
import CampaignControls, {CampaignPolicy} from './campaign-controls';
import CoexistenceProgress from './coexistence-progress';
import WhatsAppEntryPoints from './whatsapp-entry-points';
import SupportPolicy from './support-policy';
import WhatsAppFlowDesigner from './whatsapp-flow-designer';
import NativeFlowWorkspace from './native-flow-workspace';
import WorkspaceIntegrations from './workspace-integrations';
import TrackedLinks from './tracked-links';
import WhatsAppWebviews from './whatsapp-webviews';
import InboxSlaWidget from './inbox-sla-widget';
import WorkspaceResultsManagerShell from './workspace-results-manager-shell';
import { isWorkspaceManager } from '../lib/workspace-roles.ts';
import IntegrationMarketplace from './integration-marketplace';
import ConnectorMarketplacePanel from './connector-marketplace-panel';
import SmbBotsWorkspace from './smb-bots-workspace';
import AssistedOnboardingPanel from './assisted-onboarding-panel';
import MmLiteOptimizerPanel from './mm-lite-optimizer-panel';
import MetaBillingVisibility from './meta-billing-visibility';
import TemplateLibraryBrowser from './template-library-browser';
import AutomationAiGenerator from './automation-ai-generator';
import AutomationAdvancedNodeFields from './automation-advanced-node-fields';
import AutomationConnections from './automation-connections';
import AutomationFlowCanvas from './automation-flow-canvas';
import AutomationLiveOpsPanel from './automation-live-ops-panel';
import { AUTOMATION_NODE_PALETTE } from '../lib/automation-canvas-layout.js';
import AudienceSegmentComposer from './audience-segment-composer';
import AudienceBulkTagsPanel from './audience-bulk-tags-panel';
import CampaignDripManager from './campaign-drip-manager';
import InboxContact360 from './inbox-contact-360';
import { summarizeAnalyticsPayload } from '../lib/whatsapp-analytics-summary.js';
import { acceptEmbeddedSignupMessage, buildEmbeddedSignupLoginOptions, createSignupAttempt, describeEmbeddedSignupFailure, reduceSignupAttempt, SIGNUP_WAIT_MS, signupSubmitPayload } from '../lib/embedded-signup-attempt.js';
import { campaignSourceLabel } from '../lib/campaign-source-labels.js';
import WhatsAppRetargetingPanel from './whatsapp-retargeting-panel';
import ApprovedTemplatePicker from './approved-template-picker';
import SearchableOptionPicker from './searchable-option-picker';
import AiSupportSettings from './ai-support-settings';
import ThemeToggle from './theme-toggle';
import { isSessionFailure, createRequestGate, authFormPasswordError } from '../lib/auth-navigation';
import { isReleaseViewAllowed } from '../lib/release-feature-allowlist.js';
import { DEFAULT_POST_AUTH_PATH, DEFAULT_WORKSPACE_PATH, safeAuthReturnPath, withAuthReturn } from '../lib/auth-return.js';
import { PASSWORD_MIN_LENGTH, PASSWORD_POLICY_HINT } from '../lib/password-policy.js';
import { metaSdkCallback } from '../lib/meta-sdk-callback';
import { saveConversationDraft, clearSentConversationDraft, canApplySupportSuggestion } from '../lib/inbox-drafts';
import { planMarketingFeatures, WORKSPACE_FEATURES } from '../lib/plan-features.js';
import {
  canOpenWorkspaceView,
  featureForView,
  flatNavItems,
  navGroups,
  pageIntro as workspacePageIntro,
  pageTitle as workspacePageTitle,
  productSwitcherIdForView,
  setupSectionByView,
  SIMPLE_MODE_VIEWS,
  workspaceLocation,
  workspaceRoutes
} from './workspace/nav-config.js';
import ToastStack from './feedback/toast-stack';
import NavProgress from './feedback/nav-progress';
import { SkeletonBlock, SkeletonTable } from './feedback/skeleton';
import SectionError from './feedback/section-error';
import PageError from './feedback/page-error';
import { useFeedback } from '../hooks/use-feedback.js';
import { pendingLabelForMessage } from '../lib/feedback-messages.js';

import { Children, cloneElement, isValidElement, Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  BadgeCheck, Ban, BarChart3, Bot, ChevronRight, CircleAlert, Download, FileText, Image, Inbox, LayoutDashboard,
  Eye, EyeOff, LineChart, Loader2, LogOut, MessageSquare, MessageSquareText, PhoneCall, Plus, RefreshCcw, Route, Send, Settings2,
  ShieldCheck, Sparkles, Trash2, Upload, UsersRound, X, Search, Clock3, Activity, CheckCheck, Copy, Link2, Pause, Play, Pencil, Save, StickyNote, Unplug, UserPlus, WalletCards,
  Smartphone, Workflow, RadioTower, Building2, KeyRound, ShoppingBag, Paperclip, Filter
} from "lucide-react";
const NAV_ICONS = {
  LayoutDashboard, Settings2, UsersRound, UserPlus, WalletCards, ShieldCheck, MessageSquareText, Bot, Send,
  ShoppingBag, Activity, PhoneCall, RadioTower, BarChart3, LineChart, Route, Inbox, Ban, Workflow, Paperclip, Link2, Smartphone,
  Building2, KeyRound, MessageSquare, Sparkles, Filter
};

const navItems = flatNavItems.map((item) => ({ ...item, icon: NAV_ICONS[item.icon] || LayoutDashboard }));

/** Primary products shown in the compact switcher (WhatsApp Automation journey). */
const PRODUCT_SWITCHER_IDS = [
  'onboarding',
  'setup',
  'contacts',
  'segments',
  'templates',
  'bots',
  'automation',
  'ai_agents',
  'campaigns',
  'inbox',
  'results',
  'integrations',
  'team',
  'billing',
  'security',
  'unsubscribes'
];


let csrfToken = '';
const getCsrfToken = async () => {
  if (csrfToken) return csrfToken;
  const response = await fetch('/api/security/csrf', { cache: 'no-store' });
  const payload = await response.json();
  if (!response.ok || !payload.csrfToken) throw new Error(payload.error || 'Security initialization failed');
  csrfToken = payload.csrfToken;
  return csrfToken;
};

const api = async (path, options = {}) => {
  const { csrfRetry = false, ...requestOptions } = options;
  const method = String(requestOptions.method || 'GET').toUpperCase();
  const securedOptions = !['GET', 'HEAD', 'OPTIONS'].includes(method) ? { ...requestOptions, headers: { 'Content-Type': 'application/json', ...(requestOptions.headers || {}), 'x-csrf-token': await getCsrfToken() } } : requestOptions;
  const response = await fetch(path, { cache: 'no-store', credentials: 'same-origin', headers: { "Content-Type": "application/json" }, ...securedOptions });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    if (payload.code === 'CSRF_INVALID' && !csrfRetry) { csrfToken = ''; return api(path, { ...requestOptions, csrfRetry: true }); }
    const error = new Error(payload.error || "Action failed");
    error.code = payload.code;
    error.status = response.status;
    throw error;
  }
  return payload;
};

const postJson = (path, body, method = "POST") => api(path, { method, body: JSON.stringify(body) });
const uploadForm = async (path, form, csrfRetry = false) => {
  const response = await fetch(path, { method: 'POST', headers: { 'x-csrf-token': await getCsrfToken() }, body: form });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    if (payload.code === 'CSRF_INVALID' && !csrfRetry) { csrfToken = ''; return uploadForm(path, form, true); }
    const error = new Error(payload.error || "Upload failed");
    error.code = payload.code;
    error.status = response.status;
    throw error;
  }
  return payload;
};
const formatTime = (iso) => iso ? new Date(iso).toLocaleString([], { dateStyle: "medium", timeStyle: "short" }) : "Never";
function connectionHealthMessage(health) {
  if (health?.reason === "authorization_invalid" || health?.reason === "scope_missing") return "WhatsApp access expired. Reconnect to keep messaging.";
  if (health?.reason === "authorization_expiring") return "WhatsApp access expires soon. Reconnect when convenient.";
  if (health?.reason === "webhook_unsubscribed") return "Message delivery checks need attention. Verify the connection.";
  if (health?.reason === "monitor_stale") return "Connection checks are delayed. Try Verify, or contact support.";
  if (health?.reason === "platform_configuration") return "WhatsApp connection needs attention. Contact support.";
  return "Connection check failed. Verify WhatsApp before sending campaigns.";
}
const emptyWorkspaceState = {
  contacts: [], audienceSegments: [], templates: [], campaigns: [], conversations: [],
  events: [], automationFlows: [], teamMembers: [], pagination: {},
  setup: { status: 'Needs setup', health: null },
  featureFlags: {},
  experienceMode: 'advanced',
  onboardingState: {},
  simpleNav: null,
  meta: {}
};

function asArray(value) {
  return Array.isArray(value) ? value : [];
}

function mergeWorkspaceState(current, incoming) {
  const merged = {
    ...emptyWorkspaceState,
    ...(current || {}),
    ...incoming,
    setup: { ...emptyWorkspaceState.setup, ...(current?.setup || {}), ...(incoming?.setup || {}) },
    featureFlags: { ...(current?.featureFlags || {}), ...(incoming?.featureFlags || {}) },
    experienceMode: incoming?.experienceMode || current?.experienceMode || 'advanced',
    onboardingState: { ...(current?.onboardingState || {}), ...(incoming?.onboardingState || {}) },
    simpleNav: incoming?.simpleNav ?? current?.simpleNav ?? null,
    meta: { ...(current?.meta || {}), ...(incoming?.meta || {}) },
    pagination: { ...(current?.pagination || {}), ...(incoming?.pagination || {}) }
  };
  // Hardening: APIs must never leave list fields as null/non-arrays (Inbox shell crash).
  merged.conversations = asArray(merged.conversations);
  merged.contacts = asArray(merged.contacts);
  merged.campaigns = asArray(merged.campaigns);
  merged.templates = asArray(merged.templates);
  merged.teamMembers = asArray(merged.teamMembers);
  merged.automationFlows = asArray(merged.automationFlows);
  merged.audienceSegments = asArray(merged.audienceSegments);
  merged.events = asArray(merged.events);
  merged.campaigns = asArray(merged.campaigns).map((campaign) => ({
    ...campaign,
    recipients: asArray(campaign?.recipients)
  }));
  if (merged.whatsappOperations) {
    const ops = merged.whatsappOperations;
    merged.whatsappOperations = {
      ...ops,
      accounts: asArray(ops.accounts),
      phoneNumbers: asArray(ops.phoneNumbers),
      nativeFlows: asArray(ops.nativeFlows),
      mediaAssets: asArray(ops.mediaAssets),
      capabilities: asArray(ops.capabilities),
      analytics: asArray(ops.analytics)
    };
  }
  return merged;
}

function stateUrl(view, { page = 1, messagePage = 1, notePage = 1, conversationId = "", inboxFilter = "", q = "" } = {}) {
  // Setup sub-routes (flows, media, numbers, …) share the Setup workspace panels;
  // load the existing setup section API instead of inventing missing section routes.
  const apiView = setupSectionByView[view] ? 'setup' : view;
  const params = new URLSearchParams({ page: String(page), messagePage: String(messagePage), notePage: String(notePage) });
  if (conversationId) params.set("conversationId", conversationId);
  if (inboxFilter) params.set("inboxFilter", inboxFilter);
  if (q) params.set("q", q);
  return `/api/workspace/${encodeURIComponent(apiView)}?${params}`;
}

function loadFacebookSdk(appId, version) {
  return new Promise((resolve, reject) => {
    const initialize = () => { window.FB.init({ appId, cookie: true, xfbml: false, version }); resolve(window.FB); };
    if (window.FB) { initialize(); return; }
    const existing = document.getElementById("facebook-jssdk");
    window.fbAsyncInit = initialize;
    if (!existing) {
      const script = document.createElement("script");
      script.id = "facebook-jssdk";
      script.async = true;
      script.defer = true;
      script.crossOrigin = "anonymous";
      script.src = "https://connect.facebook.net/en_US/sdk.js";
      script.onerror = () => reject(new Error("Meta sign-up could not be loaded."));
      document.body.appendChild(script);
    }
    window.setTimeout(() => { if (!window.FB) reject(new Error("Meta sign-up timed out. Check browser tracking protection and try again.")); }, 20000);
  });
}

const fallbackPlatform = {
  brand_name: "",
  product_tagline: "",
  company_name: "",
  workspace_intro: "",
  signin_heading: "",
  signin_copy: "",
  signup_heading: "",
  signup_copy: "",
  primary_cta_label: ""
};
function attributesFromText(value) {
  return String(value || "").split(/\r?\n/).reduce((result, row) => {
    const separator = row.indexOf("=");
    if (separator > 0) result[row.slice(0, separator).trim()] = row.slice(separator + 1).trim();
    return result;
  }, {});
}
const attributesToText = (value = {}) => Object.entries(value || {}).map(([key, item]) => `${key}=${item}`).join("\n");

function renderPreview(body, contact, values = {}) {
  return String(body || "").replace(/{{\s*([\w.-]+)\s*}}/g, (_, key) => {
    if (key === "name") return contact?.name || values.name || "{{name}}";
    if (values[key] != null && values[key] !== "") return String(values[key]);
    const numbered = values[key] ?? values[`body_${key}`] ?? values[`header_${key}`];
    if (numbered != null && numbered !== "") return String(numbered);
    return `{{${key}}}`;
  });
}

export default function WorkspaceApp({ initialView = "setup", initialConversationId = null, authMode = "", initialPlatform = null, children = null }) {
  const router = useRouter();
  const pathname = usePathname();
  const initialLocation = authMode ? { view: initialView, conversationId: initialConversationId } : workspaceLocation(pathname);
  const [state, setState] = useState(null);
  const [account, setAccount] = useState(null);
  const [loading, setLoading] = useState(!authMode);
  const [configError, setConfigError] = useState("");
  const [bootstrapError, setBootstrapError] = useState(null);
  const [recoveryError, setRecoveryError] = useState("");
  const [activeView, setActiveView] = useState(initialLocation.view);
  const [activeConversationId, setActiveConversationId] = useState(initialLocation.conversationId);
  const [navPending, setNavPending] = useState(false);
  const [platform, setPlatform] = useState({ ...fallbackPlatform, ...(initialPlatform || {}) });
  const [campaignRetarget, setCampaignRetarget] = useState(null);
  const [pages, setPages] = useState({});
  const [inboxSyncError, setInboxSyncError] = useState(null);
  const [inboxSyncing, setInboxSyncing] = useState(false);
  const [workspaces, setWorkspaces] = useState([]);
  const scopeGate = useRef(null);
  const inboxRevisionRef = useRef(0);
  const bootstrappedPathRef = useRef('');
  const pagesRef = useRef(pages);
  pagesRef.current = pages;
  if (!scopeGate.current) scopeGate.current = createRequestGate();
  const {
    toasts,
    pendingHint,
    isPending: actionPending,
    notify,
    dismissToast,
    beginPending,
    endPending
  } = useFeedback();

  const approvedTemplates = useMemo(() => (state?.templates || []).filter((template) => template.status === "Approved"), [state]);
  const marketableContacts = useMemo(() => (state?.contacts || []).filter((contact) => contact.marketingPermission && !contact.unsubscribed), [state]);
  const suppressedContacts = useMemo(() => (state?.contacts || []).filter((contact) => contact.unsubscribed || !contact.marketingPermission), [state]);

  useEffect(() => { if (!authMode) bootstrap(); return () => scopeGate.current.invalidate(); }, []);
  useEffect(() => {
    if (authMode || !isSessionFailure(bootstrapError)) return;
    let active = true;
    const goToSignIn = () => { if (active) window.location.replace('/login?reauth=1'); };
    const fallback = window.setTimeout(goToSignIn, 3000);
    postJson('/api/auth/logout', {}).catch(() => {}).finally(() => {
      window.clearTimeout(fallback);
      goToSignIn();
    });
    return () => { active = false; window.clearTimeout(fallback); };
  }, [authMode, bootstrapError]);
  useEffect(() => {
    if (!account || authMode) return;
    api("/api/workspaces").then((result) => setWorkspaces(result.workspaces || [])).catch(() => setWorkspaces([]));
  }, [account?.user?.id, account?.business?.id, authMode]);
  useEffect(() => {
    if (authMode) return;
    const location = workspaceLocation(pathname);
    setActiveView(location.view);
    setActiveConversationId(location.conversationId);
    setNavPending(false);
  }, [authMode, pathname]);

  const loadScope = useCallback(async (location = workspaceLocation(pathname), updatePlatform = true, overrides = {}) => {
    const forceApply = overrides.forceApply === true;
    const request = scopeGate.current.begin();
    const currentPages = pagesRef.current;
    const page = overrides.page || currentPages[location.view] || 1;
    const messagePage = overrides.messagePage || currentPages.messages || 1;
    const notePage = overrides.notePage || currentPages.notes || 1;
    const inboxFilter = overrides.inboxFilter ?? currentPages.inboxFilter ?? "";
    const inboxQ = overrides.inboxQ ?? currentPages.inboxQ ?? "";
    let nextState;
    try {
      nextState = await api(stateUrl(location.view, {
        page, messagePage, notePage, conversationId: location.conversationId || "", inboxFilter, q: inboxQ
      }));
    } catch (error) {
      if (forceApply || scopeGate.current.current(request)) throw error;
      return null;
    }
    // forceApply keeps post-connect refresh from being discarded by the 15s poll gate.
    if (!forceApply && !scopeGate.current.current(request)) return null;
    setState((current) => mergeWorkspaceState(current, nextState));
    if (location.view === 'inbox') {
      const appliedFilter = nextState.pagination?.inbox?.appliedFilter;
      if (appliedFilter) {
        setPages((current) => ({
          ...current,
          inboxFilter: appliedFilter,
          inboxQ: overrides.inboxQ ?? current.inboxQ ?? ''
        }));
      }
    }
    if (updatePlatform && nextState.platform) setPlatform((current) => ({ ...current, ...nextState.platform }));
    return nextState;
  }, [pathname]);

  const reloadInbox = useCallback(async ({ inboxFilter, inboxQ, page = 1 } = {}) => {
    const location = workspaceLocation(pathname);
    const nextFilter = inboxFilter ?? pagesRef.current.inboxFilter ?? "";
    const nextQ = inboxQ ?? pagesRef.current.inboxQ ?? "";
    setPages((current) => ({ ...current, inbox: page, inboxFilter: nextFilter, inboxQ: nextQ }));
    setInboxSyncing(true);
    try {
      await loadScope(location, false, { page, inboxFilter: nextFilter, inboxQ: nextQ });
      setInboxSyncError(null);
    } catch (error) {
      // Section banner owns this failure — avoid a duplicate toast.
      setInboxSyncError(error);
    } finally {
      setInboxSyncing(false);
    }
  }, [pathname, loadScope]);

  useEffect(() => {
    if (!account || authMode) return;
    const location = workspaceLocation(pathname);
    // Bootstrap already loaded this path — avoid a competing scopeGate begin() that
    // can discard the first paint's state and leave Overview mid-render incomplete.
    if (bootstrappedPathRef.current === pathname) {
      bootstrappedPathRef.current = '';
      return;
    }
    if (location.view === "inbox") setPages((current) => ({ ...current, messages: 1, notes: 1 }));
    loadScope(location, true, location.view === "inbox" ? { messagePage: 1, notePage: 1 } : {})
      .then(result => { if (result) setBootstrapError(null); })
      .catch((error) => {
        if (isSessionFailure(error)) setAccount(null);
        setBootstrapError(error);
      });
  }, [account, authMode, pathname, loadScope]);

  useEffect(() => {
    if (!account) return undefined;
    let cancelled = false;
    let timer = 0;
    const controller = new AbortController();
    const poll = async () => {
      if (cancelled || document.visibilityState !== "visible") {
        timer = window.setTimeout(poll, 5000);
        return;
      }
      const location = workspaceLocation(window.location.pathname);
      try {
        if (location.view === "inbox") {
          const conversationId = location.conversationId || "";
          const query = new URLSearchParams({ since: String(inboxRevisionRef.current || 0) });
          if (conversationId) query.set("conversationId", conversationId);
          const response = await fetch(`/api/workspace/inbox/stream?${query}`, {
            cache: "no-store",
            credentials: "same-origin",
            signal: controller.signal,
            headers: { "Content-Type": "application/json" }
          });
          const revision = await response.json().catch(() => ({}));
          if (!response.ok) throw Object.assign(new Error(revision.error || "Inbox sync failed"), { code: revision.code });
          if (revision?.revision != null) inboxRevisionRef.current = Number(revision.revision) || 0;
          if (!cancelled && revision?.changed) await loadScope(location, false);
        } else {
          await loadScope(location, false);
        }
      } catch (error) {
        if (error?.name === "AbortError") return;
        if (isSessionFailure(error)) { setBootstrapError(error); setAccount(null); return; }
      }
      if (!cancelled) timer = window.setTimeout(poll, location.view === "inbox" ? 2500 : 15000);
    };
    timer = window.setTimeout(poll, 1000);
    return () => { cancelled = true; controller.abort(); window.clearTimeout(timer); };
  }, [account, pathname, loadScope]);

  const bootstrap = async () => {
    const request = scopeGate.current.begin();
    let verifiedAccount = null;
    try {
      setLoading(true);
      setBootstrapError(null);
      setRecoveryError("");
      const publicConfig = await api("/api/platform").catch(() => ({ platform: fallbackPlatform }));
      setPlatform({ ...fallbackPlatform, ...(publicConfig.platform || {}) });
      const me = await api("/api/me");
      verifiedAccount = me;
      const location = authMode ? { view: "setup", conversationId: "" } : workspaceLocation(pathname);
      const nextState = await api(stateUrl(location.view, { conversationId: location.conversationId || "" }));
      if (!scopeGate.current.current(request)) return;
      bootstrappedPathRef.current = pathname;
      setState(mergeWorkspaceState(null, nextState));
      setAccount(me);
      setPlatform({ ...fallbackPlatform, ...(nextState.platform || publicConfig.platform || {}) });
      setConfigError("");
    } catch (error) {
      if (!scopeGate.current.current(request)) return;
      bootstrappedPathRef.current = '';
      setState(null);
      if (isSessionFailure(error)) setAccount(null);
      else if (verifiedAccount) setAccount(verifiedAccount);
      setBootstrapError(error);
      if (["DB_NOT_CONFIGURED", "AUTH_NOT_CONFIGURED"].includes(error.code)) setConfigError(error.message);
    } finally {
      if (scopeGate.current.current(request)) setLoading(false);
    }
  };

  const refresh = async () => {
    try { await loadScope(); }
    catch (error) { notify(error.message); if (isSessionFailure(error)) { setBootstrapError(error); setAccount(null); } }
  };

  const mutate = async (promise, message) => {
    beginPending(pendingLabelForMessage(message));
    try {
      const result = await promise;
      await loadScope(workspaceLocation(pathname), true, { forceApply: true });
      const toast = (result && typeof result === 'object' && result._toast) || message;
      if (toast) notify(toast);
      return true;
    } catch (error) {
      notify(error, { context: { operation: 'action' } });
      return false;
    } finally {
      endPending();
    }
  };

  const changePage = async (key, page) => {
    const nextPage = Math.max(1, page);
    const location = workspaceLocation(pathname);
    const overrides = key === "messages" ? { messagePage: nextPage } : key === "notes" ? { notePage: nextPage } : { page: nextPage };
    setPages((current) => ({ ...current, [key]: nextPage, ...(["messages", "notes"].includes(key) ? {} : { [location.view]: nextPage }) }));
    try { await loadScope(location, false, overrides); }
    catch (error) { notify(error.message); }
  };

  const logout = async () => {
    try {
      await postJson("/api/auth/logout", {});
      scopeGate.current.invalidate();
      setAccount(null);
      setState(null);
      window.location.replace('/login');
    } catch (error) {
      setRecoveryError(error.message || 'Sign out failed. Try again.');
      notify(error.message);
    }
  };

  const selectWorkspace = async (event) => {
    const businessId = event.target.value;
    if (businessId === account.business.id) return;
    try {
      await postJson("/api/workspaces", { businessId });
      const current = typeof window !== 'undefined' ? window.location.pathname : '';
      const stay = current.startsWith('/app/') ? current : DEFAULT_WORKSPACE_PATH;
      window.location.assign(stay);
    } catch (error) {
      event.target.value = account.business.id;
      notify(error.message);
    }
  };

  const navigate = (view) => {
    const route = workspaceRoutes[view];
    if (!route) return;
    if (route !== pathname) setNavPending(true);
    if (featureForView[view] && state?.featureFlags?.[featureForView[view]] === false) {
      // Stay on an upgrade explanation for the locked view — do not silently bounce to Billing.
      setActiveView(view);
      router.push(route);
      return;
    }
    setActiveView(view);
    router.push(route);
  };

  const openConversation = (conversationId) => {
    setActiveConversationId(conversationId);
    setPages((current) => ({ ...current, messages: 1, notes: 1 }));
    setNavPending(true);
    router.push(`/app/inbox/${encodeURIComponent(conversationId)}`);
  };

  if (loading) {
    return (
      <main className="loading workspaceBoot" aria-busy="true" aria-label="Loading workspace">
        <NavProgress active label="Loading workspace" />
        <div className="workspaceBootSkeleton">
          <SkeletonBlock rows={3} />
          <SkeletonTable rows={4} />
        </div>
        <p>Loading workspace</p>
      </main>
    );
  }
  if (configError) return <SystemSetup message={configError} platform={platform} />;
  if (!authMode && isSessionFailure(bootstrapError)) return <main className='loading'><Loader2 className='spin' size={30} /><p>Opening sign in</p></main>;
  if (account && !state && bootstrapError) {
    return <PageError error={bootstrapError} title="Workspace unavailable" onRetry={bootstrap} />;
  }
  if (!account && !authMode && bootstrapError && !isSessionFailure(bootstrapError)) {
    return <PageError error={bootstrapError} title="Workspace unavailable" onRetry={bootstrap} />;
  }
  if (!account && authMode) {
    return (
      <Suspense fallback={<main className="loading"><Loader2 className="spin" size={30} /><p>Opening sign in</p></main>}>
        <AuthScreen
          onDone={(nextPath) => window.location.replace(safeAuthReturnPath(nextPath, DEFAULT_POST_AUTH_PATH))}
          platform={platform}
          initialMode={authMode}
          onModeChange={(mode, nextPath) => {
            const base = mode === "signup" ? "/signup" : "/login";
            router.push(withAuthReturn(base, nextPath));
          }}
        />
      </Suspense>
    );
  }
  if (!account) return <main className="loading"><Loader2 className="spin" size={30} /><p>Opening sign in</p></main>;
  if (authMode) return <main className="loading"><Loader2 className="spin" size={30} /><p>Opening workspace</p></main>;
  if (!state) return <main className="loading"><Sparkles size={32} /><p>Preparing workspace</p></main>;

  const conversations = asArray(state.conversations);
  const contacts = asArray(state.contacts);
  const campaigns = asArray(state.campaigns);
  const activeConversation = activeConversationId
    ? conversations.find((conversation) => conversation.id === activeConversationId) || null
    : conversations[0] || null;
  const activeContact = activeConversation ? contacts.find((contact) => contact.id === activeConversation.contactId) || null : null;
  const latestCampaign = campaigns[0];
  const platformConfig = { ...platform, ...(state.platform || {}) };
  // Always hit the setup API section so heal + whatsappOperations run after connect.
  const reloadSetup = () => loadScope({ view: 'setup', conversationId: '' }, true, { forceApply: true });
  const applyWhatsAppConnection = (connection) => {
    // Pending only — never forge Connected / saved-token-hidden before the setup GET confirms credentials.
    if (!connection?.wabaId || !connection?.phoneNumberId) return;
    setState((current) => mergeWorkspaceState(current, {
      setup: {
        ...(current?.setup || {}),
        wabaId: connection.wabaId,
        phoneNumberId: connection.phoneNumberId,
        whatsappNumber: connection.whatsappNumber || current?.setup?.whatsappNumber || '',
        onboardingMethod: connection.onboardingMode === 'coexistence' ? 'coexistence' : 'embedded_signup',
        webhookSubscribed: connection.webhookSubscribed === true,
        tokenExpiresAt: connection.tokenExpiresAt || current?.setup?.tokenExpiresAt || null
      }
    }));
  };
  const clearWhatsAppConnection = () => {
    setState((current) => mergeWorkspaceState(current, {
      setup: {
        ...(current?.setup || {}),
        status: 'Needs setup',
        wabaId: '',
        phoneNumberId: '',
        whatsappNumber: '',
        accessToken: '',
        webhookSubscribed: false,
        tokenExpiresAt: null
      },
      meta: { ...(current?.meta || {}), liveMetaReady: false },
      whatsappOperations: {
        ...(current?.whatsappOperations || {}),
        accounts: [],
        phoneNumbers: []
      }
    }));
  };
  const screenProps = { state, mutate, notify, changePage, reloadInbox, reloadSetup, applyWhatsAppConnection, clearWhatsAppConnection, setActiveView: navigate, approvedTemplates, marketableContacts, suppressedContacts, latestCampaign, activeConversation, activeContact, openConversation, platform: platformConfig, role: account.role, campaignRetarget, setCampaignRetarget, inboxFilter: pages.inboxFilter || state?.pagination?.inbox?.appliedFilter || "", inboxQ: pages.inboxQ || "", inboxSyncError: inboxSyncError || null, inboxSyncing, actionPending };

  const simpleMode = state.experienceMode === 'simple' && state.featureFlags?.simple_mode !== false;
  const allowedSimple = new Set(
    Array.isArray(state.simpleNav) && state.simpleNav.length
      ? state.simpleNav.map(String)
      : SIMPLE_MODE_VIEWS
  );
  // Keep plan-gated destinations visible so UpgradeRequiredPanel can explain Free/Pro limits
  // instead of silently removing Audience/Broadcast modules from the UI.
  const productOptions = PRODUCT_SWITCHER_IDS
    .map((id) => navItems.find((item) => item.id === id))
    .filter(Boolean)
    .filter((item) => isReleaseViewAllowed(item.id))
    .filter((item) => canOpenWorkspaceView(account.role, item.id))
    .filter((item) => item.id !== 'bots' || state.featureFlags?.reply_bots || state.featureFlags?.sheets_bot)
    .filter((item) => !simpleMode || allowedSimple.has(item.id) || item.id === activeView);
  const activeGroup = navGroups.find((group) => group.items.some((item) => item.id === activeView));
  const secondaryItems = (activeGroup?.items || [])
    .map((item) => navItems.find((entry) => entry.id === item.id))
    .filter(Boolean)
    .filter((item) => isReleaseViewAllowed(item.id))
    .filter((item) => canOpenWorkspaceView(account.role, item.id))
    .filter((item) => item.id !== 'bots' || state.featureFlags?.reply_bots || state.featureFlags?.sheets_bot)
    .filter((item) => !simpleMode || allowedSimple.has(item.id) || item.id === activeView);
  const isMetaSetup = activeView === 'setup' || Boolean(setupSectionByView[activeView]);
  const pageHeading = activeView === 'setup' ? 'WhatsApp connection' : workspacePageTitle(activeView);

  return (
    <main className={`productShell${isMetaSetup ? ' metaFocusShell' : ''}`}>
      <header className="productTopBar">
        <div className="productBrand">
          <div className="brandIcon">{platformConfig.logo_url ? <img src={platformConfig.logo_url} alt="" className="platformLogo" /> : <PhoneCall size={18} />}</div>
          <div>
            <strong>{platformConfig.brand_name}</strong>
            <span>{account.business.name}</span>
          </div>
        </div>
        <label className="productSwitcher">
          <span className="srOnly">Product</span>
          <select
            value={productSwitcherIdForView(activeView, productOptions.map((item) => item.id))}
            onChange={(event) => navigate(event.target.value)}
            aria-label="Switch product"
          >
            {productOptions.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
          </select>
        </label>
        {workspaces.length > 1 ? (
          <label className="productWorkspaceSelect">
            <span className="srOnly">Workspace</span>
            <select value={account.business.id} onChange={selectWorkspace} aria-label="Switch workspace">
              {workspaces.map((item) => (
                <option key={item.id} value={item.id} disabled={item.status === 'suspended'}>
                  {item.name}{item.status === 'suspended' ? ' (suspended)' : ''}
                </option>
              ))}
            </select>
          </label>
        ) : null}
        <div className="productTopActions">
          <span className={`statusPill ${(() => {
            const setupConnected = (state.setup?.status || 'Needs setup') === 'Connected' && Boolean(state.meta?.liveMetaReady);
            const accounts = state?.whatsappOperations?.accounts || [];
            const liveToken = accounts.some((account) => String(account?.status || '').toLowerCase() === 'connected' && account?.token?.status && account.token.status !== 'unknown' && account.token.status !== 'expired');
            if (setupConnected && (liveToken || !accounts.length)) return 'good';
            if (setupConnected && accounts.length && !liveToken) return 'warn';
            if (state.meta?.platformIntegration?.status === 'staging_not_configured') return 'warn';
            return 'warn';
          })()}`}>{(() => {
            const setupConnected = (state.setup?.status || 'Needs setup') === 'Connected' && Boolean(state.meta?.liveMetaReady);
            const accounts = state?.whatsappOperations?.accounts || [];
            const liveToken = accounts.some((account) => String(account?.status || '').toLowerCase() === 'connected' && account?.token?.status && account.token.status !== 'unknown' && account.token.status !== 'expired');
            if (setupConnected && (liveToken || !accounts.length)) return 'Connected';
            if (setupConnected && accounts.length && !liveToken) return 'Action required';
            if (state.meta?.platformIntegration?.status === 'staging_not_configured') return 'Staging integration not configured';
            if (state.meta?.platformIntegration?.status === 'platform_not_configured') return 'Platform Meta not configured';
            return 'Needs setup';
          })()}</span>
          <button className="iconButton" type="button" title="Refresh" onClick={refresh}><RefreshCcw size={18} /></button>
          <details className="productProfileMenu">
            <summary aria-label="Account menu">{account.user.email?.split('@')[0] || 'Profile'}</summary>
            <div className="productProfilePanel" role="menu">
              <button type="button" role="menuitem" onClick={() => navigate('setup')}>WhatsApp setup</button>
              <button type="button" role="menuitem" onClick={() => navigate('security')}>Security</button>
              {canOpenWorkspaceView(account.role, 'billing') ? <button type="button" role="menuitem" onClick={() => navigate('billing')}>Billing</button> : null}
              <button type="button" role="menuitem" onClick={logout}><LogOut size={15} /> Sign out</button>
            </div>
          </details>
        </div>
      </header>
      {secondaryItems.length > 1 ? (
        <nav className="productSecondaryNav" aria-label={`${activeGroup?.label || 'Feature'} sections`}>
          {secondaryItems.map((item) => {
            const Icon = item.icon;
            const locked = Boolean(featureForView[item.id] && state.featureFlags?.[featureForView[item.id]] === false);
            return (
              <button key={item.id} type="button" className={`${activeView === item.id ? 'active' : ''}${locked ? ' isLocked' : ''}`} onClick={() => navigate(item.id)} title={locked ? `${item.label} requires a plan upgrade` : item.label} aria-label={locked ? `${item.label} (upgrade required)` : item.label}>
                <Icon size={16} /><span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      ) : null}
      <section className="workspace productWorkspace">
        <header className="productPageHead">
          <div>
            <p className="kicker">{isMetaSetup ? 'WhatsApp' : (activeGroup?.label || 'Product')}</p>
            <h1>{pageHeading}</h1>
            {workspacePageIntro(activeView) ? <p className="pageIntro">{workspacePageIntro(activeView)}</p> : null}
          </div>
        </header>
        <NavProgress active={navPending || actionPending} label={pendingHint || (navPending ? 'Navigating' : 'Working')} />
        <ToastStack items={toasts} onDismiss={dismissToast} />
        {actionPending && pendingHint ? (
          <div className="msGlobalBusyHint" role="status" aria-live="polite">
            <Loader2 className="spin" size={14} aria-hidden="true" />
            <span>{pendingHint}</span>
          </div>
        ) : null}
        {['degraded', 'reconnect_required'].includes(state.setup?.health?.status) && (
          <div className="connectionAlert" role="alert">
            <CircleAlert size={19} />
            <span>{connectionHealthMessage(state.setup?.health)}</span>
            {canOpenWorkspaceView(account.role, 'setup') && (
              <button className="secondaryAction" type="button" onClick={() => navigate('setup')}>Reconnect WhatsApp</button>
            )}
          </div>
        )}
        {featureForView[activeView] && state.featureFlags?.[featureForView[activeView]] === false ? (
          <UpgradeRequiredPanel
            planName={state.subscription?.plan?.name || state.plan?.name || 'your current plan'}
            featureKey={featureForView[activeView]}
            role={account.role}
            onBilling={() => navigate('billing')}
            onSetup={() => navigate('setup')}
          />
        ) : (
          <Screens activeView={activeView} setupSection={setupSectionByView[activeView] || null} {...screenProps} />
        )}
        {children}
      </section>
    </main>
  );
}

function AuthScreen({ onDone, platform, initialMode = "signin", onModeChange }) {
  const searchParams = useSearchParams();
  const [mode, setMode] = useState(initialMode);
  const [error, setError] = useState("");
  const [verificationDeliveryFailed, setVerificationDeliveryFailed] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const [pending, setPending] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [mfaRequired, setMfaRequired] = useState(false);
  const [googleMfaPending, setGoogleMfaPending] = useState(false);
  const [prefillEmail, setPrefillEmail] = useState("");
  const isSignup = mode === "signup";
  const googleLoginEnabled = Boolean(platform?.google_login_enabled);
  // Sign-in without a feature destination returns to the public site.
  // Sign-up (Create workspace) continues into Meta / workspace connection.
  const returnPath = safeAuthReturnPath(
    searchParams.get("next"),
    isSignup ? DEFAULT_WORKSPACE_PATH : DEFAULT_POST_AUTH_PATH
  );
  useEffect(() => { setHydrated(true); }, []);
  useEffect(() => { setMode(initialMode); }, [initialMode]);
  useEffect(() => {
    const authError = searchParams.get("auth_error") || searchParams.get("error");
    if (authError) setError(authError);
    if (searchParams.get("mfa_required") === "1") {
      setGoogleMfaPending(true);
      setMfaRequired(true);
      const email = searchParams.get("email");
      if (email) setPrefillEmail(email);
    }
  }, [searchParams]);

  const switchMode = () => {
    if (pending) return;
    setError("");
    setVerificationDeliveryFailed(false);
    setShowPassword(false);
    setShowConfirm(false);
    setGoogleMfaPending(false);
    setMfaRequired(false);
    const nextMode = isSignup ? "signin" : "signup";
    setMode(nextMode);
    onModeChange?.(nextMode, returnPath);
  };

  const finishAuth = async () => {
    await onDone(returnPath);
  };

  const submit = async (event) => {
    event.preventDefault();
    setError("");
    setVerificationDeliveryFailed(false);
    const rawForm = Object.fromEntries(new FormData(event.currentTarget));
    if (googleMfaPending) {
      const mfaCode = rawForm.mfaCode;
      setPending(true);
      try {
        await postJson("/api/auth/google/mfa", { mfaCode });
        await finishAuth();
      } catch (err) {
        setError(err.message);
      } finally {
        setPending(false);
      }
      return;
    }
    const form = { ...rawForm, email: rawForm.workspaceEmail, password: rawForm.workspacePassword };

    if (isSignup && form.password !== form.confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    const passwordError = authFormPasswordError(form.password, mode);
    if (passwordError) {
      setError(passwordError);
      return;
    }

    delete form.confirmPassword;
    delete form.workspaceEmail;
    delete form.workspacePassword;
    setPending(true);
    try {
      const result = await postJson(isSignup ? '/api/auth/register' : '/api/auth/login', form);
      if (result.verificationRequired) { setVerificationDeliveryFailed(Boolean(result.deliveryFailed)); setError(result.deliveryFailed ? 'Your account was created, but verification email could not be sent. Request a new link when delivery is available.' : 'Check your email and verify the account before signing in.'); return; }
      await finishAuth();
    } catch (err) {
      if (err.code === 'MFA_REQUIRED') setMfaRequired(true);
      if (err.code === 'EMAIL_NOT_VERIFIED') setVerificationDeliveryFailed(true);
      setError(err.message);
    } finally {
      setPending(false);
    }
  };

  const googleStartHref = withAuthReturn(`/api/auth/google/start?mode=${isSignup ? "signup" : "signin"}`, returnPath);

  return (
    <main className="authShell">
      <div className="authThemeToggle"><ThemeToggle /></div>
      <section className="authPanel authPanelPro">
        <div className="brandBlock dark authBrand">
          <div className="brandIcon">{platform.logo_url ? <img src={platform.logo_url} alt="" className="platformLogo" /> : <PhoneCall size={22} />}</div>
          <div><strong>{platform.brand_name}</strong><span>{platform.product_tagline}</span></div>
        </div>
        <div className="authHeader">
          <p className="kicker">Secure workspace</p>
          <h1>{googleMfaPending ? "Confirm sign-in" : isSignup ? platform.signup_heading : platform.signin_heading}</h1>
          <p>{googleMfaPending ? "Enter your authenticator code to finish Google sign-in." : isSignup ? platform.signup_copy : platform.signin_copy}</p>
        </div>
        {!googleMfaPending && (
          <ul className="authBenefits" aria-label="Platform benefits">
            <li>Official WhatsApp Business API workspace for your team</li>
            <li>Broadcasts, inbox, bots, and automation in one place</li>
            <li>Connect your own WhatsApp number after signup</li>
          </ul>
        )}
        <form className="formGrid authForm" method="post" onSubmit={submit}>
          {googleMfaPending ? (
            <>
              <Input name="workspaceEmail" label="Email" type="email" autoComplete="email" defaultValue={prefillEmail} readOnly />
              <Input name="mfaCode" label="Authenticator or recovery code" autoComplete="one-time-code" required />
            </>
          ) : (
            <>
              {isSignup && <>
                <Input name="name" label="Your name" autoComplete="name" required />
                <Input name="businessName" label="Business name" autoComplete="organization" required />
              </>}
              <Input name="workspaceEmail" label="Email" type="email" autoComplete="email" defaultValue={prefillEmail} required />
              <PasswordField name="workspacePassword" label="Password" visible={showPassword} onToggle={() => setShowPassword((value) => !value)} autoComplete={isSignup ? "new-password" : "current-password"} required enforcePolicy={isSignup} hint={isSignup ? PASSWORD_POLICY_HINT : undefined} />
              {mfaRequired && !isSignup && <Input name="mfaCode" label="Authenticator or recovery code" autoComplete="one-time-code" required />}
              {isSignup && <PasswordField name="confirmPassword" label="Confirm password" visible={showConfirm} onToggle={() => setShowConfirm((value) => !value)} autoComplete="new-password" required enforcePolicy />}
            </>
          )}
          {error && <div className="formError" role="alert">{error}</div>}
          {verificationDeliveryFailed && <a className="textButton authHelpLink" href="/resend-verification">Request verification email</a>}
          <button className="primaryAction authSubmit" type="submit" disabled={!hydrated || pending}>
            {pending ? <Loader2 className="spin" size={18} /> : <ShieldCheck size={18} />}
            <span>{pending ? "Please wait" : googleMfaPending ? "Complete sign-in" : isSignup ? "Create account" : "Sign in"}</span>
          </button>
          {!googleMfaPending && !isSignup && (
            <div className="authHelpLinks"><a className="textButton authHelpLink" href="/forgot-password">Forgot password?</a></div>
          )}
        </form>
        {googleLoginEnabled && !googleMfaPending && (
          <>
            <p className="authDivider" aria-hidden="true"><span>or</span></p>
            <a className="secondaryAction authSubmit authGoogleButton" href={googleStartHref}>
              Continue with Google
            </a>
          </>
        )}
        {!googleMfaPending && (
          <div className="authSwitch">
            <span>{isSignup ? "Already have a workspace?" : "New workspace?"}</span>
            <button className="textButton" type="button" onClick={switchMode}>{isSignup ? "Sign in" : "Create account"}</button>
          </div>
        )}
      </section>
    </main>
  );
}
function SystemSetup({ message, platform }) {
  return <main className="authShell"><section className="authPanel"><div className="brandBlock dark"><div className="brandIcon"><Settings2 size={22} /></div><div><strong>{platform.brand_name}</strong><span>Production database setup</span></div></div><h1>Connect PostgreSQL</h1><p className="setupCopy">{message}</p><div className="envBox"><code>DATABASE_URL</code><code>AUTH_SECRET</code><code>ENCRYPTION_KEY</code></div></section></main>;
}

function SecuritySettings() {
  const [status, setStatus] = useState({ enabled: false });
  const [setup, setSetup] = useState(null);
  const [codes, setCodes] = useState([]);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  useEffect(() => { api('/api/auth/mfa').then(setStatus).catch((reason) => setError(reason.message)); }, []);
  const run = async (body) => {
    setError(''); setMessage('');
    try {
      const result = await postJson('/api/auth/mfa', body);
      if (body.action === 'begin') setSetup(result);
      if (body.action === 'enable') { setStatus({ enabled: true }); setCodes(result.recoveryCodes || []); setSetup(null); }
      if (body.action === 'disable') { setStatus({ enabled: false }); setCodes([]); setSetup(null); }
      setMessage(body.action === 'begin' ? 'Add this key to your authenticator app, then confirm a code.' : body.action === 'enable' ? 'Multi-factor authentication is enabled.' : 'Multi-factor authentication is disabled.');
    } catch (reason) { setError(reason.message); }
  };
  return <div className='screenGrid securityScreen'>
    <section className='actionBand'>
      <div><strong>Account security</strong><span>Multi-factor authentication for this signed-in user. Workspace Meta tokens and billing credentials are not shown here.</span></div>
      <Badge kind={status.enabled ? 'good' : 'warn'}>{status.enabled ? 'MFA enabled' : 'MFA not enabled'}</Badge>
    </section>
    {error && <div className='formError' role='alert'>{error}</div>}
    {message && <div className='formSuccess' role='status'>{message}</div>}
    {!status.enabled && !setup && <Panel title='Authenticator setup' subtitle='Use Google Authenticator, Microsoft Authenticator, 1Password, or another TOTP app'><button className='primaryAction' type='button' onClick={() => run({ action: 'begin' })}><ShieldCheck size={18} /> Start MFA setup</button></Panel>}
    {setup && <Panel title='Confirm authenticator' subtitle='The secret is shown once during setup'><div className='envBox'><code>{setup.secret}</code><code>{setup.otpauthUrl}</code></div><form className='formGrid' onSubmit={(event) => { event.preventDefault(); run({ action: 'enable', code: new FormData(event.currentTarget).get('code') }); }}><Input name='code' label='Six-digit code' inputMode='numeric' pattern='[0-9]{6}' required /><button className='primaryAction'><BadgeCheck size={18} /> Enable MFA</button></form></Panel>}
    {status.enabled && <Panel title='Disable MFA' subtitle='Password and an authenticator or recovery code are required'><form className='formGrid' onSubmit={(event) => { event.preventDefault(); const form = new FormData(event.currentTarget); run({ action: 'disable', password: form.get('password'), code: form.get('code') }); }}><Input name='password' label='Current password' type='password' required /><Input name='code' label='Authenticator or recovery code' required /><button className='secondaryAction dangerSoft'>Disable MFA</button></form></Panel>}
    {codes.length > 0 && <Panel title='Recovery codes' subtitle='Store these securely. Each code can only be used once'><div className='recoveryCodes'>{codes.map((code) => <code key={code}>{code}</code>)}</div></Panel>}
  </div>;
}

function Screens({ activeView, setupSection = null, ...props }) {
  if (!isReleaseViewAllowed(activeView)) {
    return (
      <Panel title="Not available in this product">
        <p>This module is not included in MathStrat WhatsApp Automation. Use Connection, Audience, Templates, Bots, Automation, Broadcasts, or Inbox instead.</p>
      </Panel>
    );
  }
  if (!canOpenWorkspaceView(props.role, activeView)) {
    return <Panel title="Workspace access"><p>This section is available to workspace owners{activeView === "billing" ? "" : " and managers"}.</p></Panel>;
  }
  const setupViews = new Set(Object.keys(setupSectionByView));
  const screens = {
    // Overview dashboard retired from navigation; keep alias → Workspace/Meta setup.
    overview: <Setup {...props} forcedSection="connection" hideSectionTabs={false} onNavigateSection={props.setActiveView} />,
    setup: <Setup {...props} forcedSection={setupSection || 'connection'} hideSectionTabs={Boolean(setupSection && activeView !== 'setup')} onNavigateSection={props.setActiveView} />,
    contacts: <Contacts {...props} />,
    segments: <Segments {...props} />,
    team: <Team {...props} />,
    ai_agents: <AiAgentsWorkspace {...props} />,
    bots: <SmbBotsWorkspace api={api} postJson={postJson} role={props.role} featureFlags={props.state?.featureFlags} setActiveView={props.setActiveView} />,
    onboarding: <AssistedOnboardingPanel api={api} postJson={postJson} role={props.role} setActiveView={props.setActiveView} experienceMode={props.state?.experienceMode} />,
    billing: <Billing {...props} />,
    security: <SecuritySettings />,
    templates: <Templates {...props} />,
    automation: <AutomationFlows {...props} />,
    campaigns: <Campaigns {...props} />,
    results: <Results {...props} />,
    inbox: <InboxView {...props} />,
    unsubscribes: <Unsubscribes {...props} />
  };
  const content = setupViews.has(activeView)
    ? <Setup {...props} forcedSection={setupSectionByView[activeView]} hideSectionTabs={activeView !== 'setup'} onNavigateSection={props.setActiveView} />
    : screens[activeView];
  const pageKey = { contacts: "contacts", templates: "templates", automation: "automation", campaigns: "campaigns", results: "results", inbox: "inbox", unsubscribes: "unsubscribes" }[activeView];
  return <>
    {content}
    {activeView === "inbox" && <Pagination label="Message history" meta={props.state.pagination?.messages} onChange={(page) => props.changePage("messages", page)} />}
    {activeView === "inbox" && <Pagination label="Internal notes" meta={props.state.pagination?.notes} onChange={(page) => props.changePage("notes", page)} />}
    {pageKey && <Pagination label={activeView === "inbox" ? "Conversations" : "Records"} meta={props.state.pagination?.[pageKey] || props.state.pagination?.inbox} onChange={(page) => props.changePage(pageKey, page)} />}
  </>;
}

function UpgradeRequiredPanel({ planName, featureKey, role, onBilling, onSetup }) {
  const label = WORKSPACE_FEATURES[featureKey] || featureKey || 'This feature';
  const canBilling = role === 'Owner';
  return (
    <div className="contentGrid" aria-label="Upgrade required">
      <Panel title="Upgrade required" subtitle={`${label} is not included in ${planName}.`}>
        <p className="pageIntro" style={{ maxWidth: '40rem' }}>
          {canBilling
            ? 'This module stays locked until you upgrade. Other tools on your plan keep working.'
            : 'Ask a workspace owner to upgrade the plan for this module.'}
        </p>
        <div className="actionCluster">
          {canBilling && <button className="primaryAction" type="button" onClick={onBilling}>Review plans</button>}
          <button className="secondaryAction" type="button" onClick={onSetup}>Back to WhatsApp setup</button>
        </div>
      </Panel>
    </div>
  );
}

function Billing({ state, role }) {
  const [plans, setPlans] = useState([]);
  const [billingAvailable, setBillingAvailable] = useState(false);
  const [interval, setInterval] = useState('monthly');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [confirmPlan, setConfirmPlan] = useState('');
  const [invoices, setInvoices] = useState([]);
  const [invoiceNote, setInvoiceNote] = useState('');
  useEffect(() => {
    api('/api/billing/plans').then((result) => {
      setPlans(result.plans || []);
      setBillingAvailable(Boolean(result.billingAvailable));
    }).catch((reason) => setError(reason.message));
  }, []);
  useEffect(() => {
    if (role !== 'Owner') return;
    api('/api/billing/invoices').then((result) => {
      setInvoices(result.invoices || []);
      setInvoiceNote(result.message || '');
    }).catch(() => {});
  }, [role]);
  const openBilling = async (path, body = {}) => {
    try {
      setPending(true);
      setError('');
      const result = await postJson(path, body);
      if (!result.url?.startsWith('https://')) throw new Error('The payment provider did not return a secure billing page.');
      window.location.assign(result.url);
    } catch (reason) { setError(reason.message); setPending(false); }
  };
  const switchPlan = async (planId) => {
    try {
      setPending(true);
      setError('');
      setNotice('');
      await postJson('/api/billing/change-plan', { planId, interval });
      setConfirmPlan('');
      setNotice('The payment provider accepted the plan change. Billing will update after its confirmation webhook; refresh this page to check.');
    } catch (reason) { setError(reason.message); }
    finally { setPending(false); }
  };
  const subscription = state.subscription || {};
  const plan = subscription.plan || {};
  const usage = subscription.usage || {};
  const limits = subscription.limits || {};
  const money = (cents, currency = plan.currency) => currency ? new Intl.NumberFormat(undefined, { style: 'currency', currency, maximumFractionDigits: 0 }).format((Number(cents) || 0) / 100) : "Not set";
  const usageValue = (key) => limits[key] == null ? `${usage[key] || 0} / Unlimited` : `${usage[key] || 0} / ${limits[key]}`;
  return <div className="screenGrid billingWorkspace" aria-label="Billing">
    <section className="heroPanel"><div><span className="softLabel">{subscription.status || "pending"}</span><h2>{plan.name || "Unassigned"}</h2><p>{plan.description || "Subscription details are managed by the platform owner."}</p><p className="pageIntro" style={{ marginTop: 8 }}>Payment status: <strong>{subscription.paymentStatus || 'none'}</strong>{subscription.provider && subscription.provider !== 'none' ? ` · Provider: ${subscription.provider}` : ''}</p></div><div className="heroMetrics"><Metric label="Monthly" value={money(plan.monthlyPriceCents)} /><Metric label="Yearly" value={money(plan.yearlyPriceCents)} /><Metric label="Period ends" value={subscription.periodEnd ? formatTime(subscription.periodEnd) : (plan.code === 'free' ? 'Never (Free)' : 'Not set')} /></div></section>
    <Panel title="Platform subscription vs messaging" subtitle="Billing for MathStrat is separate from Meta WhatsApp delivery charges"><p className="pageIntro" style={{ maxWidth: '42rem', margin: 0 }}>Your plan covers CRM seats and feature entitlements. WhatsApp conversation or per-message charges from Meta are billed separately when messaging credits or Meta billing apply. Free Forever includes no platform fee. Invoices and payment history appear here only when Razorpay billing events exist — nothing is fabricated.</p></Panel>
    <Panel title="Current usage" subtitle="Live usage against the limits configured for this plan"><div className="meterGrid usageGrid"><Metric label="Contacts" value={usageValue("contacts")} /><Metric label="Campaigns" value={usageValue("campaigns")} /><Metric label="Messages" value={usageValue("messages")} /><Metric label="Users" value={usageValue("users")} /><Metric label="Automations" value={usageValue("automationFlows")} /><Metric label="WhatsApp conversations" value={usageValue("whatsappConversations")} /></div></Panel>
    <section className="billingPlans" aria-label="Subscription plans">
      {(billingAvailable || subscription.provider === 'razorpay') && <RazorpaySubscriptionActions postJson={postJson} role={role} plans={plans} interval={interval}/>}
      <div className="billingPlansHead"><div><h2>Plans</h2><p>Prices and limits are managed by the platform owner.</p></div><div className="billingInterval" role="group" aria-label="Billing interval"><button type="button" className={interval === 'monthly' ? 'active' : ''} aria-pressed={interval === 'monthly'} onClick={() => setInterval('monthly')}>Monthly</button><button type="button" className={interval === 'yearly' ? 'active' : ''} aria-pressed={interval === 'yearly'} onClick={() => setInterval('yearly')}>Yearly</button></div></div>
      {error && <div className="formError" role="alert">{error}</div>}
      {notice && <p role="status">{notice}</p>}
      {!billingAvailable && <div className="formError">Online billing is not configured yet.</div>}
      {subscription.provider === 'razorpay' && subscription.status !== 'canceled' && <button className="secondaryAction" type="button" disabled={pending || role !== 'Owner'} onClick={() => openBilling('/api/billing/portal')}>Open Razorpay subscription</button>}
      <div className="planGrid">{plans.map((item) => { const price = interval === 'monthly' ? item.monthlyPriceCents : item.yearlyPriceCents; const activeProvider = subscription.provider === 'razorpay' && ['active', 'trialing'].includes(subscription.status); const current = activeProvider && item.code === plan.code && interval === subscription.billingInterval; const choiceKey = item.id + ':' + interval; const bullets = planMarketingFeatures(item.features); return <article className="planTile" key={item.id}><header><div><strong>{item.name}</strong><p>{item.description}</p></div>{current && <Badge kind="good">Current</Badge>}</header><div className="planPrice">{money(price, item.currency)}<small>/{interval === 'monthly' ? 'month' : 'year'}</small></div><ul>{bullets.map((feature) => <li key={feature}>{feature}</li>)}</ul><button className="primaryAction" type="button" disabled={pending || !billingAvailable || role !== 'Owner' || !price || current || (subscription.provider === 'razorpay' && subscription.status === 'past_due')} onClick={() => activeProvider ? (confirmPlan === choiceKey ? switchPlan(item.id) : setConfirmPlan(choiceKey)) : openBilling('/api/billing/checkout', { planId: item.id, interval })}>{current ? 'Current plan' : activeProvider ? confirmPlan === choiceKey ? 'Confirm switch' : 'Switch plan' : 'Choose plan'}</button>{activeProvider && confirmPlan === choiceKey && <button className="secondaryAction" type="button" onClick={() => setConfirmPlan('')}>Cancel</button>}</article>; })}</div>
      {!plans.length && <EmptyState text="No public subscription plans are available" />}
    </section>
    <Panel title="Included features" subtitle={plan.name || "Current plan"}><div className="readinessList">{planMarketingFeatures(plan.features).map((feature) => <div className="ready" key={feature}><span>{feature}</span><Badge kind="good">Included</Badge></div>)}{!planMarketingFeatures(plan.features).length && <EmptyState text="No plan features have been configured" />}</div></Panel>
    {role === 'Owner' && <Panel title="Payment history" subtitle="Razorpay subscription invoices when billing is active">
      {invoiceNote && <p className="pageIntro">{invoiceNote}</p>}
      {invoices.length ? <div className="wa-module-table"><table><thead><tr><th>Invoice</th><th>Status</th><th>Amount</th><th>Paid</th></tr></thead><tbody>{invoices.map((row) => <tr key={row.id + (row.paidAt || '')}><td>{row.id || '—'}</td><td>{row.status}</td><td>{row.currency ? money(row.amountPaid, row.currency) : row.amountPaid}</td><td>{row.paidAt ? formatTime(row.paidAt) : '—'}</td></tr>)}</tbody></table></div> : <EmptyState text="No invoices yet — use Open Razorpay subscription after your first paid checkout." />}
    </Panel>}
  </div>;
}

function Overview({ state, approvedTemplates, marketableContacts, latestCampaign, setActiveView, platform, role, openConversation }) {
  const canManage = isWorkspaceManager(role);
  const overview = state?.overview || {};
  const setup = state?.setup || {};
  const meta = state?.meta || {};
  const delivered = overview.delivered || 0;
  const read = overview.read || 0;
  const failed = overview.failed || 0;
  const openConversations = overview.openConversations || 0;
  const marketableCount = overview.marketableContacts || 0;
  const campaignCount = overview.campaignCount || 0;
  const currentCampaign = overview.latestCampaign || latestCampaign;
  const usage = state?.subscription?.usage || {};
  const limits = state?.subscription?.limits || {};
  const setupConnected = (setup.status || 'Needs setup') === 'Connected' && Boolean(meta.liveMetaReady);
  const setupItems = [
    { label: "WhatsApp connection", ready: setupConnected },
    { label: "Approved template", ready: (overview.approvedTemplates || 0) > 0 },
    { label: "Opted-in audience", ready: marketableCount > 0 },
    { label: "Automation flow", ready: (overview.activeFlows || 0) > 0 }
  ];
  return <div className="screenGrid">
    <section className="heroPanel"><div><span className="softLabel">{setupConnected ? 'Connected' : 'Setup required'}</span><h2>{setup.businessName || "Workspace"}</h2><p>{setupConnected ? (platform?.workspace_intro || 'Ready for inbox, broadcasts, and automation.') : 'Connect WhatsApp to start messaging.'}</p></div><div className="heroMetrics"><Metric label="Marketable" value={marketableCount} /><Metric label="Open chats" value={openConversations} /><Metric label="Campaigns" value={campaignCount} /></div></section>
    <section className="actionBand">{!setupConnected && canManage && <button className="primaryAction" type="button" onClick={() => setActiveView('setup')}><Link2 size={18} /> Connect WhatsApp <ChevronRight size={18} /></button>}{canManage && <button className={setupConnected ? 'primaryAction' : 'secondaryAction'} onClick={() => setActiveView("campaigns")}><Send size={18} /> {platform?.primary_cta_label || 'Broadcast'} <ChevronRight size={18} /></button>}<button className={canManage ? "secondaryAction" : "primaryAction"} onClick={() => setActiveView("inbox")}><Inbox size={18} /> Open inbox</button><button className="secondaryAction" onClick={() => setActiveView("contacts")}><UsersRound size={18} /> {canManage ? "Add audience" : "Contacts"}</button></section>
    <Panel title="Support queue" subtitle="Waiting conversations and SLA"><InboxSlaWidget api={api} role={role} onOpenInbox={() => setActiveView("inbox")} onOpenConversation={(conversationId) => { openConversation?.(conversationId); setActiveView("inbox"); }} /></Panel>
    <div className="overviewGrid"><Panel title="Delivery pulse" subtitle="Campaign recipients"><div className="statusGrid"><Metric label="Delivered" value={delivered} /><Metric label="Read" value={read} /><Metric label="Failed" value={failed} /><Metric label="Open chats" value={openConversations} /></div></Panel><Panel title="Workspace readiness" subtitle="Before scaling sends"><div className="readinessList">{setupItems.map((item) => <div key={item.label} className={item.ready ? "ready" : ""}><span>{item.label}</span><Badge kind={item.ready ? "good" : "warn"}>{item.ready ? "Ready" : "Action needed"}</Badge></div>)}</div></Panel></div>
    <details className="techDetails saasAdvancedBlock"><summary>Plan usage · {state.subscription?.plan?.name || "No plan"}</summary><div className="meterGrid usageGrid"><Metric label="Contacts" value={limits.contacts == null ? usage.contacts || 0 : (usage.contacts || 0) + " / " + limits.contacts} /><Metric label="Campaigns" value={limits.campaigns == null ? usage.campaigns || 0 : (usage.campaigns || 0) + " / " + limits.campaigns} /><Metric label="Messages" value={limits.messages == null ? usage.messages || 0 : (usage.messages || 0) + " / " + limits.messages} /><Metric label="Flows" value={limits.automationFlows == null ? usage.automationFlows || 0 : (usage.automationFlows || 0) + " / " + limits.automationFlows} /></div></details>
    <Panel title="Latest campaign" subtitle={currentCampaign ? formatTime(currentCampaign.createdAt) : "No campaigns"}>{currentCampaign ? <ResultMeters stats={currentCampaign.stats} /> : <EmptyState text="No campaign results yet" />}</Panel>
  </div>;
}

function Setup({ state, mutate, notify, reloadSetup, applyWhatsAppConnection, clearWhatsAppConnection, role, forcedSection = null, hideSectionTabs = false, onNavigateSection = null }) {
  const signupAttempt = useRef(null);
  const profileSyncKey = useRef('');
  const [connecting, setConnecting] = useState(false);
  const [signupError, setSignupError] = useState("");
  const [section, setSection] = useState(forcedSection || "connection");
  const [selectedPhoneId, setSelectedPhoneId] = useState('');
  useEffect(() => {
    if (forcedSection) setSection(forcedSection);
  }, [forcedSection]);
  const setup = state?.setup || {};
  const meta = state?.meta || {};
  const accountRole = role || state?.account?.role;
  const rawOps = state?.whatsappOperations || {};
  const operations = {
    accounts: asArray(rawOps.accounts),
    phoneNumbers: asArray(rawOps.phoneNumbers),
    nativeFlows: asArray(rawOps.nativeFlows),
    mediaAssets: asArray(rawOps.mediaAssets),
    capabilities: asArray(rawOps.capabilities),
    analytics: asArray(rawOps.analytics),
    activationChecklist: rawOps.activationChecklist || null
  };
  const accountHasLiveToken = (account) => String(account?.status || "").toLowerCase() === "connected" && account?.token?.status && account.token.status !== "unknown" && account.token.status !== "expired";
  const activeAccount = operations.accounts.find((item) => item.isDefault && accountHasLiveToken(item))
    || operations.accounts.find((item) => accountHasLiveToken(item))
    || null;
  const activePhone = activeAccount
    ? (operations.phoneNumbers.find((item) => item.accountId === activeAccount.id && item.isDefault)
      || operations.phoneNumbers.find((item) => item.accountId === activeAccount.id)
      || null)
    : null;
  const selectedPhone = operations.phoneNumbers.find((phone) => phone.id === selectedPhoneId)
    || activePhone
    || operations.phoneNumbers[0]
    || null;
  useEffect(() => {
    if (!operations.phoneNumbers.length) { setSelectedPhoneId(''); return; }
    if (!operations.phoneNumbers.some((phone) => phone.id === selectedPhoneId)) {
      setSelectedPhoneId(activePhone?.id || operations.phoneNumbers[0].id);
    }
  }, [operations.phoneNumbers, activePhone?.id, selectedPhoneId]);
  const metaLinked = (state.setup?.status || "Needs setup") === "Connected"
    && Boolean(state.meta?.liveMetaReady)
    && accountHasLiveToken(activeAccount);
  useEffect(() => {
    const listener = (event) => {
      const current = signupAttempt.current;
      if (!current?.listening || current.submitted) return;
      const parsed = acceptEmbeddedSignupMessage(event.origin, event.data);
      const next = reduceSignupAttempt(current, { type: 'message', parsed, generation: current.generation });
      signupAttempt.current = next;
      if (next.cancelled) setSignupError(next.error);
      if (next.cancelled || next.completion) next.notify?.();
    };
    window.addEventListener("message", listener);
    return () => {
      window.removeEventListener("message", listener);
      if (signupAttempt.current) signupAttempt.current.unmounted = true;
    };
  }, []);
  const connectMeta = async (mode = 'standard') => {
    if (signupAttempt.current?.listening && !signupAttempt.current.submitted) {
      signupAttempt.current.listening = false;
    }
    const attempt = createSignupAttempt(mode);
    signupAttempt.current = attempt;
    setConnecting(true);
    setSignupError("");
    try {
      const config = await api(`/api/meta/embedded-signup/config?mode=${mode}`);
      const FB = await loadFacebookSdk(config.appId, config.graphVersion);
      signupAttempt.current = reduceSignupAttempt(signupAttempt.current, { type: 'listen' });
      const loginOptions = buildEmbeddedSignupLoginOptions({
        configId: config.configId,
        mode,
        flowVersion: config.flowVersion
      });
      const response = await new Promise((resolve, reject) => {
        FB.login(metaSdkCallback(resolve, reject), loginOptions);
      });
      if (signupAttempt.current?.unmounted || signupAttempt.current?.generation !== attempt.generation) return;
      const code = response?.authResponse?.code || '';
      signupAttempt.current = reduceSignupAttempt(signupAttempt.current, { type: 'code', code });
      if (!code) {
        setSignupError(describeEmbeddedSignupFailure(response, signupAttempt.current.error));
        return;
      }
      if (!signupSubmitPayload(signupAttempt.current)) {
        await new Promise((resolve) => {
          const timer = setTimeout(resolve, SIGNUP_WAIT_MS);
          signupAttempt.current.notify = () => { clearTimeout(timer); resolve(); };
        });
        if (signupAttempt.current?.generation === attempt.generation) {
          signupAttempt.current = reduceSignupAttempt(signupAttempt.current, { type: 'timeout' });
        }
      }
      const latest = signupAttempt.current;
      if (!latest || latest.generation !== attempt.generation || latest.unmounted) return;
      // Capture payload before marking submitted so the complete request always gets a JSON object.
      const payload = signupSubmitPayload(latest);
      if (latest.cancelled || !payload) {
        setSignupError(latest.error || 'Meta did not finish the WhatsApp connection. Start it again.');
        return;
      }
      if (latest.submitted) return;
      latest.submitted = true;
      const completion = await postJson('/api/meta/embedded-signup/complete', payload);
      if (typeof applyWhatsAppConnection === 'function') applyWhatsAppConnection(completion?.connection);
      let nextState = typeof reloadSetup === 'function' ? await reloadSetup() : null;
      if (!nextState && typeof reloadSetup === 'function') nextState = await reloadSetup();
      // Trust only the credential-gated setup GET — never re-stamp Connected from completion alone.
      if (nextState?.setup?.status === 'Connected' && nextState?.meta?.liveMetaReady) {
        notify('WhatsApp Business connected');
      } else if (completion?.connection?.wabaId) {
        setSignupError('WhatsApp assets were saved, but credentials are not ready yet. Wait a moment, then open Connection and tap Verify.');
      } else {
        setSignupError('Meta did not finish saving the WhatsApp connection. Start it again.');
      }
    } catch (error) {
      setSignupError(error.message || 'Meta signup could not be completed.');
    } finally {
      if (signupAttempt.current?.generation === attempt.generation) setConnecting(false);
    }
  };
  const checkConnection = async () => {
    try {
      await postJson("/api/meta/connection/check", {});
      if (typeof reloadSetup === 'function') await reloadSetup();
      notify("Connection check complete");
    } catch (error) {
      if (error?.code === "META_NOT_CONFIGURED" && typeof clearWhatsAppConnection === "function") {
        clearWhatsAppConnection();
      }
      if (typeof reloadSetup === "function") await reloadSetup();
      notify(error.message || "Connection check failed");
    }
  };
  const disconnectMessageForRemoteCleanup = (remoteCleanup) => {
    if (remoteCleanup === "pending") {
      return "Disconnected in this workspace. Meta remote cleanup is queued and will finish in the background.";
    }
    if (remoteCleanup === "unavailable") {
      return "Disconnected locally. Remote Meta cleanup could not be queued—contact support if messaging still appears linked in Meta.";
    }
    return "WhatsApp Business disconnected";
  };
  const disconnect = async () => {
    if (typeof clearWhatsAppConnection === 'function') clearWhatsAppConnection();
    try {
      const body = await postJson("/api/meta/connection/disconnect", {});
      await mutate(Promise.resolve(body), disconnectMessageForRemoteCleanup(body?.remoteCleanup));
    } catch (error) {
      notify(error.message);
    }
  };
  const runOperation = (body, message) => mutate(postJson("/api/whatsapp/operations", body), message);
  const uploadMedia = (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    form.set("phoneId", activePhone?.id || "");
    mutate(uploadForm("/api/whatsapp/media", form).then(() => event.currentTarget.reset()), "Media uploaded to WhatsApp");
  };
  const submitManual = (event) => { event.preventDefault(); mutate(postJson("/api/setup", Object.fromEntries(new FormData(event.currentTarget)), "PUT"), "Manual setup saved"); };
  const metadata = setup.connectionMetadata || {};
  // Prefer the shell secondary nav (Connection / Numbers / Profile). Never stack a second identical tab bar.
  const showInnerTabs = false;
  // Same gate as Connection badge / Verify — never paint "connected" from setup.status alone.
  const connected = metaLinked;
  const setupMarkedConnected = (setup.status || 'Needs setup') === 'Connected' && Boolean(state.meta?.liveMetaReady);
  const reconnectRequired = setupMarkedConnected && !accountHasLiveToken(activeAccount);
  // Analytics / journeys / capabilities are feature pages — keep the connect hero on Connection/Numbers/Profile only.
  const showConnectHero = ['connection', 'numbers', 'profile'].includes(section);
  const coexistenceAvailable = Boolean(meta.coexistenceAvailable ?? meta.embeddedSignupAvailable);
  const webhookEventsLabel = (() => {
    if (activeAccount?.health?.lastMessageWebhookAt) return { kind: 'good', text: 'Receiving' };
    if (activeAccount?.webhookSubscribed || setup.webhookSubscribed) return { kind: 'warn', text: 'Subscribed' };
    return { kind: 'warn', text: 'Not verified' };
  })();
  const messagingReadyLabel = (() => {
    if (!connected) return { kind: 'warn', text: 'Not ready' };
    if (String(activePhone?.registrationState || '').toLowerCase() === 'registered' || activePhone?.status === 'CONNECTED') return { kind: 'good', text: 'Ready' };
    if (activePhone) return { kind: 'warn', text: 'Check number' };
    return { kind: 'warn', text: 'No number' };
  })();
  useEffect(() => {
    if (section !== 'profile' || !selectedPhone?.id || !accountHasLiveToken(activeAccount)) return undefined;
    const profile = selectedPhone.profile || {};
    const empty = !profile.about && !profile.description && !profile.email && !profile.address && !profile.profile_picture_url;
    const key = `${selectedPhone.id}:${empty ? 'empty' : 'filled'}`;
    if (!empty || profileSyncKey.current === key) return undefined;
    profileSyncKey.current = key;
    runOperation({ action: 'sync_profile', phoneId: selectedPhone.id }, 'Business profile synchronized').catch(() => {
      profileSyncKey.current = '';
    });
    return undefined;
  }, [section, selectedPhone?.id, activeAccount?.id]);
  const platformIntegration = meta.platformIntegration || {};
  const metaSignupReady = Boolean(meta.embeddedSignupAvailable);
  const integrationBlocked = !metaSignupReady;
  const missingKeys = Array.isArray(platformIntegration.missingConfigKeys) ? platformIntegration.missingConfigKeys : [];
  const integrationTitle = platformIntegration.status === 'staging_not_configured'
    ? 'Integration unavailable in this staging environment'
    : platformIntegration.reason || 'WhatsApp connection is not configured on this platform';
  const integrationDetail = missingKeys.length
    ? `Connect with Meta stays disabled until platform operators configure: ${missingKeys.join(', ')}. Values are never shown here.`
    : 'Connect with Meta stays disabled until platform Meta Embedded Signup credentials are configured.';
  return <div className="screenGrid metaSetupScreen">
    {showConnectHero && !connected && !reconnectRequired ? <section className={`metaConnectHero${integrationBlocked ? ' metaConnectHeroBlocked' : ''}`} aria-labelledby="meta-connect-heading">
      <div>
        <p className="kicker">WhatsApp</p>
        <h2 id="meta-connect-heading">{integrationBlocked ? integrationTitle : 'Connect your WhatsApp Business account'}</h2>
        <span>{integrationBlocked
          ? integrationDetail
          : 'Securely connect your WhatsApp Business account through Meta to unlock live messaging, template sync, and delivery events.'}</span>
      </div>
      <div className="metaConnectActions">
        <button
          className={`primaryAction metaConnectButton${connecting ? ' isPending' : ''}`}
          type="button"
          onClick={() => connectMeta('standard')}
          disabled={connecting || integrationBlocked}
          aria-busy={connecting ? 'true' : undefined}
          title={integrationBlocked ? integrationTitle : undefined}
        >
          {connecting ? <Loader2 className="spin" size={18} aria-hidden="true" /> : <Link2 size={18} />}
          <span>{connecting ? 'Connecting…' : 'Connect with Meta'}</span>
        </button>
        <button className="secondaryAction" type="button" onClick={() => connectMeta('coexistence')} disabled={connecting || !coexistenceAvailable || integrationBlocked} title="For eligible WhatsApp Business App numbers that keep the Business App while linking Cloud API"><Smartphone size={18} /> Existing Business App number</button>
      </div>
      {!coexistenceAvailable && metaSignupReady ? <p className="formHint" role="status">Business App coexistence is not configured for this platform yet. Use Connect with Meta for Cloud API numbers.</p> : null}
    </section> : null}
    {showConnectHero && reconnectRequired ? <section className="metaConnectHero metaConnectHeroWarn" aria-labelledby="meta-connect-heading">
      <div>
        <p className="kicker">Action required</p>
        <h2 id="meta-connect-heading">Reconnect Meta access</h2>
        <span>This workspace still has WhatsApp assets on file, but the live authorization token is missing or expired. Reconnect to restore messaging without replacing your numbers.</span>
      </div>
      <div className="metaConnectActions">
        <button className={`primaryAction metaConnectButton${connecting ? ' isPending' : ''}`} type="button" onClick={() => connectMeta(setup.onboardingMethod === 'coexistence' ? 'coexistence' : 'standard')} disabled={connecting || !(setup.onboardingMethod === 'coexistence' ? coexistenceAvailable : meta.embeddedSignupAvailable)} aria-busy={connecting ? 'true' : undefined}>{connecting ? <Loader2 className="spin" size={18} aria-hidden="true" /> : <Link2 size={18} />}<span>{connecting ? 'Connecting…' : 'Reconnect Meta'}</span></button>
        <button className="secondaryAction" type="button" onClick={checkConnection} disabled={connecting}>Verify current status</button>
      </div>
    </section> : null}
    {section === 'connection' && connected ? <section className="metaConnectedBanner" aria-labelledby="meta-connected-heading">
      <div>
        <p className="kicker">Connected</p>
        <h2 id="meta-connected-heading">{setup.businessName || activePhone?.verifiedName || 'WhatsApp Business account'}</h2>
        <span>
          {activePhone?.displayPhoneNumber || setup.whatsappNumber || 'Number pending sync'}
          {' · '}
          {setup.onboardingMethod === 'coexistence' ? 'Business App coexistence' : setup.onboardingMethod === 'embedded_signup' ? 'Cloud API' : 'Manual setup'}
          {activeAccount?.health?.lastMessageWebhookAt ? ' · Events receiving' : activeAccount?.webhookSubscribed ? ' · Events subscribed' : ' · Confirm webhook subscription'}
          {' · Messaging '}{messagingReadyLabel.text.toLowerCase()}
        </span>
      </div>
      <div className="metaConnectActions metaConnectedActions">
        <button className="primaryAction" type="button" onClick={() => { setSection('numbers'); if (onNavigateSection) onNavigateSection('numbers'); }}><Smartphone size={18} /> Manage numbers</button>
        <button className="secondaryAction" type="button" onClick={() => { setSection('profile'); if (onNavigateSection) onNavigateSection('profile'); }}><Building2 size={18} /> Business profile</button>
        <details className="metaAdvancedConnect">
          <summary>More connection options</summary>
          <div className="metaConnectActions">
            <button className="secondaryAction" type="button" onClick={() => connectMeta('standard')} disabled={connecting || !meta.embeddedSignupAvailable} title="Reauthorize Cloud API access for this workspace"><Link2 size={16} /> Reauthorize Cloud API</button>
            <button className="secondaryAction" type="button" onClick={() => connectMeta('coexistence')} disabled={connecting || !coexistenceAvailable} title="Only for eligible WhatsApp Business App numbers"><Smartphone size={16} /> Link Business App number</button>
          </div>
        </details>
      </div>
    </section> : null}
    {integrationBlocked && showConnectHero && !connected ? (
      <div className="formHint connectionOfflineHint" role="status">
        Live Meta connect, sync, submit, and send stay disabled here. You can still use Contacts, draft Templates, Reply Bots, Automation drafts, Campaign drafts, and local logs from the product menu.
      </div>
    ) : null}
    {signupError && <div className="formError" role="alert">{signupError}</div>}
    <CoexistenceProgress phones={operations.phoneNumbers.filter(phone=>phone.coexistence)} api={api} postJson={postJson}/>
    {showInnerTabs && !hideSectionTabs && <nav className="operationsTabs" aria-label="WhatsApp connection">
      {[
        ["connection", Activity, "Connection", "setup"],
        ["numbers", Smartphone, "Numbers", "numbers"],
        ["profile", Building2, "Profile", "profile"]
      ].map(([id, Icon, label, viewId]) => <button key={id} type="button" className={section === id ? "active" : ""} onClick={() => { setSection(id); if (onNavigateSection && viewId) onNavigateSection(viewId); }}><Icon size={16} /><span>{label}</span></button>)}
    </nav>}
    {section === 'connection' && !connected && (
      <div className="connectionNextSteps" aria-label="Recommended next steps">
        <strong>Continue offline setup</strong>
        <div className="connectionNextStepActions">
          <button className="secondaryAction" type="button" onClick={() => onNavigateSection?.('contacts') || (typeof window !== 'undefined' && (window.location.href = '/app/contacts'))}>Add contacts</button>
          <button className="secondaryAction" type="button" onClick={() => onNavigateSection?.('templates') || (typeof window !== 'undefined' && (window.location.href = '/app/templates'))}>Draft templates</button>
          <button className="secondaryAction" type="button" onClick={() => onNavigateSection?.('bots') || (typeof window !== 'undefined' && (window.location.href = '/app/bots'))}>Create reply bot</button>
          <button className="secondaryAction" type="button" onClick={() => onNavigateSection?.('automation') || (typeof window !== 'undefined' && (window.location.href = '/app/automations'))}>Build automation</button>
        </div>
      </div>
    )}
    {section === 'entry_points' && <WhatsAppEntryPoints key={activePhone?.id} phone={activePhone} api={api} postJson={postJson} role={accountRole}/>}
    {section === 'flows' && <WhatsAppFlowDesigner api={api} postJson={postJson} flows={operations.nativeFlows} onUploaded={()=>mutate(Promise.resolve({ok:true}), 'Flow uploaded')}/>}
    {section === 'flows' && <NativeFlowWorkspace api={api} postJson={postJson} role={accountRole}/>}
    {section === 'integrations' && isWorkspaceManager(accountRole) && <>
      {accountRole !== 'Owner' && <p className="wa-module-note" role="status">Managers can review connector status. API keys, webhooks, and calendar connectors require the workspace Owner.</p>}
      <ConnectorMarketplacePanel api={api} postJson={postJson} role={accountRole} setActiveView={onNavigateSection} />
      <details className="techDetails"><summary>Webhook automation recipes</summary><IntegrationMarketplace api={api} /></details>
      {state.featureFlags?.segments && <TrackedLinks api={api} postJson={postJson} role={accountRole}/>}
      {state.featureFlags?.webviews && <WhatsAppWebviews api={api} postJson={postJson}/>}
      {accountRole === 'Owner' && <details className="techDetails saasAdvancedBlock"><summary>Developer API · keys and signed webhooks</summary><WorkspaceIntegrations api={api} postJson={postJson}/></details>}
    </>}
    {section === "connection" && <>
      <Panel title="Connection status" subtitle="Compact readiness for this workspace">
        <div className="connectionSummary connectionSummaryCompact">
          <div><span>Account</span><Badge kind={metaLinked ? "good" : "warn"}>{metaLinked ? "Connected" : integrationBlocked ? (platformIntegration.status === 'staging_not_configured' ? "Staging not configured" : "Platform not configured") : reconnectRequired ? "Reconnect needed" : "Needs setup"}</Badge></div>
          <div><span>Messaging</span><Badge kind={messagingReadyLabel.kind}>{messagingReadyLabel.text}</Badge></div>
          <div><span>Events</span><Badge kind={webhookEventsLabel.kind}>{webhookEventsLabel.text}</Badge></div>
          <div><span>Business number</span><strong>{setup.whatsappNumber || activePhone?.displayPhoneNumber || "Not connected"}</strong></div>
        </div>
        <div className="connectionActions"><button className="secondaryAction" type="button" onClick={checkConnection} disabled={!setupMarkedConnected && !metaLinked} title={!setupMarkedConnected && !metaLinked ? 'Connect WhatsApp before verifying live status' : undefined}><Activity size={17} /> Verify</button><button className="secondaryAction" type="button" onClick={() => runOperation({ action: "sync", ...(activeAccount?.id ? { accountId: activeAccount.id } : {}) }, "WhatsApp assets synchronized")} disabled={!accountHasLiveToken(activeAccount)} title={!accountHasLiveToken(activeAccount) ? 'Requires a live connected WhatsApp token' : undefined}><RefreshCcw size={17} /> Sync assets</button><button className="secondaryAction dangerSoft" type="button" onClick={() => { if (window.confirm('Disconnect WhatsApp for this workspace? Numbers and messages stay in Meta; this removes local credentials.')) disconnect(); }} disabled={!metaLinked && !setupMarkedConnected}><Unplug size={17} /> Disconnect</button></div>
      </Panel>
      <details className="techDetails saasAdvancedBlock metaDiagnostics">
        <summary>Advanced diagnostics</summary>
        <div className="connectionSummary">
          <div><span>Onboarding</span><strong>{setup.onboardingMethod === 'coexistence' ? 'Existing Business App number' : setup.onboardingMethod === 'embedded_signup' ? 'Meta Cloud API signup' : 'Manual'}</strong></div>
          <div><span>Verified name</span><strong>{metadata.verifiedName || activePhone?.verifiedName || "Unavailable"}</strong></div>
          <div><span>Quality rating</span><strong>{metadata.qualityRating || activePhone?.qualityRating || "Unavailable"}</strong></div>
          <div><span>Token</span><Badge kind={activeAccount?.token?.status === "healthy" ? "good" : "warn"}>{activeAccount?.token?.status || "Unknown"}</Badge></div>
          <div><span>Meta health</span><Badge kind={activeAccount?.health?.status === "healthy" ? "good" : "warn"}>{activeAccount?.health?.status === "healthy" ? "Healthy" : activeAccount?.health?.status === "reconnect_required" ? "Reconnect needed" : activeAccount?.health?.status === "degraded" ? "Needs attention" : "Awaiting check"}</Badge></div>
          <div><span>Token expiry</span><strong>{activeAccount?.token?.expiresAt ? formatTime(activeAccount.token.expiresAt) : "Reconnect when Meta requests"}</strong></div>
          <div><span>Last checked</span><strong>{formatTime(activeAccount?.health?.checkedAt)}</strong></div>
          <div><span>Meta App ID</span><strong>{meta.appId || "Not configured"}</strong></div>
          <div><span>Embedded Signup config</span><strong>{meta.embeddedSignupConfigId || "Not configured"}</strong></div>
          <div><span>Coexistence config</span><strong>{meta.coexistenceConfigId || "Not configured"}</strong></div>
          <div><span>WABA ID</span><strong>{setup.wabaId || "Needs setup"}</strong></div>
          <div><span>Phone Number ID</span><strong>{setup.phoneNumberId || "Needs setup"}</strong></div>
        </div>
        <div className="webhookCard">
          <code>{setup.webhookUrl || meta.webhookUrl || "Webhook URL not configured"}</code>
          <div><span>Signature verification</span><Badge kind={meta.webhookSignatureConfigured ? "good" : "warn"}>{meta.webhookSignatureConfigured ? "Configured" : "Not configured"}</Badge></div>
          <div><span>WABA subscription</span><Badge kind={activeAccount?.webhookSubscribed ? "good" : "warn"}>{activeAccount?.webhookSubscribed ? "Subscribed" : "Not subscribed"}</Badge></div>
          <div><span>Last message/status event</span><strong>{formatTime(activeAccount?.health?.lastMessageWebhookAt)}</strong></div>
          <div><span>Last callback</span><strong>{formatTime(activeAccount?.health?.lastWebhookAt)}</strong></div>
          <div><span>Last event field</span><strong>{activeAccount?.health?.lastWebhookField || "None received"}</strong></div>
        </div>
      </details>
      <details className="manualSetup"><summary>Manual credentials fallback</summary><Panel title="Manual Meta credentials" subtitle="Use only if Embedded Signup is unavailable"><form className="formGrid" onSubmit={submitManual}><Input name="businessName" label="Business name" defaultValue={setup.businessName} /><Input name="whatsappNumber" label="WhatsApp number" defaultValue={setup.whatsappNumber} /><Input name="wabaId" label="WABA ID" defaultValue={setup.wabaId} /><Input name="phoneNumberId" label="Phone Number ID" defaultValue={setup.phoneNumberId} /><Input name="webhookUrl" label="Webhook URL" defaultValue={setup.webhookUrl} /><Input name="accessToken" label="Access token" defaultValue={setup.accessToken} placeholder="Paste token" /><button className="primaryAction" type="submit"><BadgeCheck size={18} /> Save manual setup</button></form></Panel></details>
    </>}
    {section === "numbers" && <Panel title="WhatsApp phone numbers" subtitle="Authorized numbers for this workspace. The default number is used for inbox and campaigns.">
      <div className="assetToolbar"><span>{operations.phoneNumbers.length} connected number{operations.phoneNumbers.length === 1 ? "" : "s"}</span><button className="secondaryAction" type="button" onClick={() => runOperation({ action: "sync", ...(activeAccount?.id ? { accountId: activeAccount.id } : {}) }, "Phone numbers synchronized")} disabled={!accountHasLiveToken(activeAccount)}><RefreshCcw size={17} /> Sync from Meta</button></div>
      <div className="phoneAssetGrid">{operations.phoneNumbers.map((phone) => {
        const selected = selectedPhone?.id === phone.id;
        return <article className={`phoneAsset ${phone.isDefault ? "defaultPhone" : ""} ${selected ? "selected" : ""}`} key={phone.id} onClick={() => setSelectedPhoneId(phone.id)} onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); setSelectedPhoneId(phone.id); } }} role="button" tabIndex={0}>
          <header><div className="assetIcon"><Smartphone size={20} /></div><div><strong>{phone.verifiedName || phone.displayPhoneNumber}</strong><span>{phone.displayPhoneNumber || phone.phoneNumberId}</span></div><Badge kind={phone.qualityRating === "GREEN" ? "good" : phone.qualityRating === "RED" ? "bad" : "warn"}>{phone.qualityRating || "UNKNOWN"}</Badge></header>
          <dl>
            <div><dt>Status</dt><dd>{phone.status || "UNKNOWN"}</dd></div>
            <div><dt>Messaging tier</dt><dd>{phone.messagingLimitTier || "Unavailable"}</dd></div>
            <div><dt>Platform</dt><dd>{phone.coexistence ? "Business App + Cloud API" : (phone.platformType || "CLOUD_API")}</dd></div>
            <div><dt>Registration</dt><dd>{phone.registrationState || "unknown"}</dd></div>
            <div><dt>Name status</dt><dd>{phone.nameStatus || "UNKNOWN"}</dd></div>
            <div><dt>Code verification</dt><dd>{phone.codeVerificationStatus || "UNKNOWN"}</dd></div>
          </dl>
          <div className="assetActions" onClick={(event) => event.stopPropagation()}>
            <button className="secondaryAction" type="button" disabled={phone.isDefault} onClick={() => runOperation({ action: "select_phone", phoneId: phone.id }, "Default WhatsApp number changed")}>{phone.isDefault ? <BadgeCheck size={16} /> : <CheckCheck size={16} />}{phone.isDefault ? "Default number" : "Use this number"}</button>
            {!phone.coexistence && <form onSubmit={(event) => { event.preventDefault(); if (!window.confirm('Register this number with Meta using the PIN? Only continue if Meta requires registration for this number.')) return; const pin = new FormData(event.currentTarget).get("pin"); runOperation({ action: "register_phone", phoneId: phone.id, pin }, "Phone number registered"); event.currentTarget.reset(); }}><input name="pin" inputMode="numeric" pattern="[0-9]{6}" maxLength="6" placeholder="6-digit PIN" aria-label="Two-step verification PIN" required /><button className="secondaryAction" title="Register number"><KeyRound size={16} /> Register</button></form>}
          </div>
          <details className="phoneIdDetails" onClick={(event) => event.stopPropagation()}><summary>Phone Number ID</summary><code>{phone.phoneNumberId}</code></details>
        </article>;
      })}</div>
      {selectedPhone && !selectedPhone.coexistence && <details className="numberVerification"><summary>Verify selected number · {selectedPhone.displayPhoneNumber || selectedPhone.phoneNumberId}</summary><div><form onSubmit={(event) => { event.preventDefault(); const values = Object.fromEntries(new FormData(event.currentTarget)); runOperation({ action: "request_code", phoneId: selectedPhone.id, ...values }, "Verification code requested"); }}><label>Delivery method<select name="method"><option value="SMS">SMS</option><option value="VOICE">Voice call</option></select></label><Input name="language" label="Language" defaultValue="en_US" /><button className="secondaryAction"><PhoneCall size={16} /> Request code</button></form><form onSubmit={(event) => { event.preventDefault(); const code = new FormData(event.currentTarget).get("code"); runOperation({ action: "verify_code", phoneId: selectedPhone.id, code }, "Phone number verified"); event.currentTarget.reset(); }}><Input name="code" label="Verification code" inputMode="numeric" required /><button className="secondaryAction"><BadgeCheck size={16} /> Verify code</button></form></div></details>}
      {!operations.phoneNumbers.length && <EmptyState text={connected ? "No phone numbers synced yet. Tap Sync from Meta." : "Connect Meta, then sync phone numbers"} />}
    </Panel>}
    {section === "profile" && <Panel title="WhatsApp business profile" subtitle={selectedPhone ? `Public profile for ${selectedPhone.displayPhoneNumber || selectedPhone.verifiedName}` : "Connect a phone number first"}>
      {operations.phoneNumbers.length > 1 ? <label className="profilePhoneSelect">Number<select value={selectedPhone?.id || ''} onChange={(event) => setSelectedPhoneId(event.target.value)} aria-label="Profile phone number">{operations.phoneNumbers.map((phone) => <option key={phone.id} value={phone.id}>{phone.displayPhoneNumber || phone.verifiedName || phone.phoneNumberId}</option>)}</select></label> : null}
      {selectedPhone ? <form className="formGrid profileForm" key={selectedPhone.id} onSubmit={(event) => { event.preventDefault(); const values = Object.fromEntries(new FormData(event.currentTarget)); runOperation({ action: "update_profile", phoneId: selectedPhone.id, profile: values }, "Business profile updated"); }}>
        {selectedPhone.profile?.profile_picture_url ? <div className="profilePicturePreview wideField"><img src={selectedPhone.profile.profile_picture_url} alt="" width={72} height={72} /><span>Profile picture is managed in Meta Business Suite. Reload from Meta after changes.</span></div> : null}
        <Input name="about" label="About" defaultValue={selectedPhone.profile?.about || ""} maxLength="139" />
        <Input name="email" label="Public email" type="email" defaultValue={selectedPhone.profile?.email || ""} />
        <Input name="address" label="Address" defaultValue={selectedPhone.profile?.address || ""} />
        <label>Business category<select name="vertical" defaultValue={selectedPhone.profile?.vertical || "OTHER"}><option value="OTHER">Other</option><option value="RETAIL">Retail</option><option value="PROF_SERVICES">Professional services</option><option value="EDU">Education</option><option value="HEALTH">Health</option><option value="TRAVEL">Travel</option><option value="RESTAURANT">Restaurant</option></select></label>
        <label className="wideField">Description<textarea name="description" rows="4" maxLength="512" defaultValue={selectedPhone.profile?.description || ""} /></label>
        <label className="wideField">Websites<textarea name="websites" rows="2" defaultValue={(selectedPhone.profile?.websites || []).join("\n")} placeholder="One URL per line (max 2)" /></label>
        <div className="formActions wideField"><button className="primaryAction" type="submit" disabled={!accountHasLiveToken(activeAccount)}><Save size={17} /> Save profile</button><button className="secondaryAction" type="button" onClick={() => runOperation({ action: "sync_profile", phoneId: selectedPhone.id }, "Business profile synchronized")} disabled={!accountHasLiveToken(activeAccount)}><RefreshCcw size={17} /> Reload from Meta</button></div>
      </form> : <EmptyState text={connected ? "No WhatsApp number available for profile editing" : "Connect WhatsApp before editing the business profile"} />}
    </Panel>}
{section === "flows" && <div className="contentGrid twoColumns whatsappFlowsScreen"><Panel title="Create WhatsApp Flow" subtitle="Meta in-chat forms — separate from Automation reply workflows"><form className="formGrid" onSubmit={(event) => { event.preventDefault(); runOperation({ action: "create_flow", ...Object.fromEntries(new FormData(event.currentTarget)), accountId: activeAccount?.id, phoneId: activePhone?.id }, "WhatsApp Flow created"); event.currentTarget.reset(); }}><Input name="name" label="Flow name" required /><label>Category<select name="category"><option value="LEAD_GENERATION">Lead generation</option><option value="APPOINTMENT_BOOKING">Appointment booking</option><option value="SIGN_UP">Sign up</option><option value="CONTACT_US">Contact us</option><option value="OTHER">Other</option></select></label><label className="checkRow"><input name="managedEndpoint" type="checkbox" disabled={!activePhone?.flowEncryption?.configured || activePhone?.flowEncryption?.signatureStatus !== "VALID"} /> Use CRM data endpoint</label><label>CRM endpoint mode<select name="managedEndpointMode"><option value="preset">Saved responses</option><option value="transactional">Live booking or order runtime</option></select></label><Input name="endpointUri" label="External data endpoint (optional)" type="url" /><button className="primaryAction" disabled={!accountHasLiveToken(activeAccount)}><Plus size={17} /> Create in Meta</button></form></Panel><Panel title="Meta Flow library" subtitle="Published Flows are immutable; clone in Meta before changing a published Flow"><div className="flowAssetList">{operations.nativeFlows.map((flow) => <article key={flow.id}><header><div><strong>{flow.name}</strong><span>{flow.category} | {flow.metaFlowId || "Local"}</span></div><Badge kind={flow.status === "published" ? "good" : flow.validationErrors.length ? "bad" : "warn"}>{flow.status}</Badge></header>{flow.managedEndpoint && !flow.transactionalEndpoint && <details><summary>Data responses</summary><form onSubmit={(event) => { event.preventDefault(); try { runOperation({ action: "set_flow_responses", flowId: flow.id, responses: JSON.parse(new FormData(event.currentTarget).get("responses")) }, "Flow responses saved"); } catch { mutate(Promise.reject(new Error("Enter valid response JSON."))); } }}><textarea name="responses" rows="8" defaultValue={JSON.stringify(flow.endpointResponses || {}, null, 2)} required /><button className="secondaryAction"><Save size={16} /> Save responses</button></form><small>{flow.endpointUri}</small></details>}<details><summary>Flow JSON</summary><form onSubmit={(event) => { event.preventDefault(); runOperation({ action: "upload_flow", flowId: flow.id, flowJson: new FormData(event.currentTarget).get("flowJson") }, "Flow definition uploaded"); }}><textarea name="flowJson" rows="8" defaultValue={JSON.stringify(flow.flowJson || {}, null, 2)} required /><button className="secondaryAction"><Upload size={16} /> Validate and upload</button></form></details><div className="assetActions"><button className="secondaryAction" type="button" disabled={flow.status === "published"} onClick={() => runOperation({ action: "publish_flow", flowId: flow.id }, "WhatsApp Flow published")}><Play size={16} /> Publish</button></div>{flow.validationErrors.map((error, index) => <small className="errorLine" key={index}>{error.error_user_msg || error.error || error.message || 'Fix the Flow JSON and upload again.'}</small>)}</article>)}</div><button className="secondaryAction" type="button" onClick={() => runOperation({ action: "sync_flows", ...(activeAccount?.id ? { accountId: activeAccount.id } : {}) }, "WhatsApp Flows synchronized")} disabled={!accountHasLiveToken(activeAccount)}><RefreshCcw size={17} /> Sync from Meta</button>{!operations.nativeFlows.length && <EmptyState text="No native WhatsApp Flows yet" />}</Panel></div>}
    {section === "flows" && activePhone && <Panel title="Flow encryption" subtitle={activePhone.displayPhoneNumber}><div className="connectionActions"><Badge kind={activePhone.flowEncryption?.signatureStatus === "VALID" ? "good" : "warn"}>{activePhone.flowEncryption?.signatureStatus || "Not configured"}</Badge><button className="secondaryAction" type="button" onClick={() => runOperation({ action: "configure_flow_encryption", phoneId: activePhone.id }, "Flow encryption configured")}><KeyRound size={17} /> Configure in Meta</button></div></Panel>}
    {section === "media" && <div className="contentGrid twoColumns mediaLibraryScreen"><Panel title="Upload" subtitle={activePhone ? `Uploads to Meta for ${activePhone.displayPhoneNumber || "this number"}` : "Connect a WhatsApp number first"}><form className="formGrid" onSubmit={uploadMedia}><label className="fileDrop"><input name="file" type="file" accept="image/jpeg,image/png,video/mp4,video/3gpp,audio/aac,audio/mp4,audio/mpeg,audio/amr,audio/ogg,application/pdf,text/plain" required /><Upload size={22} /><strong>Choose media</strong><span>Images, video, audio, PDF, or plain text within Meta Cloud API limits</span></label>{!activePhone && <p className="formError" role="status">No active WhatsApp number is selected for this workspace.</p>}{!accountHasLiveToken(activeAccount) && activePhone && <p className="formError" role="status">Reconnect WhatsApp before uploading media to Meta.</p>}<button className="primaryAction" disabled={!activePhone || !accountHasLiveToken(activeAccount)}><Upload size={16} /> Upload to Meta</button></form></Panel><Panel title="Library" subtitle={`${operations.mediaAssets.length} asset${operations.mediaAssets.length === 1 ? "" : "s"} · Meta media IDs are workspace-scoped`}><div className="mediaAssetList">{operations.mediaAssets.map((asset) => <article key={asset.id}><div><Image size={18} /><span><strong>{asset.filename || asset.metaMediaId}</strong><small>{asset.mimeType} · {Math.ceil((asset.byteSize || 0) / 1024)} KB · {asset.metaMediaId}</small></span></div><button className="iconButton dangerSoft" type="button" title="Delete media" aria-label={`Delete ${asset.filename || asset.metaMediaId}`} onClick={() => { if (window.confirm("Delete this media asset from the workspace library?")) mutate(api(`/api/whatsapp/media?id=${encodeURIComponent(asset.id)}`, { method: "DELETE" }), "Media deleted"); }}><Trash2 size={16} /></button></article>)}</div>{!operations.mediaAssets.length && <EmptyState text="No media uploaded yet. Uploaded files can be reused in templates and supported automation actions." />}</Panel></div>}
    
    {section === "analytics" && <Panel title="Meta WhatsApp analytics" subtitle="Account-level messaging and conversation analytics from Meta Graph for this workspace.">
      <div className="assetToolbar whatsappReferralToolbar">
        <span>{operations.analytics.length} recent snapshot{operations.analytics.length === 1 ? "" : "s"}</span>
        <button className="secondaryAction" type="button" onClick={() => runOperation({ action: "sync_analytics", ...(activeAccount?.id ? { accountId: activeAccount.id } : {}) }, "Meta analytics synchronized")} disabled={!accountHasLiveToken(activeAccount)}>
          <RefreshCcw size={16} /> Sync last 30 days
        </button>
      </div>
      {!accountHasLiveToken(activeAccount) && (
        <div className="analyticsSectionError" role="status">
          <strong>Meta connection required</strong>
          <p>Reconnect WhatsApp with a live Meta token before syncing messaging analytics.</p>
          {onNavigateSection ? <button className="secondaryAction" type="button" onClick={() => onNavigateSection('setup')}>Open connection</button> : null}
        </div>
      )}
      <div className="analyticsSnapshotGrid">{operations.analytics.map((snapshot) => { const metrics = summarizeAnalyticsPayload(snapshot.payload); return <article key={snapshot.id}><BarChart3 size={19} /><div><strong>{snapshot.metricType.toUpperCase()}</strong><span>{formatTime(snapshot.periodStart)} to {formatTime(snapshot.periodEnd)}</span><small>Collected {formatTime(snapshot.collectedAt)}</small>{metrics.hasMetrics ? <div className="chipRow compact"><span>Sent {metrics.sent}</span><span>Delivered {metrics.delivered}</span><span>Read {metrics.read}</span><span>Conversations {metrics.conversations}</span>{metrics.cost > 0 && <span>Cost {metrics.cost}</span>}</div> : <small>Snapshot stored — sync again after Meta returns period metrics.</small>}</div></article>; })}</div>
      {!operations.analytics.length && accountHasLiveToken(activeAccount) && <EmptyState text="No Meta analytics snapshots yet. Sync the last 30 days to create the first one." />}
    </Panel>}
    {section === "capabilities" && <div className="contentGrid twoColumns"><Panel title="WhatsApp capabilities" subtitle="Refresh entitlements after Meta enables new features"><div className="assetToolbar"><Badge kind={operations.activationChecklist?.readyForMessaging ? "good" : "warn"}>{operations.activationChecklist?.readyForMessaging ? "Ready for messaging" : `${operations.activationChecklist?.blockerCount || 0} blocker(s)`}</Badge><button className="primaryAction" type="button" disabled={!accountHasLiveToken(activeAccount)} onClick={() => runOperation({ action: "refresh_entitlements", ...(activeAccount?.id ? { accountId: activeAccount.id } : {}) }, "Meta entitlements refreshed")}><RefreshCcw size={17} /> Refresh entitlements</button></div><div className="readinessList">{operations.activationChecklist?.steps?.map((step) => <div key={step.id} className={step.status === "pass" ? "ready" : ""}><span>{step.label}</span><Badge kind={step.status === "pass" ? "good" : step.status === "warn" ? "warn" : "bad"}>{step.status === "pass" ? "OK" : step.status === "warn" ? "Review" : "Blocked"}</Badge><small>{step.detail}</small></div>)}</div><MetaBillingVisibility capability={operations.capabilities?.find((item) => item.key === 'billing_visibility')} onRefresh={() => runOperation({ action: "refresh_entitlements", ...(activeAccount?.id ? { accountId: activeAccount.id } : {}) }, "Meta entitlements refreshed")} /></Panel><Panel title="WhatsApp capability readiness" subtitle="Inferred from your connected WABA and synced Meta data"><div className="capabilityGrid">{operations.capabilities.map((capability) => <article key={capability.key}><div className="capabilityIcon"><RadioTower size={18} /></div><div><strong>{capability.name}</strong><span>{capability.detail || capability.prerequisite}</span></div><Badge kind={capability.status === "available" ? "good" : capability.status === "setup" ? "warn" : "neutral"}>{capability.status === "available" ? "Configured" : capability.status === "setup" ? "Setup needed" : "Not integrated"}</Badge></article>)}</div><MmLiteOptimizerPanel api={api} /></Panel></div>}
  </div>;
}
function segmentListSignature(list) {
  return (Array.isArray(list) ? list : []).map((item) => `${item?.id}:${item?.updatedAt || ''}:${item?.contactCount ?? ''}`).join('|');
}

function SavedSegments({ initialSegments, canManage, mutate, onOpenCampaigns, campaignsEnabled = false }) {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [segments, setSegments] = useState(() => (Array.isArray(initialSegments) ? initialSegments : []));
  const [hasMore, setHasMore] = useState(false);
  const [refresh, setRefresh] = useState(0);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState(null);
  const [listBusy, setListBusy] = useState(false);
  const initialSignature = segmentListSignature(initialSegments);

  useEffect(() => {
    // Keep local list aligned with workspace scope without waiting on a second fetch.
    if (!search && page === 1 && Array.isArray(initialSegments)) {
      setSegments(initialSegments);
    }
  }, [initialSignature, initialSegments, search, page]);

  useEffect(() => {
    let active = true;
    setListBusy(true);
    const timer = setTimeout(() => {
      api(`/api/segments?q=${encodeURIComponent(search)}&page=${page}`)
        .then((result) => {
          if (!active) return;
          setSegments(Array.isArray(result.segments) ? result.segments : []);
          setHasMore(Boolean(result.hasMore));
          setError('');
        })
        .catch((reason) => {
          if (active) setError(reason.message);
        })
        .finally(() => {
          if (active) setListBusy(false);
        });
    }, search ? 250 : 0);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [page, search, refresh]);

  const applyServerSegments = (payload) => {
    if (Array.isArray(payload?.segments)) {
      setSegments(payload.segments);
      setHasMore(false);
      return true;
    }
    return false;
  };

  const reload = async (promise, message) => {
    const ok = await mutate(
      Promise.resolve(promise).then((result) => {
        applyServerSegments(result);
        return result;
      }),
      message
    );
    if (ok) setRefresh((current) => current + 1);
    return ok;
  };

  const handleSaved = async (result) => {
    const wasEditing = Boolean(editing);
    setEditing(null);
    setSearch('');
    setPage(1);
    if (!applyServerSegments(result) && result?.segment) {
      setSegments((current) => {
        const without = current.filter((item) => item.id !== result.segment.id);
        return [result.segment, ...without];
      });
    }
    // Success toast only after the write response is applied to the list.
    const ok = await mutate(Promise.resolve(result), wasEditing ? 'Segment updated' : 'Segment saved');
    if (ok) setRefresh((current) => current + 1);
  };

  const deleteSegment = async (segment) => {
    const confirmed = window.confirm(`Delete segment “${segment.name}”? This cannot be undone.`);
    if (!confirmed) return;
    await reload(api(`/api/segments/${segment.id}`, { method: 'DELETE' }), 'Segment removed');
  };

  return (
    <div className={`segmentsLayout${canManage ? ' hasComposer' : ''}`}>
      {canManage && (
        <Panel title={editing ? 'Edit segment' : 'Create segment'} subtitle="Build filters, preview matches, then save">
          <AudienceSegmentComposer
            api={api}
            postJson={postJson}
            initialSegment={editing}
            onCancel={() => setEditing(null)}
            onSaved={handleSaved}
          />
        </Panel>
      )}
      <Panel title="Saved segments" subtitle="Dynamic audiences recalculated from current Contacts data">
        <div className="dataToolbar contactToolbar">
          <label className="searchBox">
            <Search size={17} />
            <input
              type="search"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
              placeholder="Search saved segments"
              maxLength={120}
              aria-label="Search segments"
            />
          </label>
          {campaignsEnabled && onOpenCampaigns ? (
            <button className="secondaryAction" type="button" onClick={onOpenCampaigns}>
              <Send size={16} /> Use in Broadcasts
            </button>
          ) : null}
        </div>
        {error && (
          <small className="errorLine" role="alert">
            {error}
          </small>
        )}
        <div className="segmentList" aria-busy={listBusy}>
          {segments.map((segment) => (
            <article key={segment.id} className={`segmentRow${segment.isRetargetAudience ? ' segmentRetargetCard' : ''}`}>
              <div className="segmentRowMain">
                <div className="segmentRowMeta">
                  <strong>{segment.name}</strong>
                  {segment.isRetargetAudience ? <Badge kind="neutral">Retarget</Badge> : null}
                  <Badge kind={segment.isActive ? 'good' : 'neutral'}>{segment.contactCount ?? 0} contacts</Badge>
                </div>
                <span>{segment.description || 'Dynamic audience — membership updates as contacts change'}</span>
              </div>
              {canManage && (
                <div className="segmentRowActions">
                  {!segment.isRetargetAudience && (
                    <button className="secondaryAction compactAction" type="button" title="Edit segment" onClick={() => setEditing(segment)}>
                      <Pencil size={15} /> Edit
                    </button>
                  )}
                  {segment.isRetargetAudience && (
                    <button
                      className="secondaryAction compactAction"
                      type="button"
                      title="Refresh live retarget rules"
                      onClick={() => reload(postJson(`/api/segments/${segment.id}/refresh`, {}), 'Retarget audience refreshed')}
                    >
                      <RefreshCcw size={15} /> Refresh
                    </button>
                  )}
                  <AudienceBulkTagsPanel segment={segment} api={api} onApplied={() => setRefresh((current) => current + 1)} />
                  <button className="iconButton dangerSoft" type="button" title="Delete segment" onClick={() => deleteSegment(segment)}>
                    <Trash2 size={16} />
                  </button>
                </div>
              )}
            </article>
          ))}
          {!segments.length && <EmptyState text={search ? 'No segments match your search' : 'No saved segments yet — create one to reuse in Broadcasts'} />}
        </div>
        {(page > 1 || hasMore) && (
          <nav className="pagination" aria-label="Saved segments pagination">
            <span>Page {page}</span>
            <div>
              <button className="secondaryAction" type="button" disabled={page === 1} onClick={() => setPage((current) => current - 1)}>
                Previous
              </button>
              <button className="secondaryAction" type="button" disabled={!hasMore} onClick={() => setPage((current) => current + 1)}>
                Next
              </button>
            </div>
          </nav>
        )}
      </Panel>
    </div>
  );
}
function Segments({ state, mutate, setActiveView }) {
  const canManage = isWorkspaceManager(state?.account?.role);
  const campaignsEnabled = Boolean(state?.featureFlags?.campaigns);
  return (
    <div className="screenGrid">
      <section className="actionBand automationTopbar compactAutomationTopbar">
        <div>
          <strong>Audience segments</strong>
          <span>Save consent, tag, field, and engagement filters as reusable dynamic audiences for WhatsApp Automation.</span>
        </div>
        <button className="secondaryAction" type="button" onClick={() => setActiveView?.('contacts')}>
          <UsersRound size={17} /> Contacts
        </button>
      </section>
      <SavedSegments
        initialSegments={state.audienceSegments || []}
        canManage={canManage}
        mutate={mutate}
        campaignsEnabled={campaignsEnabled}
        onOpenCampaigns={() => setActiveView?.('campaigns')}
      />
    </div>
  );
}
function Contacts({ state, mutate, actionPending = false, setActiveView }) {
  const [csvText, setCsvText] = useState("");
  const [fileName, setFileName] = useState("");
  const [search, setSearch] = useState("");
  const [permissionFilter, setPermissionFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [contacts, setContacts] = useState(state.contacts || []);
  const [pagination, setPagination] = useState(state.pagination?.contacts || { page: 1, pages: 1, total: contacts.length });
  const [loadingContacts, setLoadingContacts] = useState(false);
  const [contactsError, setContactsError] = useState(null);
  const [editContact, setEditContact] = useState(null);
  const [contactsRefreshKey, setContactsRefreshKey] = useState(0);
  const canManage = isWorkspaceManager(state?.account?.role);
  const modeParam = permissionFilter === "allowed" ? "marketable" : permissionFilter === "blocked" ? "suppressed" : "all";
  const businessId = state?.account?.business?.id || "";
  useEffect(() => {
    let active = true;
    if (!businessId) return () => { active = false; };
    const timer = setTimeout(async () => {
      setLoadingContacts(true);
      try {
        const params = new URLSearchParams({ page: String(page), pageSize: "25", mode: modeParam });
        if (search.trim()) params.set("q", search.trim());
        const result = await api(`/api/workspace/contacts?${params}`);
        if (!active) return;
        setContacts(result.contacts || []);
        setPagination(result.pagination?.contacts || { page, pages: 1, total: 0 });
        setContactsError(null);
      } catch (cause) {
        if (active) {
          setContactsError(cause || new Error('Contacts could not be loaded.'));
          setContacts([]);
        }
      } finally {
        if (active) setLoadingContacts(false);
      }
    }, search ? 300 : 0);
    return () => { active = false; clearTimeout(timer); };
  }, [page, search, modeParam, businessId, contactsRefreshKey]);
  const refreshContacts = () => setContactsRefreshKey((key) => key + 1);
  const add = (event) => { event.preventDefault(); const form = new FormData(event.currentTarget); mutate(postJson("/api/contacts", { name: form.get("name"), phone: form.get("phone"), tags: form.get("tags"), optInSource: form.get("optInSource"), consentEvidence: form.get("consentEvidence"), marketingPermission: form.get("marketingPermission") === "on" }).then(() => { refreshContacts(); }), "Contact saved"); event.currentTarget.reset(); };
  const importRows = (event) => { event.preventDefault(); if (!csvText.trim()) return; mutate(postJson("/api/contacts/import", { csv: csvText }).then((next) => { setCsvText(""); setFileName(""); refreshContacts(); return next; }), "Contacts imported"); };
  const chooseFile = async (event) => { const file = event.target.files?.[0]; if (!file) return; event.target.value = ""; if (file.size > 2 * 1024 * 1024) { mutate(Promise.reject(new Error("Choose a CSV file no larger than 2 MB."))); return; } setFileName(file.name); setCsvText(await file.text()); };
  const saveContact = (event) => { event.preventDefault(); const form = new FormData(event.currentTarget); const allowed = form.get("marketingPermission") === "allowed"; mutate(postJson(`/api/contacts/${editContact.id}`, { name: form.get("name"), phone: form.get("phone"), tags: form.get("tags"), optInSource: form.get("optInSource"), consentEvidence: form.get("consentEvidence"), marketingPermission: allowed, unsubscribed: !allowed, customAttributes: attributesFromText(form.get("customAttributes")) }, "PATCH").then((next) => { setEditContact(null); refreshContacts(); return next; }), "Contact updated"); };
  return <div className="screenGrid">
    <div className="contentGrid audienceGrid">
      {canManage && <Panel title="Add contact" subtitle="Create a permission-aware WhatsApp contact"><form className="formGrid" onSubmit={add}><Input name="name" label="Name" required /><Input name="phone" label="Phone with country code" required /><Input name="tags" label="Tags" placeholder="lead, customer" /><Input name="optInSource" label="Opt-in source" /><Input name="consentEvidence" label="Consent evidence (when allowed)" placeholder="When and how this contact opted in" /><label className="checkRow"><input name="marketingPermission" type="checkbox" /> Marketing permission recorded</label><button className={`primaryAction${actionPending ? ' isPending' : ''}`} type="submit" disabled={actionPending} aria-busy={actionPending ? 'true' : undefined}>{actionPending ? <Loader2 className="spin" size={18} aria-hidden="true" /> : <Plus size={18} />}<span>{actionPending ? 'Saving…' : 'Add contact'}</span></button></form></Panel>}
      {canManage && <Panel title="Import contacts" subtitle="CSV: name, phone, permission, tags, opt_in_source, consent_evidence"><form className="formGrid importForm" onSubmit={importRows}><label className="fileDrop"><input type="file" accept=".csv,text/csv" onChange={chooseFile} /><Upload size={22} /><strong>{fileName || "Choose CSV file"}</strong><span>{fileName ? "Ready to import" : "or paste CSV rows below"}</span></label><label>CSV rows<textarea value={csvText} onChange={(event) => setCsvText(event.target.value)} placeholder="name,phone,permission,tags,opt_in_source,consent_evidence" /></label><div className="importMeta"><span>{csvText.trim() ? `${csvText.trim().split(/\r?\n/).length} rows ready` : "No rows loaded"}</span><button className={`secondaryAction${actionPending ? ' isPending' : ''}`} type="submit" disabled={!csvText.trim() || actionPending} aria-busy={actionPending ? 'true' : undefined}>{actionPending ? <Loader2 className="spin" size={18} aria-hidden="true" /> : <Upload size={18} />}<span>{actionPending ? 'Importing…' : 'Import'}</span></button></div></form></Panel>}
    </div>
    <section className="actionBand automationTopbar compactAutomationTopbar">
      <div>
        <strong>Contacts</strong>
        <span>Import and manage people, then build reusable Segments for broadcasts.</span>
      </div>
      <button className="secondaryAction" type="button" onClick={() => setActiveView?.('segments')}><Filter size={17} /> Open Segments</button>
    </section>
    <Panel title="Contacts" subtitle={loadingContacts && contacts.length ? 'Refreshing…' : loadingContacts ? 'Loading…' : `${contacts.length} on page · ${pagination.total ?? 0} total`}><div className="dataToolbar contactToolbar"><label className="searchBox"><Search size={17} /><input value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} placeholder="Search contacts" aria-label="Search contacts" /></label><select value={permissionFilter} aria-label="Filter contacts by consent" onChange={(event) => { setPermissionFilter(event.target.value); setPage(1); }}><option value="all">All contacts</option><option value="allowed">Marketable</option><option value="blocked">Suppressed</option></select>{canManage && <a className="secondaryAction exportAction" href="/api/contacts/export"><Download size={18} /> Export CSV</a>}</div>{contactsError ? <SectionError error={contactsError} operation="contacts" onRetry={refreshContacts} onDismiss={() => setContactsError(null)} /> : null}{loadingContacts && !contacts.length ? <SkeletonTable rows={6} /> : <DataTable headers={["Name", "Phone", "Permission", "Last activity", "Actions"]}>{contacts.map((contact) => <tr key={contact.id}><td><strong>{contact.name}</strong><div className="chipRow compact">{(contact.tags || []).map((tag) => <span key={tag}>{tag}</span>)}</div></td><td>{contact.phone}</td><td><Badge kind={contact.unsubscribed ? "bad" : contact.marketingPermission ? "good" : "bad"}>{contact.unsubscribed ? "Suppressed" : contact.marketingPermission ? "Allowed" : "Blocked"}</Badge></td><td>{formatTime(contact.lastMessageAt)}</td><td className="rowActions">{canManage && <><button onClick={() => setEditContact(contact)}><Pencil size={15} /> Edit</button><button className="dangerText" onClick={() => mutate(postJson(`/api/contacts/${contact.id}`, {}, "DELETE").then(() => refreshContacts()), "Contact removed")}><Trash2 size={15} /> Remove</button></>}</td></tr>)}</DataTable>}{!contacts.length && !loadingContacts && !contactsError && <EmptyState text={search.trim() ? 'No contacts match this search' : permissionFilter !== 'all' ? 'No contacts match this filter' : 'No contacts yet'} />}{(pagination.pages > 1 || page > 1) && <nav className="pagination" aria-label="Contacts pagination"><span>Page {pagination.page} of {pagination.pages}</span><div><button className="secondaryAction" type="button" disabled={page <= 1 || loadingContacts} onClick={() => setPage((p) => p - 1)}>Previous</button><button className="secondaryAction" type="button" disabled={page >= pagination.pages || loadingContacts} onClick={() => setPage((p) => p + 1)}>Next</button></div></nav>}</Panel>
    {editContact && <div className="modalBackdrop" role="presentation" onMouseDown={() => setEditContact(null)}><section className="editModal" role="dialog" aria-modal="true" onMouseDown={(event) => event.stopPropagation()}><header><div><p className="kicker">Contact profile</p><h2>Edit contact</h2></div><button className="iconButton" type="button" onClick={() => setEditContact(null)} aria-label="Close"><X size={18} /></button></header><form className="formGrid" onSubmit={saveContact}><Input name="name" label="Name" defaultValue={editContact.name} required /><Input name="phone" label="Phone" defaultValue={editContact.phone} required /><Input name="tags" label="Tags" defaultValue={(editContact.tags || []).join(", ")} /><Input name="optInSource" label="Opt-in source" defaultValue={editContact.optInSource || ""} /><Input name="consentEvidence" label="New consent evidence (if restoring permission)" /><label>Marketing permission<select name="marketingPermission" defaultValue={editContact.marketingPermission && !editContact.unsubscribed ? "allowed" : "blocked"}><option value="allowed">Allowed</option><option value="blocked">Suppressed</option></select></label><label>Custom fields<textarea name="customAttributes" defaultValue={attributesToText(editContact.customAttributes)} placeholder={"company=Example\ninterest=Pricing"} /></label><button className="primaryAction" type="submit"><Save size={18} /> Save changes</button></form></section></div>}
  </div>;
}
function TemplateInsights({ template }) {
  const [days, setDays] = useState(30);
  const [insights, setInsights] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  if (!template.metaTemplateId) return null;
  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await api(`/api/templates/${encodeURIComponent(template.id)}/analytics?days=${days}`);
      setInsights(result);
    } catch (cause) {
      setInsights(null);
      setError(cause);
    } finally {
      setLoading(false);
    }
  };
  return <div className="templateInsights">
    <div className="templateInsightsControls">
      <label>Period<select value={days} onChange={(event) => { setDays(Number(event.target.value)); setInsights(null); }}>
        <option value={7}>7 days</option><option value={30}>30 days</option><option value={90}>90 days</option>
      </select></label>
      <button className="secondaryAction" type="button" disabled={loading} onClick={load}>
        <BarChart3 size={16} /> {loading ? "Loading" : "Meta insights"}
      </button>
    </div>
    {error ? <SectionError error={error} operation="analytics" onRetry={load} onDismiss={() => setError(null)} /> : null}
    {insights && <div className="templateInsightsMetrics">
      <div><strong>{insights.sent}</strong><span>Sent</span></div>
      <div><strong>{insights.delivered}</strong><span>Delivered</span></div>
      <div><strong>{insights.read}</strong><span>Read</span></div>
      {!insights.daysReported && <p>Meta has no data for this period.</p>}
    </div>}
  </div>;
}
function Templates({ state, mutate }) {
  const accounts = (state.whatsappOperations?.accounts || []).filter((account) => account.status === "connected" && account.token?.status && account.token.status !== "unknown" && account.token.status !== "expired");
  const [accountId, setAccountId] = useState(accounts.find((account) => account.isDefault)?.id || accounts[0]?.id || "");
  const [statusFilter, setStatusFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [syncing, setSyncing] = useState(false);
  const selectedAccount = accounts.find((account) => account.id === accountId);
  const create = (event) => {
    event.preventDefault();
    if (!selectedAccount?.id) return;
    const form = event.currentTarget;
    const values = new FormData(form);
    mutate(postJson("/api/templates", {
      accountId: selectedAccount.id,
      name: values.get("name"), category: values.get("category"), language: values.get("language"),
      headerFormat: values.get("headerFormat"), headerText: values.get("headerText"), headerMediaHandle: values.get("headerMediaHandle"),
      body: values.get("body"), footerText: values.get("footerText"), buttons: values.get("buttons"),
      advancedButtons: values.get("advancedButtons"), otpType: values.get("otpType"),
      otpButtonText: values.get("otpButtonText"), codeExpirationMinutes: values.get("codeExpirationMinutes"),
      otpPackageName: values.get("otpPackageName"), otpSignatureHash: values.get("otpSignatureHash"),
      otpAutofillText: values.get("otpAutofillText"),
      submitToMeta: true
    }).then((next) => { form.reset(); return next; }), "Template submitted");
  };
  const sync = async () => {
    if (!selectedAccount || syncing) return;
    setSyncing(true);
    try {
      await mutate(
        postJson("/api/templates/sync", { accountId }).then((result) => {
          const synced = Number(result?.synced) || 0;
          const failed = Number(result?.failed) || 0;
          if (failed > 0) {
            const names = (result.failures || []).map((item) => item.name).filter(Boolean).slice(0, 3).join(', ');
            return {
              ...result,
              _toast: `Synced ${synced} from Meta; ${failed} could not update${names ? ` (${names})` : ''}.`
            };
          }
          return { ...result, _toast: synced ? `Synced ${synced} templates from Meta` : 'No templates returned from Meta' };
        }),
        "Templates synced"
      );
    } finally {
      setSyncing(false);
    }
  };
  const accountTemplates = (state.templates || []).filter((template) => {
    if (selectedAccount?.wabaId && template.wabaId && template.wabaId !== selectedAccount.wabaId) return false;
    if (statusFilter !== "all" && template.status !== statusFilter) return false;
    if (categoryFilter !== "all" && template.category !== categoryFilter) return false;
    return true;
  });
return <div className="screenGrid templatesScreen"><section className="actionBand automationTopbar compactAutomationTopbar"><div><strong>Templates</strong><span>Create drafts, submit to Meta, or sync approval status for the selected WhatsApp account.</span></div><button className="secondaryAction" type="button" onClick={sync} disabled={!selectedAccount || syncing} aria-busy={syncing}><RefreshCcw size={18} /> {syncing ? 'Syncing…' : 'Sync from Meta'}</button></section>{!accounts.length && <p className="formError" role="alert">Connect a WhatsApp account with a valid token before creating or syncing templates.</p>}<TemplateLibraryBrowser api={api} postJson={postJson} accounts={accounts} onUsed={() => mutate(Promise.resolve({ ok: true }), 'Library template saved')} /><div className="dataToolbar contactToolbar"><label>WhatsApp account<select value={accountId} onChange={(event) => setAccountId(event.target.value)} aria-label="WhatsApp account"><option value="">Select an account</option>{accounts.map((account) => <option value={account.id} key={account.id}>{account.name ? `${account.name} (${account.wabaId})` : account.wabaId}</option>)}</select></label><label>Status<select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} aria-label="Filter by status"><option value="all">All statuses</option><option value="Approved">Approved</option><option value="Pending">Pending</option><option value="Rejected">Rejected</option><option value="Draft">Draft</option></select></label><label>Category<select value={categoryFilter} onChange={(event) => setCategoryFilter(event.target.value)} aria-label="Filter by category"><option value="all">All categories</option><option value="MARKETING">Marketing</option><option value="UTILITY">Utility</option><option value="AUTHENTICATION">Authentication</option></select></label></div><Panel title="Create WhatsApp template" subtitle="Marketing, utility, authentication, media headers, and action buttons"><form className="templateComposer fullTemplateComposer" onSubmit={create}><Input name="name" label="Template name" required /><label>Category<select name="category"><option value="MARKETING">Marketing</option><option value="UTILITY">Utility</option><option value="AUTHENTICATION">Authentication / OTP</option></select></label><Input name="language" label="Meta language code" defaultValue="en_US" pattern="[a-z]{2,3}(_[A-Z]{2})?" maxLength="9" required /><label>Header format<select name="headerFormat"><option value="NONE">No header</option><option value="TEXT">Text</option><option value="IMAGE">Image</option><option value="VIDEO">Video</option><option value="DOCUMENT">Document</option></select></label><Input name="headerText" label="Text header" maxLength="60" /><Input name="headerMediaHandle" label="Meta media handle" /><label className="templateBodyField">Body<textarea name="body" placeholder="Use variables like {{name}}" required /></label><Input name="footerText" label="Footer" maxLength="60" /><Input name="buttons" label="Quick replies" placeholder="Pricing, Book demo" /><details className="advancedTemplateFields"><summary>Advanced buttons and OTP settings</summary><label>Buttons<textarea name="advancedButtons" rows="4" placeholder={"QUICK_REPLY|Pricing\nURL|Visit website|https://example.com\nPHONE_NUMBER|Call us|+919000000000"} /></label><div className="formSplit"><label>OTP action<select name="otpType"><option value="COPY_CODE">Copy code</option><option value="ONE_TAP">One-tap autofill</option></select></label><Input name="otpButtonText" label="OTP button text" defaultValue="Copy code" maxLength="25" /><Input name="codeExpirationMinutes" label="Code expiry (minutes)" type="number" min="1" max="90" defaultValue="10" /></div><div className="formSplit"><Input name="otpPackageName" label="Android package name (one-tap)" autoComplete="off" /><Input name="otpSignatureHash" label="Android app signature hash (one-tap)" autoComplete="off" /><Input name="otpAutofillText" label="One-tap button text" maxLength="25" /></div></details><button className="primaryAction" type="submit" disabled={!selectedAccount}><MessageSquareText size={18} /> Submit to Meta</button></form></Panel><AdvancedTemplateComposer accountId={accountId} postJson={postJson} api={api} flowsEnabled={Boolean(state.featureFlags?.whatsapp_flows)} onCreated={()=>mutate(Promise.resolve({ok:true}),"Template submitted")}/><div className="cardGrid">{accountTemplates.map((template) => <article className="templateCard" key={template.id}><div className="cardHead"><div><h3>{template.name}</h3><small>{template.category} | {template.language} | {accounts.find((account) => account.wabaId === template.wabaId)?.name || template.wabaId || "Unassigned"} | {template.componentSchema?.headerFormat || "TEXT"} | content revision {template.contentRevision ?? 1}</small></div><Badge kind={template.status === "Approved" ? "good" : template.status === "Pending" ? "warn" : "bad"}>{template.status}</Badge></div>{template.headerText && <strong className="templateHeaderText">{template.headerText}</strong>}<p>{template.body}</p>{template.footerText && <small className="templateFooterText">{template.footerText}</small>}<div className="chipRow">{(template.buttons || []).map((button) => <span key={`${button.type || "button"}-${button.text}`}>{button.type && button.type !== "QUICK_REPLY" ? `${button.type}: ` : ""}{button.text}</span>)}{(template.variables || []).map((variable) => <span key={variable}>{`{{${variable}}}`}</span>)}</div><TemplateInsights template={template} />{template.rejectionReason && <small className="errorLine">{template.rejectionReason}</small>}</article>)}</div>{!accountTemplates.length && <Panel title="No templates"><EmptyState text={statusFilter !== "all" || categoryFilter !== "all" ? "No templates match these filters" : "Submit or sync a WhatsApp template to begin"} /></Panel>}</div>;
}
function AutomationFlows({ state, mutate, approvedTemplates, changePage }) {
  const flows = state.automationFlows || [];
  const teamMembers = state.teamMembers || [];
  const [editingId, setEditingId] = useState("");
  const [flowMeta, setFlowMeta] = useState({ name: "", description: "", status: "draft", triggerMode: "keywords", triggerKeywords: "" });
  const [nodes, setNodes] = useState([]);
  const [selectedNodeId, setSelectedNodeId] = useState("");
  const [connectingFrom, setConnectingFrom] = useState("");
  const [selectedTemplateDetails, setSelectedTemplateDetails] = useState({});
  const [formError, setFormError] = useState("");
  const [simulateText, setSimulateText] = useState("");
  const [simulateApiOutcome, setSimulateApiOutcome] = useState("success");
  const [simulateApiStatus, setSimulateApiStatus] = useState("200");
  const [simulateAdvancedOutcome, setSimulateAdvancedOutcome] = useState("success");
  const [simulateResult, setSimulateResult] = useState(null);
  const [editorOpen, setEditorOpen] = useState(false);
  const [flowSearch, setFlowSearch] = useState("");
  const analytics = flows.reduce((totals, flow) => ({
    active: totals.active + flow.activeSessions,
    completed: totals.completed + flow.completedSessions,
    handoff: totals.handoff + flow.handoffSessions,
    pending: totals.pending + flow.pendingJobs
  }), { active: 0, completed: 0, handoff: 0, pending: 0 });
  const selectedNode = nodes.find((node) => node.id === selectedNodeId) || null;

  const allowedCanvasNodeTypes = useMemo(() => {
    const allowed = new Set(AUTOMATION_NODE_PALETTE.map((item) => item.type));
    if (!state.featureFlags?.whatsapp_flows) ['send_native_flow'].forEach((type) => allowed.delete(type));
    if (!state.featureFlags?.webviews) ['send_webview_cta'].forEach((type) => allowed.delete(type));
    if (!state.featureFlags?.commerce) ['single_product', 'multi_product', 'order_lookup', 'set_order_status'].forEach((type) => allowed.delete(type));
    if (!state.featureFlags?.ai_agent) ['ai_route'].forEach((type) => allowed.delete(type));
    return allowed;
  }, [state.featureFlags?.whatsapp_flows, state.featureFlags?.webviews, state.featureFlags?.commerce, state.featureFlags?.ai_agent]);
  const createNode = (type = "question", position = {}) => ({
    id: `node_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    type,
    body: "",
    inputKind: ["send_native_flow", "send_webview_cta", "single_product", "multi_product", "ai_route", "end", "handoff"].includes(type) ? "none" : type === "section_list" ? "list" : "buttons",
    options: [],
    next: "",
    fallback: "",
    captureAs: "",
    templateId: "",
    delayMinutes: 0,
    assignedUserId: "",
    allowedDestinations: [],
    statusBranches: [],
    productSections: [],
    canvasX: Number.isFinite(position.canvasX) ? position.canvasX : undefined,
    canvasY: Number.isFinite(position.canvasY) ? position.canvasY : undefined
  });
  const reset = () => { setEditingId(""); setFlowMeta({ name: "", description: "", status: "draft", triggerMode: "keywords", triggerKeywords: "" }); setNodes([]); setSelectedNodeId(""); setConnectingFrom(""); setFormError(""); setEditorOpen(false); setSimulateResult(null); };
  const startNewWorkflow = () => {
    setEditingId("");
    setFlowMeta({ name: "", description: "", status: "draft", triggerMode: "keywords", triggerKeywords: "" });
    setNodes([]);
    setSelectedNodeId("");
    setConnectingFrom("");
    setFormError("");
    setSimulateResult(null);
    setEditorOpen(true);
  };
  const updateMeta = (key, value) => setFlowMeta((current) => ({ ...current, [key]: value }));
  const updateNode = (nodeId, key, value) => setNodes((current) => current.map((node) => node.id === nodeId ? { ...node, [key]: value } : node));
  const addNode = (type = "question", position = {}) => {
    const nextType = allowedCanvasNodeTypes.has(type) ? type : 'question';
    const node = createNode(nextType, position);
    setNodes((current) => [...current, node]);
    setSelectedNodeId(node.id);
    setEditorOpen(true);
  };
  const removeNode = (nodeId) => {
    setNodes((current) => current.filter((node) => node.id !== nodeId).map((node) => ({
      ...node,
      next: node.next === nodeId ? "" : node.next,
      falseNext: node.falseNext === nodeId ? "" : node.falseNext,
      errorNext: node.errorNext === nodeId ? "" : node.errorNext,
      timeoutNext: node.timeoutNext === nodeId ? "" : node.timeoutNext,
      options: (node.options || []).map((option) => ({ ...option, next: option.next === nodeId ? "" : option.next })),
      allowedDestinations: (node.allowedDestinations || []).filter((id) => id !== nodeId)
    })));
    setSelectedNodeId((current) => current === nodeId ? "" : current);
    setConnectingFrom((current) => current === nodeId ? "" : current);
  };
  const connectNodes = (fromId, toId) => {
    updateNode(fromId, "next", toId);
    setConnectingFrom("");
    setSelectedNodeId(fromId);
  };
  const addOption = (nodeId) => setNodes((current) => current.map((node) => node.id === nodeId ? { ...node, options: [...node.options, { id: `option_${node.options.length + 1}`, label: "", description: "", match: "", next: "" }] } : node));
  const updateOption = (nodeId, index, key, value) => setNodes((current) => current.map((node) => node.id === nodeId ? { ...node, options: node.options.map((option, optionIndex) => optionIndex === index ? { ...option, [key]: value } : option) } : node));
  const removeOption = (nodeId, index) => setNodes((current) => current.map((node) => node.id === nodeId ? { ...node, options: node.options.filter((_, optionIndex) => optionIndex !== index) } : node));

  const loadFlow = (flow) => {
    setEditingId(flow.id);
    setFlowMeta({ name: flow.name, description: flow.description || "", status: flow.status || "draft", triggerMode: flow.triggerMode || "keywords", triggerKeywords: (flow.triggerKeywords || []).join(", ") });
    const loaded = (flow.definition?.nodes || []).map((node) => ({
      id: node.id,
      type: node.type || "question",
      body: node.body || "",
      inputKind: node.inputKind || "text",
      options: (node.options || []).map((option) => ({ ...option, match: (option.match || []).join(", ") })),
      next: node.next || "",
      fallback: node.fallback || "",
      captureAs: node.captureAs || "",
      buttonText: node.buttonText || "",
      sectionTitle: node.sectionTitle || "",
      templateId: node.templateId || "",
      templateValues: node.templateValues || {},
      templateParameters: node.templateParameters || {},
      delayMinutes: node.delayMinutes || 0,
      assignedUserId: node.assignedUserId || "",
      canvasX: node.canvasX,
      canvasY: node.canvasY,
      errorNext:node.errorNext||"",falseNext:node.falseNext||"",timeoutNext:node.timeoutNext||"",statusBranches:node.statusBranches||[],attribute:node.attribute||"",operator:node.operator||"equals",compareValue:node.compareValue??"",valueSource:node.valueSource||{kind:'context',key:''},connectionId:node.connectionId||"",requestFields:node.requestFields||[],responseMapping:node.responseMapping||[],orderIdSource:node.orderIdSource||{kind:'context',key:''},orderStatus:node.orderStatus||"processing",model:node.model||"",prompt:node.prompt||"",allowedDestinations:node.allowedDestinations||[],catalogId:node.catalogId||"",retailerId:node.retailerId||"",productSections:node.productSections||[],nativeFlowId:node.nativeFlowId||"",ctaLabel:node.ctaLabel||"Open",expiresHours:node.expiresHours||24,webviewId:node.webviewId||"",waitForCompletion:node.waitForCompletion===true
    }));
    setNodes(loaded);
    setSelectedNodeId(flow.definition?.startNodeId || loaded[0]?.id || "");
    setConnectingFrom("");
    setFormError("");
    setEditorOpen(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const duplicateFlow = (flow) => {
    loadFlow(flow);
    setEditingId("");
    setFlowMeta((current) => ({ ...current, name: `${flow.name} copy`, status: "draft" }));
  };

  const buildDefinition = () => {
    const cleanNodes = nodes.map((node) => ({
      id: node.id.trim(),
      type: node.type,
      body: node.body.trim(),
      inputKind: node.inputKind,
      options: node.options.map((option) => ({
        id: option.id.trim(),
        label: option.label.trim(),
        description: option.description.trim(),
        section: String(option.section || "").trim(),
        match: String(option.match || "").split(/[,\n]/).map((item) => item.trim()).filter(Boolean),
        next: option.next
      })).filter((option) => option.id && option.label),
      next: node.next,
      fallback: node.fallback.trim(),
      captureAs: node.captureAs.trim(),
      buttonText: String(node.buttonText || "").trim(),
      sectionTitle: String(node.sectionTitle || "").trim(),
      templateId: node.templateId,
      templateValues: node.templateValues || {},
      templateParameters: node.templateParameters || {},
      delayMinutes: Math.max(0, Number(node.delayMinutes) || 0),
      assignedUserId: node.assignedUserId,
      canvasX: Number.isFinite(Number(node.canvasX)) ? Number(node.canvasX) : undefined,
      canvasY: Number.isFinite(Number(node.canvasY)) ? Number(node.canvasY) : undefined,
      errorNext:node.errorNext||"",falseNext:node.falseNext||"",timeoutNext:node.timeoutNext||"",statusBranches:node.statusBranches||[],attribute:node.attribute||"",operator:node.operator||"equals",compareValue:node.compareValue??"",valueSource:node.valueSource||{kind:'context',key:''},connectionId:node.connectionId||"",requestFields:node.requestFields||[],responseMapping:node.responseMapping||[],orderIdSource:node.orderIdSource||{kind:'context',key:''},orderStatus:node.orderStatus||"processing",model:node.model||"",prompt:node.prompt||"",allowedDestinations:node.allowedDestinations||[],catalogId:node.catalogId||"",retailerId:node.retailerId||"",productSections:node.productSections||[],nativeFlowId:node.nativeFlowId||"",ctaLabel:node.ctaLabel||"Open",expiresHours:Number(node.expiresHours)||24,webviewId:node.webviewId||"",waitForCompletion:node.waitForCompletion===true
    })).filter((node) => node.id);
    return { startNodeId: cleanNodes[0]?.id || "", nodes: cleanNodes };
  };

  const submit = async (event) => {
    event.preventDefault();
    setFormError("");
    const definition = buildDefinition();
    if (!definition.nodes.length) { setFormError("Add at least one node before saving."); return; }
    if (["keywords", "regex"].includes(flowMeta.triggerMode) && !flowMeta.triggerKeywords.trim()) { setFormError("Add triggers or choose another trigger mode."); return; }
    if (flowMeta.status === 'active') {
      const blocked = gatedNodeTypesBlocked(definition.nodes);
      if (blocked) { setFormError(blocked); return; }
    }
    const wasEditing = Boolean(editingId);
    const saved = await mutate(postJson("/api/automation/flows", {
      id: editingId,
      name: flowMeta.name,
      description: flowMeta.description,
      status: flowMeta.status,
      triggerMode: flowMeta.triggerMode,
      triggerKeywords: flowMeta.triggerKeywords.split(/[,\n]/).map((item) => item.trim()).filter(Boolean),
      definition
    }).then((next) => { reset(); return next; }), editingId ? "Automation flow updated" : "Automation flow saved");
    if (saved && !wasEditing) await changePage("automation", 1);
  };

  const gatedNodeTypesBlocked = (definitionNodes = []) => {
    const types = new Set((definitionNodes || []).map((item) => item.type));
    if (types.has('send_native_flow') && !state.featureFlags?.whatsapp_flows) return 'This flow uses WhatsApp Flows, which are not on your plan.';
    if (types.has('send_webview_cta') && !state.featureFlags?.webviews) return 'This flow uses hosted pages, which are not on your plan.';
    if ((types.has('single_product') || types.has('multi_product') || types.has('order_lookup') || types.has('set_order_status')) && !state.featureFlags?.commerce) return 'This flow uses commerce features, which are not on your plan.';
    if (types.has('ai_route') && !state.featureFlags?.ai_agent) return 'This flow uses AI routing, which is not on your plan.';
    return '';
  };
  const updateStatus = (flow, status) => {
    if (status === 'active') {
      const blocked = gatedNodeTypesBlocked(flow.definition?.nodes || flow.nodes);
      if (blocked) { mutate(Promise.reject(new Error(blocked))); return; }
    }
    mutate(postJson(`/api/automation/flows/${flow.id}`, { status }, "PATCH"), status === "active" ? "Flow activated" : "Flow paused");
  };
  const archive = (flow) => mutate(postJson(`/api/automation/flows/${flow.id}`, {}, "DELETE"), "Flow archived");
  const process = () => mutate(postJson("/api/automation/process", { limit: 25 }), "Automation queue processed");
  const node = selectedNode;
  const selectedGatedWarning = gatedNodeTypesBlocked(nodes);

  const flowLimit = state?.subscription?.limits?.automationFlows;
  const flowUsage = state?.subscription?.usage?.automationFlows ?? flows.length;
  const filteredFlows = flows.filter((flow) => {
    const q = flowSearch.trim().toLowerCase();
    if (!q) return true;
    return [flow.name, flow.description, flow.status, flow.triggerMode, ...(flow.triggerKeywords || [])].join(" ").toLowerCase().includes(q);
  });
  const dirty = editorOpen && (Boolean(flowMeta.name.trim()) || nodes.length > 0);

  const applyGeneratedFlow = (flow) => {
    const generatedNodes = (flow?.nodes || []).map((node, index) => ({
      id: node.id || `n${index + 1}`,
      type: node.type || 'message',
      body: node.body || '',
      inputKind: node.inputKind || (node.type === 'question' ? 'buttons' : 'none'),
      options: (node.options || []).map((option) => ({
        id: option.id,
        label: option.label || '',
        description: '',
        section: '',
        match: '',
        next: option.next || ''
      })),
      next: node.next || '',
      fallback: '',
      captureAs: '',
      buttonText: '',
      sectionTitle: '',
      templateId: '',
      templateValues: {},
      templateParameters: {},
      delayMinutes: 0,
      assignedUserId: '',
      canvasX: node.canvasX,
      canvasY: node.canvasY,
      errorNext: '',
      falseNext: '',
      timeoutNext: '',
      statusBranches: [],
      attribute: '',
      operator: 'equals',
      compareValue: '',
      valueSource: { kind: 'context', key: '' },
      connectionId: '',
      requestFields: [],
      responseMapping: [],
      orderIdSource: { kind: 'context', key: '' },
      orderStatus: 'processing',
      model: '',
      prompt: '',
      allowedDestinations: [],
      catalogId: '',
      retailerId: '',
      productSections: [],
      nativeFlowId: '',
      ctaLabel: 'Open',
      expiresHours: 24,
      webviewId: '',
      waitForCompletion: false
    }));
    setEditingId('');
    setFlowMeta({
      name: flow?.name || 'AI generated workflow',
      description: flow?.description || '',
      status: 'draft',
      triggerMode: flow?.triggerMode || 'keywords',
      triggerKeywords: Array.isArray(flow?.triggerKeywords) ? flow.triggerKeywords.join(', ') : ''
    });
    setNodes(generatedNodes);
    setSelectedNodeId(generatedNodes[0]?.id || '');
    setConnectingFrom('');
    setFormError('');
    setEditorOpen(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (!editorOpen) {
    return <div className="screenGrid automationScreen automationWorkspace automationListView">
      <section className="actionBand automationTopbar compactAutomationTopbar">
        <div>
          <strong>Automation workflows</strong>
          <span>{flowLimit != null ? `${flowUsage} / ${flowLimit} on this plan` : `${flows.length} saved`} · {analytics.active} active sessions · {analytics.pending} pending</span>
        </div>
        <div className="actionCluster">
          <button className="primaryAction" type="button" onClick={startNewWorkflow}><Plus size={16} /> New workflow</button>
          <details className="techDetails automationOpsMenu">
            <summary>Ops</summary>
            <button className="secondaryAction" type="button" onClick={process}><RefreshCcw size={16} /> Run pending steps</button>
            <AutomationLiveOpsPanel api={api} />
          </details>
        </div>
      </section>
      <Panel title="AI chatbot flow generator" subtitle="Describe a bot — get a drag-and-drop draft you can edit on the canvas">
        <AutomationAiGenerator postJson={postJson} onGenerated={applyGeneratedFlow} />
      </Panel>
      <label className="searchBox automationFlowSearch"><Search size={16} /><input value={flowSearch} onChange={(event) => setFlowSearch(event.target.value)} placeholder="Search workflows" /></label>
      <div className="flowCardGrid" aria-label="Saved workflows">
        {filteredFlows.map((flow) => <article className="templateCard flowCard" key={flow.id}>
          <div className="cardHead"><div><h3>{flow.name}</h3><p>{flow.description || "No description"}</p></div><Badge kind={flow.status === "active" ? "good" : flow.status === "paused" ? "warn" : "neutral"}>{flow.status}</Badge></div>
          <div className="chipRow">{(flow.triggerKeywords || []).map((keyword) => <span key={keyword}>{keyword}</span>)}{!(flow.triggerKeywords || []).length && <span>{flow.triggerMode}</span>}</div>
          <small className="fieldHint">{flow.activeSessions || 0} active · {flow.pendingJobs || 0} pending · {flow.completedSessions || 0} completed{flow.lastActivityAt ? ` · last ${formatTime(flow.lastActivityAt)}` : ""}</small>
          <div className="flowActions">
            <button className="secondaryAction" type="button" onClick={() => loadFlow(flow)}>Edit</button>
            <button className="secondaryAction" type="button" onClick={() => duplicateFlow(flow)}>Duplicate</button>
            <button className="secondaryAction" type="button" onClick={() => updateStatus(flow, flow.status === "active" ? "paused" : "active")}>{flow.status === "active" ? "Pause" : "Activate"}</button>
            <button className="secondaryAction dangerSoft" type="button" onClick={() => { if (window.confirm(`Archive "${flow.name}"? Active sessions will stop matching this flow.`)) archive(flow); }}><Trash2 size={16} /> Archive</button>
          </div>
        </article>)}
        {!flows.length && <Panel title="No workflows yet"><EmptyState text="Create a workflow, connect nodes on the canvas, save as draft, then activate when ready." /><button className="primaryAction" type="button" onClick={startNewWorkflow}><Plus size={16} /> New workflow</button></Panel>}
        {flows.length > 0 && !filteredFlows.length && <Panel title="No matches"><EmptyState text="No workflows match this search." /></Panel>}
      </div>
      <details className="techDetails saasAdvancedBlock"><summary>API connections</summary><AutomationConnections api={api} postJson={postJson} role={state?.account?.role}/></details>
    </div>;
  }

  return <div className="screenGrid automationScreen automationWorkspace automationEditorView">
    <section className="actionBand automationTopbar compactAutomationTopbar">
      <div>
        <strong>{editingId ? (flowMeta.name || "Edit workflow") : "New workflow"}</strong>
        <span>{dirty ? "Unsaved changes" : "Draft until you save"} · {flowMeta.status}</span>
      </div>
      <div className="actionCluster">
        <button className="secondaryAction" type="button" onClick={() => { if (dirty && !window.confirm("Discard unsaved workflow changes and return to the list?")) return; reset(); }}>Back to list</button>
        <button className="secondaryAction" type="button" onClick={() => addNode("question")}><Plus size={16} /> Add node</button>
        <details className="techDetails automationOpsMenu">
          <summary>Ops</summary>
          <button className="secondaryAction" type="button" onClick={process}><RefreshCcw size={16} /> Run pending steps</button>
          <span className="fieldHint">Sessions: {analytics.active} active · {analytics.pending} pending · {analytics.completed} completed</span>
          <AutomationLiveOpsPanel api={api} />
        </details>
      </div>
    </section>

    <form className="visualFlowShell visualFlowShellCanvas automationEditorShell" onSubmit={submit}>
      <AutomationFlowCanvas
        nodes={nodes}
        startNodeId={nodes[0]?.id || ""}
        selectedId={selectedNodeId}
        onSelect={setSelectedNodeId}
        onNodesChange={setNodes}
        onAddNode={addNode}
        onRemoveNode={removeNode}
        onConnect={connectNodes}
        connectingFrom={connectingFrom}
        onStartConnect={setConnectingFrom}
        onCancelConnect={() => setConnectingFrom("")}
        allowedNodeTypes={allowedCanvasNodeTypes}
      />

      <div className="automationInspector">
      <details className="techDetails saasAdvancedBlock"><summary>Regenerate with AI</summary><AutomationAiGenerator postJson={postJson} onGenerated={applyGeneratedFlow} /></details>
      <Panel title="Workflow" subtitle="Name, trigger, and publish state">
        <div className="formGrid automationForm">
          <Input label="Flow name" value={flowMeta.name} onChange={(event) => updateMeta("name", event.target.value)} placeholder="Flow name" required />
          <label>Description<textarea rows="2" value={flowMeta.description} onChange={(event) => updateMeta("description", event.target.value)} placeholder="Optional internal note"></textarea></label>
          <div className="formSplit"><label>Status<select value={flowMeta.status} onChange={(event) => updateMeta("status", event.target.value)}><option value="draft">Draft</option><option value="active">Active</option><option value="paused">Paused</option></select></label><label>Trigger mode<select value={flowMeta.triggerMode} onChange={(event) => updateMeta("triggerMode", event.target.value)}><option value="keywords">Keywords</option><option value="regex">Safe regex</option><option value="any_inbound">Any inbound message</option><option value="manual">Manual only</option></select></label></div>
          <label>{flowMeta.triggerMode === "regex" ? "Regex triggers" : "Trigger keywords"}<textarea rows="3" maxLength="4000" value={flowMeta.triggerKeywords} onChange={(event) => updateMeta("triggerKeywords", event.target.value)} placeholder="Comma or line separated triggers"></textarea></label>
          {formError && <div className="formError" role="alert">{formError}</div>}
          {selectedGatedWarning && <div className="formError" role="alert">{selectedGatedWarning}</div>}
          <details className="techDetails"><summary>Simulate path</summary>
            <div className="formSplit"><label>Sample reply<input value={simulateText} onChange={(event) => setSimulateText(event.target.value)} placeholder="Text a customer might send" /></label><label>API outcome<select value={simulateApiOutcome} onChange={(event) => setSimulateApiOutcome(event.target.value)}><option value="success">Success</option><option value="timeout">Timeout</option><option value="error">Error</option></select></label></div>
            <div className="formSplit"><label>API status<input value={simulateApiStatus} onChange={(event) => setSimulateApiStatus(event.target.value)} placeholder="200 or 4xx" /></label><label>Advanced node outcome<select value={simulateAdvancedOutcome} onChange={(event) => setSimulateAdvancedOutcome(event.target.value)}><option value="success">Success</option><option value="error">Error</option></select></label></div>
            <button className="secondaryAction" type="button" onClick={async () => { setFormError(""); try { setSimulateResult(await postJson("/api/automation/simulate", { definition: buildDefinition(), text: simulateText, apiOutcome: simulateApiOutcome, apiStatus: simulateApiStatus, advancedOutcome: simulateAdvancedOutcome })); } catch (error) { setFormError(error.message); setSimulateResult(null); } }}>Run simulation</button>
            {simulateResult && <ol className="simulateTrail">{simulateResult.steps.map((step) => <li key={step.nodeId}><strong>{step.type}</strong> {step.body || step.detail || ""}</li>)}</ol>}
          </details>
          <button className="primaryAction" type="submit" disabled={!flowMeta.name.trim() || !nodes.length}><Bot size={16} /> <span>{editingId ? "Save changes" : "Save draft"}</span></button>
          {!flowMeta.name.trim() || !nodes.length ? <small className="fieldHint">Add a name and at least one node before saving.</small> : null}
        </div>
      </Panel>

      {node ? <Panel title="Node" subtitle={node.type}>
        <div className="nodeFields">
          <label>Node ID<input value={node.id} onChange={(event) => { const nextId = event.target.value; setNodes((current) => current.map((item) => item.id === node.id ? { ...item, id: nextId } : item)); setSelectedNodeId(nextId); }} /></label>
          <label>Type<select value={node.type} onChange={(event) => { const value = event.target.value; setNodes((current) => current.map((item) => item.id === node.id ? { ...item, type: value, ...(value === "section_list" ? { inputKind: "list" } : {}), ...(["send_native_flow", "send_webview_cta", "single_product", "multi_product", "ai_route"].includes(value) ? { inputKind: "none" } : {}) } : item)); }}><option value="question">Question</option><option value="message">Message</option><option value="template">Template follow-up</option>{state.featureFlags?.whatsapp_flows && <option value="send_native_flow">Send native WhatsApp Flow</option>}{state.featureFlags?.webviews && <option value="send_webview_cta">Send hosted page CTA</option>}<option value="section_list">Section list</option>{state.featureFlags?.commerce && <option value="single_product">Single product</option>}{state.featureFlags?.commerce && <option value="multi_product">Multi-product list</option>}{state.featureFlags?.ai_agent && <option value="ai_route">AI route</option>}<option value="handoff">Human handoff</option><option value="end">End</option><option value="attribute_condition">Contact condition</option><option value="set_contact_attribute">Set contact field</option><option value="api_request">API request</option>{state.featureFlags?.commerce && <option value="order_lookup">Order lookup</option>}{state.featureFlags?.commerce && <option value="set_order_status">Update order status</option>}</select></label>
          <label>Input<select value={node.type === "section_list" ? "list" : node.inputKind} disabled={node.type === "section_list"} onChange={(event) => updateNode(node.id, "inputKind", event.target.value)}><option value="buttons">Buttons</option><option value="list">List</option><option value="text">Free text</option><option value="none">No input</option></select></label>
          {node.type === "section_list" && <div className="nodeFields"><label>List button text<input maxLength={20} value={node.buttonText || ""} onChange={(event) => updateNode(node.id, "buttonText", event.target.value)} placeholder="Choose" /></label><label>Section title<input maxLength={24} value={node.sectionTitle || ""} onChange={(event) => updateNode(node.id, "sectionTitle", event.target.value)} placeholder="Options" /></label></div>}
          <label>Next node<select value={node.next} onChange={(event) => updateNode(node.id, "next", event.target.value)}><option value="">None</option>{nodes.filter((item) => item.id !== node.id).map((item) => <option key={item.id} value={item.id}>{item.id}</option>)}</select></label>
          <label className="checkRow"><input type="checkbox" checked={nodes[0]?.id === node.id} onChange={() => setNodes((current) => { const index = current.findIndex((item) => item.id === node.id); if (index <= 0) return current; const next = [...current]; const [moved] = next.splice(index, 1); next.unshift(moved); return next; })} /> Mark as start node</label>
        </div>
        <AutomationAdvancedNodeFields node={node} nodes={nodes} update={(key,value)=>updateNode(node.id,key,value)} api={api}/>
        {node.type === "template" && <div className="nodeFields"><label>Approved template<ApprovedTemplatePicker api={api} initialTemplates={approvedTemplates} value={node.templateId} onChange={value => updateNode(node.id, "templateId", value)} onTemplate={template => setSelectedTemplateDetails(current => current[node.id]?.id === template?.id ? current : { ...current, [node.id]: template })} /></label><label>Delay minutes<input type="number" min="0" value={node.delayMinutes} onChange={(event) => updateNode(node.id, "delayMinutes", event.target.value)} /></label></div>}
        {node.type === "template" && <><div className="nodeFields">{(selectedTemplateDetails[node.id]?.id === node.templateId ? selectedTemplateDetails[node.id] : approvedTemplates.find(template=>template.id===node.templateId))?.variables?.map(key=><label key={key}>Variable {key}<input required value={node.templateValues?.[key]||""} onChange={event=>updateNode(node.id,"templateValues",{...(node.templateValues||{}),[key]:event.target.value})}/></label>)}</div><TemplateParameterFields template={selectedTemplateDetails[node.id]?.id === node.templateId ? selectedTemplateDetails[node.id] : approvedTemplates.find(template=>template.id===node.templateId)} value={node.templateParameters||{}} onChange={value=>updateNode(node.id,"templateParameters",value)}/></>}
        {node.type === "send_native_flow" && <div className="nodeFields"><label>Published Flow ID<input required value={node.nativeFlowId || ""} onChange={(event) => updateNode(node.id, "nativeFlowId", event.target.value)} placeholder="waf_…" /></label><label>CTA label<input maxLength={20} value={node.ctaLabel || "Open"} onChange={(event) => updateNode(node.id, "ctaLabel", event.target.value)} /></label><label>Expires (hours)<input type="number" min="1" max="168" value={node.expiresHours || 24} onChange={(event) => updateNode(node.id, "expiresHours", event.target.value)} /></label><label>Resume node<select value={node.next || ""} onChange={(event) => updateNode(node.id, "next", event.target.value)}><option value="">End after submission</option>{nodes.filter((item) => item.id !== node.id).map((item) => <option key={item.id} value={item.id}>{item.id}</option>)}</select></label></div>}
        {node.type === "send_webview_cta" && <div className="nodeFields"><label>Hosted page ID<input required value={node.webviewId || ""} onChange={(event) => updateNode(node.id, "webviewId", event.target.value)} placeholder="wv_…" /></label><label className="checkRow"><input type="checkbox" checked={node.waitForCompletion === true} onChange={(event) => updateNode(node.id, "waitForCompletion", event.target.checked)} /> Wait for transactional completion</label><label>Next node<select value={node.next || ""} onChange={(event) => updateNode(node.id, "next", event.target.value)}><option value="">Stop</option>{nodes.filter((item) => item.id !== node.id).map((item) => <option key={item.id} value={item.id}>{item.id}</option>)}</select></label></div>}
        {node.type === "handoff" && <label>Assign to<select value={node.assignedUserId} onChange={(event) => updateNode(node.id, "assignedUserId", event.target.value)}><option value="">Keep unassigned</option>{teamMembers.map((member) => <option key={member.id} value={member.id}>{member.name || member.email}</option>)}</select></label>}
        <label>Message<textarea rows="4" value={node.body} onChange={(event) => updateNode(node.id, "body", event.target.value)} placeholder="Message body. Use variables like {{name}} or captured values."></textarea></label>
        <div className="nodeFields"><label>Fallback<textarea rows="2" value={node.fallback} onChange={(event) => updateNode(node.id, "fallback", event.target.value)} placeholder="Shown when reply does not match"></textarea></label><label>Capture as<input value={node.captureAs} onChange={(event) => updateNode(node.id, "captureAs", event.target.value)} placeholder="Variable name" /></label></div>
        {(node.inputKind === "buttons" || node.inputKind === "list" || node.type === "section_list") && <div className="optionEditor"><div className="optionHead"><strong>{node.type === "section_list" ? "Section rows" : "Options"}</strong><button className="secondaryAction" type="button" onClick={() => addOption(node.id)} disabled={node.options.length >= (node.inputKind === "buttons" && node.type !== "section_list" ? 3 : 10)}><Plus size={16} /> Add option</button></div>{node.options.map((option, optionIndex) => <div className="optionRow" key={`${node.id}-${optionIndex}`}>{node.type === "section_list"&&<input value={option.section||""} maxLength="24" onChange={(event) => updateOption(node.id, optionIndex, "section", event.target.value)} placeholder="section" />}<input value={option.id} onChange={(event) => updateOption(node.id, optionIndex, "id", event.target.value)} placeholder="id" /><input value={option.label} onChange={(event) => updateOption(node.id, optionIndex, "label", event.target.value)} placeholder="label" /><input value={option.match} onChange={(event) => updateOption(node.id, optionIndex, "match", event.target.value)} placeholder="match terms" /><select value={option.next} onChange={(event) => updateOption(node.id, optionIndex, "next", event.target.value)}><option value="">Next</option>{nodes.filter((item) => item.id !== node.id).map((item) => <option key={item.id} value={item.id}>{item.id}</option>)}</select><button className="iconButton dangerSoft" type="button" onClick={() => removeOption(node.id, optionIndex)}><Trash2 size={15} /></button></div>)}</div>}
      </Panel> : <Panel title="Node" subtitle="Select a node on the canvas"><EmptyState text="Click a node to configure it here." /></Panel>}
      </div>
    </form>
  </div>;
}
function Campaigns({ state, approvedTemplates, marketableContacts, mutate, setActiveView, campaignRetarget, setCampaignRetarget, actionPending = false }) {
  const phones = (state.whatsappOperations?.phoneNumbers || []).filter((phone) => state.whatsappOperations?.accounts?.some((account) => account.id === phone.accountId && account.status === "connected" && account.token?.status && account.token.status !== "unknown" && account.token.status !== "expired"));
  const [phoneNumberId, setPhoneNumberId] = useState(phones.find((phone) => phone.isDefault)?.phoneNumberId || phones[0]?.phoneNumberId || "");
  const selectedPhone = phones.find((phone) => phone.phoneNumberId === phoneNumberId);
  const selectedAccount = state.whatsappOperations?.accounts?.find((account) => account.id === selectedPhone?.accountId);
  const availableTemplates = approvedTemplates.filter((item) => item.wabaId === selectedAccount?.wabaId || (!item.wabaId && selectedAccount?.wabaId === state?.setup?.wabaId));
  const activeFlows = (state.automationFlows || []).filter((flow) => flow.status === "active");
  const segments = (state.audienceSegments || []).filter((segment) => segment.isActive);
  const [templateId, setTemplateId] = useState(availableTemplates[0]?.id || "");
  const [selectedTemplate, setSelectedTemplate] = useState(null);
  const [deliveryMethod, setDeliveryMethod] = useState('cloud_api');
  const [templateParameters, setTemplateParameters] = useState({});
  const [policyFloor, setPolicyFloor] = useState(0);
  const [policyRequiresApproval, setPolicyRequiresApproval] = useState(false);
  useEffect(() => { setTemplateParameters({}); }, [templateId]);
  useEffect(() => {
    let active = true;
    api('/api/campaigns/policy').then((policy) => {
      if (!active || !policy) return;
      setPolicyFloor(Number(policy.minMarketingIntervalHours) || 0);
      setPolicyRequiresApproval(Boolean(policy.approvalRequired));
    }).catch(() => {});
    return () => { active = false; };
  }, [state?.account?.business?.id]);
  const [automationFlowId, setAutomationFlowId] = useState("");
  const [segmentId, setSegmentId] = useState(campaignRetarget?.segmentId || "");
  const [selectedSegment, setSelectedSegment] = useState(null);
  useEffect(() => {
    if (!campaignRetarget?.segmentId) return;
    setSegmentId(campaignRetarget.segmentId);
    const match = segments.find((item) => item.id === campaignRetarget.segmentId);
    if (match) setSelectedSegment(match);
  }, [campaignRetarget?.segmentId, segments]);
  const [variables, setVariables] = useState({});
  const [recipientSearch, setRecipientSearch] = useState("");
  const [selectedContactIds, setSelectedContactIds] = useState([]);
  const filteredRecipients = marketableContacts.filter((contact) => [contact.name, contact.phone, ...(contact.tags || [])].join(" ").toLowerCase().includes(recipientSearch.toLowerCase()));
  useEffect(() => { if (!templateId && availableTemplates[0]?.id) setTemplateId(availableTemplates[0].id); }, [availableTemplates, templateId]);
  const template = selectedTemplate?.id === templateId ? selectedTemplate : approvedTemplates.find((item) => item.id === templateId);
  const segmentsEnabled = Boolean(state.featureFlags?.segments);
  const automationEnabled = Boolean(state.featureFlags?.automation);
  const marketingMessagesEnabled = Boolean(state.featureFlags?.marketing_messages);
  const marketingMessagesReady = selectedAccount?.marketingMessagesStatus === 'ONBOARDED' && marketingMessagesEnabled;
  useEffect(() => {
    if (!marketingMessagesReady && deliveryMethod === 'marketing_messages_api') setDeliveryMethod('cloud_api');
  }, [marketingMessagesReady, deliveryMethod]);
  useEffect(() => { if (!segmentsEnabled) { setSegmentId(''); setSelectedSegment(null); } }, [segmentsEnabled]);
  useEffect(() => { if (!automationEnabled) setAutomationFlowId(''); }, [automationEnabled]);
  const templateMatchesSender = Boolean(template && selectedAccount && (template.wabaId === selectedAccount.wabaId || (!template.wabaId && selectedAccount.wabaId === state?.setup?.wabaId)));
  const segment = segmentsEnabled ? (selectedSegment || segments.find((item) => item.id === segmentId)) : null;
  const editableVariables = (template?.variables || []).filter((variable) => variable !== "name");
  const previewContact = marketableContacts.find((contact) => selectedContactIds.includes(contact.id)) || marketableContacts[0] || null;
  const previewValues = { ...variables, ...templateParameters };
  const previewBody = template ? renderPreview(template.body, previewContact, previewValues) : "Select an approved template first.";
  const previewHeader = template?.headerText ? renderPreview(template.headerText, previewContact, previewValues) : "";
  const toggleContact = (contactId) => setSelectedContactIds((current) => current.includes(contactId) ? current.filter((id) => id !== contactId) : [...current, contactId]);
  const [submitting, setSubmitting] = useState(false);
  const submit = async (event) => {
    event.preventDefault();
    if (submitting || actionPending) return;
    const form = new FormData(event.currentTarget);
    const safeSegmentId = segmentsEnabled ? segmentId : '';
    const safeAutomationFlowId = automationEnabled ? automationFlowId : '';
    const safeDeliveryMethod = marketingMessagesReady ? deliveryMethod : 'cloud_api';
    setSubmitting(true);
    try {
      const created = await postJson("/api/campaigns", { name: form.get("name"), phoneNumberId, templateId, deliveryMethod: safeDeliveryMethod, parameters: templateParameters, automationFlowId: safeAutomationFlowId, segmentId: safeSegmentId, variables, contactIds: selectedContactIds, scheduledAt: form.get("scheduledAt") ? new Date(form.get("scheduledAt")).toISOString() : "", timezone: Intl.DateTimeFormat().resolvedOptions().timeZone, frequencyHours: form.get('frequencyHours'), recurringIntervalDays: form.get('recurringIntervalDays') || 0, requireApproval: form.get('requireApproval')==='on' || policyRequiresApproval, dynamicAudience: Boolean(safeSegmentId), retargetSourceCampaignId: campaignRetarget?.sourceCampaignId || "" });
      await mutate(postJson("/api/campaigns/process", { limit: 25 }), created.approvalStatus==='pending' ? 'Campaign awaiting owner review' : "Campaign queued");
      setCampaignRetarget?.(null);
      setActiveView("results");
    } catch (error) { mutate(Promise.reject(error)); }
    finally { setSubmitting(false); }
  };
  const targetCount = segment ? segment.contactCount : selectedContactIds.length;
  const marketingIntervalDefault = template?.category === 'MARKETING' ? Math.max(0, policyFloor) : 0;
  return <><div className="campaignLayout"><Panel title="Create campaign" subtitle="Approved template · eligible audience · schedule or send">{marketingMessagesEnabled && <div className="wa-module-setup" role="status"><strong>Marketing Messages API</strong><p>Status for this number’s WABA: <strong>{selectedAccount?.marketingMessagesStatus || 'UNKNOWN'}</strong>{marketingMessagesReady ? ' — ready to send Marketing via MM API.' : ' — use Cloud API until Meta marks the WABA ONBOARDED. Refresh entitlements in Capabilities after Meta completes onboarding.'}</p>{!marketingMessagesReady && <button className="secondaryAction" type="button" onClick={() => mutate(postJson('/api/whatsapp/operations', { action: 'refresh_entitlements', ...(selectedAccount?.id ? { accountId: selectedAccount.id } : {}) }), 'Marketing Messages status refreshed')}>Refresh MM status</button>}</div>}<MmLiteOptimizerPanel api={api} /><form className="formGrid" onSubmit={submit}><Input name="name" label="Campaign name" required /><label>Sending number<select value={phoneNumberId} onChange={(event) => { setPhoneNumberId(event.target.value); setTemplateId(""); setSelectedTemplate(null); setDeliveryMethod("cloud_api"); }} required><option value="">Select a number</option>{phones.map((phone) => <option key={phone.phoneNumberId} value={phone.phoneNumberId}>{phone.displayPhoneNumber || phone.verifiedName || phone.phoneNumberId}</option>)}</select></label><label>Approved template<ApprovedTemplatePicker api={api} initialTemplates={approvedTemplates.filter((item) => item.wabaId === selectedAccount?.wabaId || (!item.wabaId && selectedAccount?.wabaId === state?.setup?.wabaId))} wabaId={selectedAccount?.wabaId || ""} value={templateId} onChange={value => { setTemplateId(value); setVariables({}); setDeliveryMethod('cloud_api'); }} onTemplate={setSelectedTemplate} /></label><label>Delivery API<select value={deliveryMethod} onChange={(event) => setDeliveryMethod(event.target.value)}><option value="cloud_api">Cloud API</option>{template?.category === "MARKETING" && marketingMessagesEnabled && <option value="marketing_messages_api" disabled={!marketingMessagesReady}>Marketing Messages API</option>}</select>{template?.category === "MARKETING" && <small>Meta status: {selectedAccount?.marketingMessagesStatus || "UNKNOWN"}{!marketingMessagesEnabled ? ' · plan upgrade required for Marketing Messages API' : marketingMessagesReady ? ' · MM API available' : ' · waiting for Meta ONBOARDED'}</small>}</label>{segmentsEnabled ? <label>Saved segment<SearchableOptionPicker api={api} endpoint="/api/segments?active=1" itemsKey="segments" initialOptions={segments} value={segmentId} onChange={(value, item) => { setSegmentId(value); setSelectedSegment(item); if (value) setSelectedContactIds([]); }} label="Saved segment" placeholder="Find a saved segment" noneLabel="Select contacts manually" formatOption={item => item.name + " (" + item.contactCount + ")"} /></label> : <small>Select contacts manually — saved segments are not on this plan.</small>}<label>Schedule<input name="scheduledAt" type="datetime-local" /><small>Leave empty to queue immediately. Max {state.operationsPolicy?.campaignMaxScheduleDays ?? 60} days ahead.</small></label><label>Marketing interval (hours)<input name="frequencyHours" type="number" min="0" max="8760" step="1" key={`freq-${marketingIntervalDefault}`} defaultValue={marketingIntervalDefault} required /><small>{template?.category === 'MARKETING' && policyFloor > 0 ? `Workspace policy enforces at least ${policyFloor}h between Marketing sends per recipient.` : '0 = no extra spacing. Policy may raise this for Marketing templates.'}</small></label><label>Recurring broadcast (days)<input name="recurringIntervalDays" type="number" min="0" max="365" step="1" defaultValue="0" title="After a campaign completes, spawn the next one after this many days (0 = off)" /></label>{!policyRequiresApproval && <label className="checkboxLabel"><input name="requireApproval" type="checkbox" />Require Owner approval before send</label>}{policyRequiresApproval && <small role="status">Workspace policy requires Owner review before this campaign can send.</small>}{automationEnabled ? <label>Reply automation<SearchableOptionPicker api={api} endpoint="/api/automation/options" itemsKey="flows" initialOptions={activeFlows} value={automationFlowId} onChange={setAutomationFlowId} label="Reply automation" placeholder="Find an active flow" noneLabel="No follow-up flow" formatOption={item => item.name} /></label> : null}{editableVariables.map((variable) => <label key={variable}>{variable}<input value={variables[variable] || ""} onChange={(event) => setVariables((current) => ({ ...current, [variable]: event.target.value }))} placeholder={`Value for {{${variable}}}`} /></label>)}{template && !templateMatchesSender && <small className="errorLine">This template belongs to another WhatsApp account. Select a matching number or template.</small>}<TemplateParameterFields template={template} value={templateParameters} onChange={setTemplateParameters} /><div className="recipientHeader"><label className="searchBox recipientSearch"><Search size={17} /><input value={recipientSearch} onChange={(event) => setRecipientSearch(event.target.value)} placeholder="Search eligible contacts" /></label><span>{segment ? `${segment.contactCount} from segment` : `${selectedContactIds.length} selected`}</span></div><div className="recipientBox">{filteredRecipients.map((contact) => <label key={contact.id}><span>{contact.name}<small>{contact.phone}</small></span><input checked={selectedContactIds.includes(contact.id)} onChange={() => toggleContact(contact.id)} type="checkbox" /></label>)}{!marketableContacts.length && <EmptyState text="No eligible contacts" />}</div><button className={`primaryAction${submitting || actionPending ? ' isPending' : ''}`} type="submit" disabled={!templateMatchesSender || (!segmentId && !selectedContactIds.length) || submitting || actionPending} aria-busy={submitting || actionPending ? 'true' : undefined}>{submitting || actionPending ? <Loader2 className="spin" size={18} aria-hidden="true" /> : <Clock3 size={18} />}<span>{submitting || actionPending ? 'Preparing campaign…' : `Queue campaign${targetCount ? ` (${targetCount})` : ''}`}</span></button></form></Panel><Panel title="WhatsApp preview" subtitle={template ? `${template.name} · ${template.language}${previewContact ? ` · sample: ${previewContact.name || previewContact.phone}` : ''}` : "Select an approved template"}><div className="phonePreview"><div className="waBubble">{previewHeader && <strong>{previewHeader}</strong>}<p>{previewBody}</p>{template?.footerText && <small>{template.footerText}</small>}{template?.buttons?.length > 0 && <div className="waQuickReplies">{template.buttons.map((button) => <span key={button.text}>{button.text}</span>)}</div>}</div></div></Panel></div><CampaignPolicy role={state?.account?.role} businessId={state?.account?.business?.id || ''} api={api} postJson={postJson} />{Boolean(state.featureFlags?.campaigns) && <CampaignDripManager api={api} postJson={postJson} role={state?.account?.role} businessId={state?.account?.business?.id || ''} segments={segmentsEnabled ? segments : []} approvedTemplates={approvedTemplates} />}</>;
}
function WhatsAppReferralReport() {
  const [days, setDays] = useState(30);
  const [refresh, setRefresh] = useState(0);
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  useEffect(() => {
    let active = true;
    setError(null);
    setLoading(true);
    api(`/api/whatsapp/referrals?days=${days}`).then((result) => {
      if (active) setReport(result);
    }).catch((cause) => {
      if (active) setError(cause || new Error('Entry sources could not be loaded.'));
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, [days, refresh]);
  return <Panel title="WhatsApp entry sources" subtitle="Conversations that began from a WhatsApp ad or post" className="analyticsEntrySources">
    <div className="assetToolbar whatsappReferralToolbar">
      <label>Period<select value={days} onChange={(event) => setDays(Number(event.target.value))} disabled={loading}>
        <option value={7}>7 days</option><option value={30}>30 days</option><option value={90}>90 days</option>
      </select></label>
      <button className="secondaryAction" type="button" disabled={loading} onClick={() => setRefresh((value) => value + 1)}><RefreshCcw size={16} /> Refresh</button>
    </div>
    {error ? (
      <SectionError
        error={error}
        operation="analytics"
        onRetry={() => setRefresh((value) => value + 1)}
        onDismiss={() => setError(null)}
      />
    ) : null}
    {!error && loading && !report && <p className="wa-module-note">Loading entry sources…</p>}
    {report && <DataTable headers={["Source", "Meta ID", "Conversations", "Latest referral"]}>
      {report.sources.map((source) => <tr key={`${source.sourceType}-${source.sourceId}`}>
        <td>{source.sourceType === "AD" ? "WhatsApp ad" : "WhatsApp post"}</td>
        <td>{source.sourceId}</td>
        <td><strong>{source.conversations}</strong></td>
        <td>{formatTime(source.lastReferralAt)}</td>
      </tr>)}
    </DataTable>}
    {report && !report.sources.length && !error && <EmptyState text="No WhatsApp ad or post referrals in this period" />}
  </Panel>;
}
function Results({ state, mutate, setActiveView, setCampaignRetarget }) {
  const campaignsEnabled = Boolean(state.featureFlags?.campaigns);
  const processQueue = () => mutate(postJson("/api/campaigns/process", { limit: 25 }), "Queue processed");
  const canManage = isWorkspaceManager(state?.account?.role);
  const segmentsEnabled = Boolean(state.featureFlags?.segments);
  const lifecycle = (campaign, action) => mutate(postJson(`/api/campaigns/${campaign.id}`, { action }, "PATCH"), `Campaign ${action}d`);
  const control = async (campaign, action, values) => { await postJson(`/api/campaigns/${campaign.id}`, { action, ...values }, 'PATCH'); await mutate(Promise.resolve({ ok: true }), 'Campaign updated'); };
  const launchRetargetCampaign = async (campaign, presetId) => {
    const seg = await postJson(`/api/campaigns/${campaign.id}/retarget`, { presetId });
    await mutate(Promise.resolve({ ok: true }), 'Retarget audience saved');
    setCampaignRetarget?.({ segmentId: seg.segmentId, sourceCampaignId: campaign.id });
    setActiveView('campaigns');
  };
  return (
    <div className="screenGrid analyticsScreen">
      {!canManage && (
        <section className="actionBand">
          <div>
            <strong>Campaign results</strong>
            <span>Read-only delivery stats for your role.</span>
          </div>
        </section>
      )}
      {canManage && campaignsEnabled && <WorkspaceResultsManagerShell api={api} postJson={postJson} />}
      {canManage && <WhatsAppReferralReport />}
      {canManage && campaignsEnabled && (
        <section className="actionBand analyticsQueueBand">
          <div><strong>Scheduled sends</strong><span>Run pending and retry deliveries.</span></div>
          <button className="secondaryAction" type="button" onClick={processQueue}><RefreshCcw size={16} /> Run pending sends</button>
        </section>
      )}
      {state.campaigns.map((campaign) => (
        <Panel key={campaign.id} title={campaign.name} subtitle={campaign.scheduledAt ? `Scheduled ${formatTime(campaign.scheduledAt)} | ${campaign.timezone}` : formatTime(campaign.createdAt)}>
          <div className="resultHeader campaignResultActions">
            <Badge kind={campaign.status === "failed" || campaign.status === "cancelled" ? "bad" : ["scheduled", "processing", "paused", "queued", "draft", "pending_approval"].includes(campaign.status) ? "warn" : "good"}>{campaign.status}</Badge>
            <Badge kind="neutral">{campaign.deliveryMethod === "marketing_messages_api" ? "Marketing Messages API" : "Cloud API"}</Badge>
            <Badge kind="neutral">{campaignSourceLabel(campaign.sourceKind)}</Badge>
            {campaign.dynamicAudience && <Badge kind="neutral">Dynamic audience</Badge>}
            {campaign.recurringIntervalDays > 0 && <Badge kind="neutral">Repeats every {campaign.recurringIntervalDays}d</Badge>}
            {canManage && campaignsEnabled && ["queued", "scheduled", "processing"].includes(campaign.status) && <button className="secondaryAction compactAction" onClick={() => lifecycle(campaign, "pause")}><Pause size={15} /> Pause</button>}
            {canManage && campaignsEnabled && campaign.status === "paused" && <button className="secondaryAction compactAction" onClick={() => lifecycle(campaign, "resume")}><Play size={15} /> Resume</button>}
            {canManage && campaignsEnabled && ["queued", "scheduled", "processing", "paused"].includes(campaign.status) && <button className="secondaryAction compactAction dangerSoft" onClick={() => lifecycle(campaign, "cancel")}><X size={15} /> Cancel</button>}
          </div>
          {campaignsEnabled && <CampaignControls campaign={campaign} role={state?.account?.role} submit={control} />}
          <ResultMeters stats={campaign.stats} />
          {campaign.statsOnly && <p className="wa-module-note">Delivery summary for agents. Per-recipient rows are available to owners and managers.</p>}
          {segmentsEnabled && canManage && (campaign.stats?.total || 0) > 0 && (
            <WhatsAppRetargetingPanel
              api={api}
              postJson={postJson}
              campaign={campaign}
              canManage={canManage}
              onSegmentCreated={() => mutate(Promise.resolve({ ok: true }), 'Retarget audience saved')}
              onLaunchCampaign={(presetId) => launchRetargetCampaign(campaign, presetId)}
            />
          )}
          {!campaign.statsOnly && <DataTable headers={["Customer", "Status", "Message"]}>
            {asArray(campaign.recipients).map((recipient) => {
              const contact = state.contacts.find((item) => item.id === recipient.contactId) || {};
              return (
                <tr key={recipient.id || recipient.metaMessageId}>
                  <td><strong>{recipient.contactName || contact.name || "Unknown"}</strong></td>
                  <td><Badge kind={recipient.status === "failed" ? "bad" : recipient.status === "queued" ? "warn" : "good"}>{recipient.status}</Badge></td>
                  <td>
                    <span>{recipient.message}</span>
                    {recipient.jobStatus && <small>{recipient.jobStatus} | Attempts {recipient.attempts} / {recipient.maxAttempts}</small>}
                    {recipient.nextRunAt && <small>Next attempt: {formatTime(recipient.nextRunAt)}</small>}
                    {recipient.jobError && recipient.jobError !== recipient.errorMessage && <small>{recipient.jobError}</small>}
                    {recipient.errorMessage && <small className="errorLine">{recipient.errorMessage}</small>}
                  </td>
                </tr>
              );
            })}
          </DataTable>}
        </Panel>
      ))}
      {!state.campaigns.length && <Panel title="No results"><EmptyState text="No campaigns yet" /></Panel>}
    </div>
  );
}
function MessageContent({ message }) {
  const mediaUrl = `/api/media/${message.id}`;
  const referral = message.metadata?.referral;
  const sourceLabel = message.metadata?.source === 'coexistence_history' ? 'Imported Business App history' : message.metadata?.source === 'coexistence_echo' ? 'Sent from Business App' : '';
  let content;
  if (message.messageType === "image" || message.messageType === "sticker") content = <><a className="mediaPreview" href={mediaUrl} target="_blank" rel="noreferrer"><Image size={16} /><img src={mediaUrl} alt={message.caption || "WhatsApp attachment"} loading="lazy" /></a>{message.caption && <p>{message.caption}</p>}</>;
  else if (message.messageType === "video") content = <><video className="messageMedia" controls preload="metadata" src={mediaUrl} /><p>{message.caption}</p></>;
  else if (message.messageType === "audio") content = <audio className="messageAudio" controls preload="metadata" src={mediaUrl} />;
  else if (message.messageType === "document") content = <a className="mediaDownload" href={mediaUrl} target="_blank" rel="noreferrer"><FileText size={17} /><span>{message.metadata?.filename || message.caption || "Open document"}</span></a>;
  else content = <p>{message.body}</p>;
  return <>{sourceLabel&&<small>{sourceLabel}</small>}{referral && <div className="messageReferral"><span>{referral.sourceType === "AD" ? "WhatsApp ad" : "WhatsApp post"} / {referral.sourceId}</span>{referral.headline && <strong>{referral.headline}</strong>}</div>}{content}</>;
}

function TemplateReplyForm({ approvedTemplates, activeContact, mutate, flowsEnabled = false }) {
  const [templateId, setTemplateId] = useState(approvedTemplates[0]?.id || "");
  const [selectedTemplate, setSelectedTemplate] = useState(null);
  const [parameters, setParameters] = useState({});
  useEffect(() => { if (!templateId && approvedTemplates[0]?.id) setTemplateId(approvedTemplates[0].id); }, [approvedTemplates, templateId]);
  const template = selectedTemplate?.id === templateId ? selectedTemplate : approvedTemplates.find((item) => item.id === templateId);
  const flowButtons = template?.componentSchema?.components?.find((component) => String(component.type).toUpperCase() === 'BUTTONS')?.buttons || template?.componentSchema?.buttons || template?.buttons || [];
  const flowTemplate = flowButtons.some((button) => String(button.type).toUpperCase() === 'FLOW');
  const flowBlocked = flowTemplate && !flowsEnabled;
  const replyVariables = (template?.variables || []).filter((variable) => variable !== "name");
  const submit = async (event) => {
    event.preventDefault();
    if (flowBlocked) {
      mutate(Promise.reject(new Error('WhatsApp Flows are not included in your current plan. Open Billing to review upgrades.')));
      return;
    }
    const form = new FormData(event.currentTarget);
    const variables = Object.fromEntries(replyVariables.map((variable) => [variable, form.get(variable)]));
    const {flowInvite, ...sendParameters} = parameters;
    const path = flowTemplate ? '/api/whatsapp/flow-templates' : '/api/messages/template-reply';
    const payload = {contactId: activeContact.id, templateId, variables, parameters: flowTemplate ? {...sendParameters, flowInvite: flowInvite || {requestId: crypto.randomUUID(), expiresHours: 24}} : sendParameters};
    if (flowTemplate) payload.action = 'send';
    const succeeded = await mutate(postJson(path, payload), 'Template sent');
    if (flowTemplate && succeeded) setParameters({...sendParameters, flowInvite: {requestId: crypto.randomUUID(), expiresHours: flowInvite?.expiresHours || 24}});
  };
  return <form className="composer templateLine" onSubmit={submit}><ApprovedTemplatePicker api={api} initialTemplates={approvedTemplates} value={templateId} onChange={value => { setTemplateId(value); setParameters({}); }} onTemplate={setSelectedTemplate} />{replyVariables.map((variable) => <input key={variable} name={variable} placeholder={`{{${variable}}}`} required />)}<TemplateParameterFields template={template} value={parameters} onChange={setParameters} />{flowBlocked && <small className="errorLine" role="alert">This template needs WhatsApp Flows. Upgrade your plan to send it.</small>}<button className="secondaryAction" disabled={!template || flowBlocked}><Send size={17} /> Send template</button></form>;
}

function InteractiveReplyForm({ activeContact, mutate }) {
  const submit = (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const values = Object.fromEntries(new FormData(form));
    const options = String(values.options || "").split(/\r?\n/).map((row, index) => {
      const [optionId, label, description] = row.split("|").map((item) => item.trim());
      return { id: optionId || `option_${index + 1}`, label, description };
    }).filter((item) => item.label);
    if (!activeContact || !values.body?.trim() || !options.length) return;
    mutate(postJson("/api/messages/reply", {
      contactId: activeContact.id,
      body: values.body,
      mode: values.mode,
      buttonText: values.buttonText,
      sectionTitle: values.sectionTitle,
      options
    }), "Interactive message sent");
    form.reset();
  };
  return <details className="interactiveComposer"><summary><MessageSquareText size={16} /> Interactive message</summary><form onSubmit={submit}><label>Message<textarea name="body" rows="3" required /></label><div className="formSplit"><label>Format<select name="mode"><option value="buttons">Reply buttons (up to 3)</option><option value="list">List (up to 10)</option></select></label><Input name="buttonText" label="List button text" placeholder="Choose" maxLength="20" /></div><Input name="sectionTitle" label="List section title" placeholder="Options" maxLength="24" /><label>Options<textarea name="options" rows="4" placeholder={"pricing|Pricing|View pricing\ndemo|Book a demo|Choose a time"} required /></label><small>Use one option per line: identifier | title | description</small><button className="secondaryAction"><Send size={17} /> Send interactive message</button></form></details>;
}

function InboxView({ state, activeConversation, activeContact, approvedTemplates, openConversation, mutate, reloadInbox, setActiveView, inboxFilter: serverFilter = "", inboxQ: serverQ = "", inboxSyncError = null, inboxSyncing = false }) {
  const teamMembers = state.teamMembers || [];
  const currentUserId = state.account?.user?.id || "";
  const [search, setSearch] = useState(serverQ);
  const [inboxFilter, setInboxFilter] = useState(serverFilter || state?.pagination?.inbox?.appliedFilter || "all");
  const [replyDrafts, setReplyDrafts] = useState({});
  const [suggesting, setSuggesting] = useState(false);
  const [suggestionError, setSuggestionError] = useState('');
  const [suggestionContext, setSuggestionContext] = useState(null);
  const [sendingConversationId, setSendingConversationId] = useState(null);
  const [pendingMedia, setPendingMedia] = useState(null);
  const [profileOpen, setProfileOpen] = useState(true);
  const mediaInputRef = useRef(null);
  const [aiAvailable, setAiAvailable] = useState(false);
  const suggestionRevision = useRef(0);
  const sendingReply = useRef(false);
  const activeSuggestionConversation = useRef(activeConversation?.id);
  activeSuggestionConversation.current = activeConversation?.id;
  const conversationId = activeConversation?.id;
  const replyDraft = replyDrafts[conversationId] || '';
  const latestMessageId = activeConversation?.messages?.at?.(-1)?.id || null;
  const activeSuggestionMessage = useRef(latestMessageId);
  activeSuggestionMessage.current = latestMessageId;
  const activeSuggestion = suggestionContext?.conversationId === conversationId
    && suggestionContext?.messageId === latestMessageId
    && suggestionContext?.draft === replyDraft
    ? suggestionContext
    : null;
  // Guard every field: `?.` on the first clause alone is not enough (&& still evaluates later accesses when the left side is true-ish for other reasons).
  const staleSuggestion = Boolean(suggestionContext)
    && suggestionContext?.conversationId === conversationId
    && suggestionContext?.messageId !== latestMessageId
    && suggestionContext?.draft === replyDraft;
  useEffect(() => {
    if (!state.featureFlags?.ai_agent) { setAiAvailable(false); return; }
    let active = true;
    api('/api/ai-agent/availability').then(result => { if (active) setAiAvailable(result.enabled); }).catch(() => { if (active) setAiAvailable(false); });
    return () => { active = false; };
  }, [state.featureFlags?.ai_agent]);
  useEffect(() => { setSuggestionError(''); }, [activeConversation?.id]);
  const skipSearchReload = useRef(true);
  const reloadInboxRef = useRef(reloadInbox);
  reloadInboxRef.current = reloadInbox;
  useEffect(() => { setSearch(serverQ); setInboxFilter(serverFilter || "all"); }, [serverFilter, serverQ]);
  useEffect(() => {
    if (!reloadInboxRef.current || skipSearchReload.current) { skipSearchReload.current = false; return undefined; }
    const handle = window.setTimeout(() => {
      reloadInboxRef.current({ inboxFilter, inboxQ: search.trim(), page: 1 });
    }, 400);
    return () => window.clearTimeout(handle);
    // inboxFilter changes reload via the select handler; only debounce free-text search here.
  }, [search]);
  const filteredConversations = Array.isArray(state?.conversations) ? state.conversations : [];
  const contacts = Array.isArray(state?.contacts) ? state.contacts : [];
  const assignedUser = teamMembers.find((member) => member.id === activeConversation?.assignedUserId);
  const workflowAction = (action, extra = {}) => {
    if (!activeConversation) return;
    const payload = { action, ...extra };
    if (activeConversation.version != null) payload.expectedVersion = activeConversation.version;
    mutate(postJson(`/api/conversations/${activeConversation.id}/workflow`, payload, "PATCH"), action === "note" ? "Note added" : "Conversation updated");
  };
  const selectConversation = (conversation) => {
    suggestionRevision.current += 1;
    setProfileOpen(true);
    openConversation(conversation.id);
    if (conversation.unreadCount > 0) {
      const payload = { action: "mark_read" };
      if (conversation.version != null) payload.expectedVersion = conversation.version;
      mutate(postJson(`/api/conversations/${conversation.id}/workflow`, payload, "PATCH"));
    }
  };
  const editReplyDraft = (value) => {
    if (!conversationId) return;
    suggestionRevision.current += 1;
    setReplyDrafts(current => saveConversationDraft(current, conversationId, value));
    setSuggestionContext(null);
    setSuggestionError('');
  };
  const reply = async (event) => {
    event.preventDefault();
    const body = replyDraft.trim();
    const mediaFile = pendingMedia;
    if (!conversationId || !activeContact || (!body && !mediaFile) || sendingReply.current || staleSuggestion) return;
    const contactId = activeContact.id;
    const sentDraft = replyDraft;
    sendingReply.current = true;
    setSendingConversationId(conversationId);
    try {
      const afterSend = (result) => {
        setReplyDrafts(current => clearSentConversationDraft(current, conversationId, sentDraft));
        setSuggestionContext(current => current?.conversationId === conversationId && current.draft === sentDraft ? null : current);
        setPendingMedia(null);
        if (mediaInputRef.current) mediaInputRef.current.value = '';
        return result;
      };
      if (mediaFile) {
        const form = new FormData();
        form.set('contactId', contactId);
        form.set('file', mediaFile);
        if (body) form.set('caption', body);
        if (activeConversation?.version != null) form.set('expectedVersion', String(activeConversation.version));
        await mutate(uploadForm('/api/messages/reply-media', form).then(afterSend), 'Media sent');
      } else {
        const replyPayload = { contactId, body };
        if (activeConversation?.version != null) replyPayload.expectedVersion = activeConversation.version;
        await mutate(postJson('/api/messages/reply', replyPayload).then(afterSend), 'Message sent');
      }
    } finally {
      sendingReply.current = false;
      setSendingConversationId(null);
    }
  };
  const suggestReply = async () => {
    if (!activeConversation || suggesting) return;
    const conversationId = activeConversation.id;
    if (replyDraft.trim()) { setSuggestionError('Clear this draft before requesting a new suggestion.'); return; }
    const messageId = latestMessageId;
    const revision = suggestionRevision.current;
    setSuggesting(true); setSuggestionError(''); setSuggestionContext(null);
    try {
      const result = await postJson('/api/ai-agent/draft', { conversationId });
      if (!canApplySupportSuggestion({ requestedConversationId: conversationId, activeConversationId: activeSuggestionConversation.current, requestedMessageId: messageId, activeMessageId: activeSuggestionMessage.current, requestedRevision: revision, activeRevision: suggestionRevision.current })) return;
      if (result.handoff) setSuggestionError('No grounded suggestion is available. Continue with a human reply.');
      else {
        setReplyDrafts(current => saveConversationDraft(current, conversationId, result.suggestion));
        setSuggestionContext({ conversationId, messageId, draft: result.suggestion, sources: result.sources || [] });
      }
    } catch (cause) { if (canApplySupportSuggestion({ requestedConversationId: conversationId, activeConversationId: activeSuggestionConversation.current, requestedMessageId: messageId, activeMessageId: activeSuggestionMessage.current, requestedRevision: revision, activeRevision: suggestionRevision.current })) setSuggestionError(cause.message); }
    finally { setSuggesting(false); }
  };
  const note = (event) => { event.preventDefault(); const form = event.currentTarget; const value = new FormData(form).get("note"); if (!value?.trim()) return; workflowAction("note", { note: value }); form.reset(); };
  const whatsappConnected = (state?.setup?.status || 'Needs setup') === 'Connected' && Boolean(state?.meta?.liveMetaReady);
  const webhookSubscribed = state?.setup?.webhookSubscribed === true
    || state?.whatsappAccounts?.some?.((account) => account.webhookSubscribed === true);
  const hasSearch = Boolean(search.trim());
  const hasActiveFilter = inboxFilter && inboxFilter !== 'all';
  const listIsEmpty = !filteredConversations.length;
  let emptyTitle = 'No conversations yet';
  let emptyBody = whatsappConnected
    ? 'Incoming WhatsApp messages to your connected number will appear here.'
    : 'Connect WhatsApp to receive conversations in this inbox.';
  if (inboxSyncError) {
    emptyTitle = 'Inbox unavailable';
    emptyBody = typeof inboxSyncError === 'string' ? inboxSyncError : (inboxSyncError.message || 'Conversations could not be loaded.');
  } else if (listIsEmpty && hasSearch) {
    emptyTitle = 'No search results';
    emptyBody = 'Try a different name or phone number.';
  } else if (listIsEmpty && inboxFilter === 'mine') {
    emptyTitle = 'Nothing assigned to you';
    emptyBody = 'Switch to Unassigned or All conversations to pick up open chats.';
  } else if (listIsEmpty && hasActiveFilter) {
    emptyTitle = 'No matches for this filter';
    emptyBody = 'Try All conversations or clear the current filter.';
  }
  return <>
    {!whatsappConnected && (
      <div className="saasBanner" role="status">
        <div>
          <strong>Connect WhatsApp to use the Inbox</strong>
          <p style={{ margin: '4px 0 0' }}>Your Shared Inbox is ready. Connect a WhatsApp Business number through Meta to receive and send conversations.</p>
        </div>
        <button className="primaryAction" type="button" onClick={() => (setActiveView ? setActiveView('setup') : window.location.assign('/app/settings/whatsapp'))}>Open Connection</button>
      </div>
    )}
    {whatsappConnected && !webhookSubscribed && (
      <div className="saasBanner" role="status">
        <div>
          <strong>Webhook subscription not verified</strong>
          <p style={{ margin: '4px 0 0' }}>The workspace is Connected, but inbound WhatsApp events may not arrive until the Meta webhook subscription is confirmed.</p>
        </div>
        <button className="secondaryAction" type="button" onClick={() => (setActiveView ? setActiveView('setup') : window.location.assign('/app/settings/whatsapp'))}>Check connection</button>
      </div>
    )}
    <><section className={`inboxShell${activeConversation && activeContact && !profileOpen ? ' inboxShellProfileCollapsed' : ''}`}>
    <aside className="threadList"><div className="threadTools"><label className="searchBox"><Search size={16} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search name or phone" aria-label="Search conversations" /></label><select value={inboxFilter} aria-label="Filter conversations" onChange={(event) => { const value = event.target.value; setInboxFilter(value); reloadInbox?.({ inboxFilter: value, inboxQ: search.trim(), page: 1 }); }}><option value="all">All conversations</option><option value="requesting">Awaiting agent reply</option><option value="active">Active (open)</option><option value="intervened">Human intervened</option><option value="unread">Unread</option><option value="mine">Assigned to me</option><option value="unassigned">Unassigned</option><option value="human">Human takeover</option><option value="replyable">Reply window open</option><option value="closed">Closed</option></select></div>{inboxSyncing && <p className="inboxSyncStatus" role="status">Refreshing conversations…</p>}{inboxSyncError ? <div className="inboxSectionErrorWrap"><SectionError error={inboxSyncError} operation="inbox" onRetry={() => reloadInbox?.({ inboxFilter, inboxQ: search.trim(), page: 1 })} /></div> : null}{!inboxSyncError && filteredConversations.map((conversation) => { const contact = contacts.find((item) => item.id === conversation.contactId) || {}; const latest = conversation.messages?.at?.(-1); return <button key={conversation.id} type="button" className={conversation.id === activeConversation?.id ? "active" : ""} onClick={() => selectConversation(conversation)}><span className="threadTitle"><strong>{contact.name || contact.phone || 'Unknown contact'}</strong>{conversation.unreadCount > 0 && <b>{conversation.unreadCount}</b>}</span><span>{latest?.body || "No messages yet"}</span><em>{formatTime(conversation.updatedAt)}</em><small>{conversation.status === "closed" ? "Closed" : conversation.automationPaused ? "Human takeover" : conversation.assignedUserId ? "Assigned" : "Unassigned"}</small></button>; })}{!inboxSyncError && listIsEmpty && <div className="inboxEmptyHero" role="status"><strong>{emptyTitle}</strong><p>{emptyBody}</p></div>}</aside>
    <div className="threadPane">{activeConversation && activeContact ? <>
      <header><div><strong>{activeContact.name}</strong><small>{activeContact.phone} | {assignedUser ? `Assigned to ${assignedUser.name || assignedUser.email}` : "Unassigned"}</small></div><div className="threadPaneHeaderActions"><button className="secondaryAction compactAction" type="button" onClick={() => setProfileOpen((open) => !open)}>{profileOpen ? 'Hide profile' : 'Show profile'}</button><Badge kind={activeConversation.status === "closed" ? "neutral" : activeConversation.automationPaused ? "warn" : activeConversation.canReply ? "good" : "neutral"}>{activeConversation.status === "closed" ? "Closed" : activeConversation.automationPaused ? "Human" : activeConversation.canReply ? "24h open" : "Template only"}</Badge></div></header>
      <div className="inboxControls"><select value={activeConversation.assignedUserId || ""} onChange={(event) => workflowAction("assign", { assignedUserId: event.target.value })}><option value="">Unassigned</option>{teamMembers.map((member) => <option key={member.id} value={member.id}>{member.name || member.email}</option>)}</select><button className="secondaryAction" type="button" onClick={() => workflowAction("takeover", { assignedUserId: activeConversation.assignedUserId || currentUserId })}>Take over</button><button className="secondaryAction" type="button" onClick={() => workflowAction("resume")} disabled={!activeConversation.automationPaused}>Resume automation</button><button className="secondaryAction" type="button" onClick={() => workflowAction(activeConversation.status === "closed" ? "reopen" : "close")}>{activeConversation.status === "closed" ? <Play size={16} /> : <CheckCheck size={16} />}{activeConversation.status === "closed" ? "Reopen" : "Close"}</button></div>
      <div className="messages">{(activeConversation.messages || []).map((message) => <div key={message.id} className={`bubble ${message.direction}`}><MessageContent message={message} /><small>{formatTime(message.at)} | {message.status}</small></div>)}</div>
      {activeConversation.status !== "closed" && activeConversation.canReply && <div className="aiReplyComposer">
        <form className="composer" onSubmit={reply}>
          <input ref={mediaInputRef} type="file" hidden accept="image/jpeg,image/png,video/mp4,video/3gpp,audio/*,application/pdf,text/plain" onChange={(event) => setPendingMedia(event.target.files?.[0] || null)} />
          <button className="iconButton" type="button" title="Attach image, video, audio, or document" onClick={() => mediaInputRef.current?.click()} disabled={sendingConversationId !== null}><Paperclip size={18} /></button>
          {pendingMedia && <span className="composerAttachment">{pendingMedia.name} <button type="button" className="iconButton" title="Remove attachment" onClick={() => { setPendingMedia(null); if (mediaInputRef.current) mediaInputRef.current.value = ''; }}><X size={14} /></button></span>}
          <textarea name="body" value={replyDraft} onChange={event => editReplyDraft(event.target.value)} placeholder={pendingMedia ? 'Optional caption' : 'Write a WhatsApp reply'} required={!pendingMedia} />
          <button className={`primaryAction${sendingConversationId === conversationId ? ' isPending' : ''}`} type="submit" disabled={sendingConversationId !== null || staleSuggestion || (!replyDraft.trim() && !pendingMedia)} aria-busy={sendingConversationId === conversationId ? 'true' : undefined}>{sendingConversationId === conversationId ? <Loader2 className="spin" size={18} aria-hidden="true" /> : <Send size={18} />}<span>{sendingConversationId === conversationId ? 'Sending…' : 'Send'}</span></button>
        </form>
        {staleSuggestion && <small className="errorLine" role="alert">A new message arrived. Review and edit this suggestion before sending.</small>}
        {aiAvailable && <button className="secondaryAction" type="button" onClick={suggestReply} disabled={suggesting}><Bot size={16} /> {suggesting ? "Preparing suggestion" : "Suggest reply"}</button>}
        {suggestionError && <small className="errorLine" role="alert">{suggestionError}</small>}
        {activeSuggestion?.sources?.length > 0 && <small>Sources: {activeSuggestion.sources.map(item => item.title).join(", ")}</small>}
      </div>}
      {activeConversation.status !== "closed" && !activeConversation.canReply && <TemplateReplyForm approvedTemplates={approvedTemplates} activeContact={activeContact} mutate={mutate} flowsEnabled={Boolean(state.featureFlags?.whatsapp_flows)} />}
      <aside className="conversationNotes"><header><div><StickyNote size={17} /><strong>Internal notes</strong></div><span>{activeConversation.notes?.length || 0}</span></header><div className="noteList">{(activeConversation.notes || []).map((item) => <article key={item.id}><p>{item.body}</p><small>{item.author} | {formatTime(item.createdAt)}</small></article>)}{!activeConversation.notes?.length && <span>No internal notes yet</span>}</div><form onSubmit={note}><input name="note" placeholder="Add a note for your team" required /><button className="iconButton" title="Add note"><Plus size={17} /></button></form></aside>
    </> : <div className="threadPaneEmpty" role="status">{listIsEmpty ? 'Select a conversation when messages arrive.' : 'Select a conversation to start messaging.'}</div>}</div>
    {profileOpen ? <InboxContact360 contactId={activeContact?.id || null} api={api} /> : null}
  </section>{activeConversation?.status !== "closed" && activeConversation?.canReply && activeContact && <InteractiveReplyForm activeContact={activeContact} mutate={mutate} />}</></>;
}
function AiAgentsWorkspace({ state, role: roleProp }) {
  const role = roleProp || state?.account?.role;
  const canManage = ['Owner', 'Manager'].includes(role);
  if (!state?.featureFlags?.ai_agent) {
    return (
      <div className="contentGrid">
        <Panel title="AI Agents unavailable" subtitle="This feature is disabled for your workspace or plan.">
          <p>Ask your workspace owner to enable AI Agents for this company.</p>
        </Panel>
      </div>
    );
  }
  if (!canManage) {
    return (
      <div className="contentGrid">
        <Panel title="AI Agents" subtitle="Configuration is limited to owners and managers.">
          <p>You can still use AI reply suggestions in the inbox when they are enabled for this workspace.</p>
        </Panel>
      </div>
    );
  }
  return (
    <div className="screenGrid aiAgentsWorkspace">
      <AiSupportSettings api={api} postJson={postJson} uploadForm={uploadForm} role={role} />
    </div>
  );
}

function Team({ state, mutate, actionPending = false }) {
  return <><TeamMembers state={state} mutate={mutate}/>{['Owner','Manager'].includes(state.account?.role)&&<SupportPolicy endpoint="/api/team/support-policy" canEdit={state.account?.role==='Owner'} api={api} postJson={postJson}/>}{/* AI Agents have a dedicated workspace at /app/ai-agents */}</>;
}

function TeamMembers({ state, mutate }) {
  const members = state.teamMembers || [];
  const canManage = ["Owner", "Manager"].includes(state.account?.role);
  const [invitations, setInvitations] = useState([]);
  const [inviteUrl, setInviteUrl] = useState("");
  const refreshInvites = () => { if (!canManage) return; api("/api/team/invitations").then((result) => setInvitations(result.invitations || [])).catch(() => setInvitations([])); };
  useEffect(() => { refreshInvites(); }, [canManage, members.length]);
  const [inviteEmailSent, setInviteEmailSent] = useState(null);
  const invite = async (event) => { event.preventDefault(); const form = event.currentTarget; try { const result = await postJson("/api/team/invitations", Object.fromEntries(new FormData(form))); setInvitations(result.invitations || []); setInviteUrl(result.inviteUrl || ""); setInviteEmailSent(result.emailSent === true); form.reset(); } catch (error) { mutate(Promise.reject(error)); } };
  const copyInvite = async () => { if (inviteUrl) await navigator.clipboard.writeText(inviteUrl); };
  const updateMember = (member, role) => mutate(postJson(`/api/team/members/${member.id}`, { role }, "PATCH"), "Team role updated");
  const updateAvailability = (availability) => mutate(postJson(`/api/team/members/${state.account.user.id}`, { availability }, "PATCH"), "Availability updated");
  const removeMember = (member) => mutate(api(`/api/team/members/${member.id}`, { method: "DELETE" }), "Team member removed");
  return <div className="screenGrid teamScreen">
    <section className="teamStatus">
      <div><p className="kicker">Your availability</p><h2>{state.account.user.name}</h2><span>Controls inbox assignment eligibility for you.</span></div>
      <select value={members.find((member) => member.id === state.account.user.id)?.availability || "offline"} onChange={(event) => updateAvailability(event.target.value)} aria-label="Your availability">
        <option value="available">Available</option>
        <option value="away">Away</option>
        <option value="offline">Offline</option>
      </select>
    </section>
    {canManage && <Panel title="Invite agent" subtitle="Invitations expire automatically and can be revoked before acceptance">
      <form className="teamInviteForm" onSubmit={invite}>
        <Input name="email" label="Work email" type="email" required />
        <label>Role<select name="role"><option value="Agent">Agent</option><option value="Manager">Manager</option></select></label>
        <button className={`primaryAction${actionPending ? ' isPending' : ''}`} type="submit" disabled={actionPending} aria-busy={actionPending ? 'true' : undefined}>{actionPending ? <Loader2 className="spin" size={18} aria-hidden="true" /> : <UserPlus size={18} />}<span>{actionPending ? 'Sending invite…' : 'Invite agent'}</span></button>
      </form>
      {inviteUrl && <div className="inviteResult"><div><strong>Invitation link created</strong><span>{inviteUrl}</span><small>{inviteEmailSent ? "Invite email sent." : "Email delivery not configured — share this link manually."}</small></div><button className="secondaryAction" type="button" onClick={copyInvite}><Copy size={17} /> Copy</button></div>}
      <div className="pendingInvites">{invitations.map((item) => <article key={item.id}><div><strong>{item.email}</strong><span>{item.role} · expires {formatTime(item.expiresAt)}</span></div><button className="iconButton dangerSoft" title="Revoke invite" aria-label={`Revoke invite for ${item.email}`} onClick={async () => { const result = await api(`/api/team/invitations/${item.id}`, { method: "DELETE" }); setInvitations(result.invitations || []); }}><Trash2 size={16} /></button></article>)}</div>
    </Panel>}
    <Panel title="Team members" subtitle={`${members.length} member${members.length === 1 ? "" : "s"} in this workspace`}>
      <DataTable headers={["Member", "Role", "Availability", "Actions"]}>{members.map((member) => <tr key={member.id}><td><strong>{member.name}</strong><small>{member.email}</small></td><td>{canManage && member.role !== "Owner" ? <select value={member.role} onChange={(event) => updateMember(member, event.target.value)} aria-label={`Role for ${member.name}`}><option value="Agent">Agent</option><option value="Manager">Manager</option></select> : <Badge kind={member.role === "Owner" ? "good" : "neutral"}>{member.role}</Badge>}</td><td><Badge kind={member.availability === "available" ? "good" : member.availability === "away" ? "warn" : "neutral"}>{member.availability}</Badge></td><td className="rowActions">{canManage && member.role !== "Owner" && member.id !== state.account.user.id && <button className="dangerText" type="button" onClick={() => { if (window.confirm(`Remove ${member.name || member.email} from this workspace?`)) removeMember(member); }}><Trash2 size={15} /> Remove</button>}</td></tr>)}</DataTable>
    </Panel>
  </div>;
}

function Unsubscribes({ state, suppressedContacts, mutate }) {
  const [restoreContact, setRestoreContact] = useState(null);
  const [consentSettings, setConsentSettings] = useState(null);
  const [consentError, setConsentError] = useState('');
  const [search, setSearch] = useState('');
  const [reasonFilter, setReasonFilter] = useState('all');
  const canManage = isWorkspaceManager(state?.account?.role);
  const isOwner = state?.account?.role === "Owner";
  useEffect(() => {
    let active = true;
    api("/api/workspace/consent")
      .then((result) => { if (active) { setConsentSettings(result.settings || null); setConsentError(''); } })
      .catch((reason) => { if (active) setConsentError(reason.message || 'Consent settings unavailable'); });
    return () => { active = false; };
  }, []);
  const filtered = (suppressedContacts || []).filter((contact) => {
    const q = search.trim().toLowerCase();
    if (q && !`${contact.name || ''} ${contact.phone || ''}`.toLowerCase().includes(q)) return false;
    if (reasonFilter === 'unsubscribed' && !contact.unsubscribed) return false;
    if (reasonFilter === 'no_permission' && contact.unsubscribed) return false;
    return true;
  });
  const restore = (event) => {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    mutate(postJson(`/api/contacts/${restoreContact.id}`, {
      marketingPermission: true,
      unsubscribed: false,
      optInSource: values.get("optInSource"),
      consentEvidence: values.get("consentEvidence")
    }, "PATCH").then((result) => {
      setRestoreContact(null);
      return result;
    }), "Permission restored");
  };
  const saveConsent = (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const payload = {
      optOutKeywords: String(form.get("optOutKeywords") || "").split(",").map((item) => item.trim()).filter(Boolean),
      optInKeywords: String(form.get("optInKeywords") || "").split(",").map((item) => item.trim()).filter(Boolean),
      optOutAutoReply: form.get("optOutAutoReply"),
      optInAutoReply: form.get("optInAutoReply")
    };
    if (isOwner) payload.marketingMessagingEnabled = form.get("marketingMessagingEnabled") === "on";
    mutate(postJson("/api/workspace/consent", payload).then((result) => {
      setConsentSettings(result.settings || consentSettings);
      return result;
    }), "Consent settings saved");
  };
  return <div className="screenGrid suppressionScreen">
    <Panel title="Suppressed contacts" subtitle="Marketing opt-outs and contacts without marketing permission. Delivery failures do not appear here.">
      <div className="dataToolbar contactToolbar">
        <label className="searchBox"><Search size={17} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search name or phone" aria-label="Search suppressed contacts" /></label>
        <select value={reasonFilter} aria-label="Filter by suppression reason" onChange={(event) => setReasonFilter(event.target.value)}>
          <option value="all">All reasons</option>
          <option value="unsubscribed">Unsubscribed</option>
          <option value="no_permission">No marketing permission</option>
        </select>
      </div>
      <DataTable headers={["Name", "Phone", "Reason", "Source", "Updated", "Action"]}>
        {filtered.map((contact) => (
          <tr key={contact.id}>
            <td><strong>{contact.name || '—'}</strong></td>
            <td>{contact.phone}</td>
            <td><Badge kind={contact.unsubscribed ? 'warn' : 'neutral'}>{contact.unsubscribed ? 'Unsubscribed' : 'No permission'}</Badge></td>
            <td>{contact.optInSource || contact.source || '—'}</td>
            <td>{formatTime(contact.lastMessageAt || contact.createdAt)}</td>
            <td>{canManage && <button type="button" className="secondaryAction compactAction" onClick={() => setRestoreContact(contact)}>Record new consent</button>}</td>
          </tr>
        ))}
      </DataTable>
      {!filtered.length && <EmptyState text={suppressedContacts?.length ? 'No contacts match this filter' : 'No suppressed contacts'} />}
    </Panel>
    {canManage && (
      <details className="techDetails saasAdvancedBlock">
        <summary>Consent keywords and marketing switch</summary>
        {consentError && <div className="formError" role="alert">{consentError}</div>}
        {consentSettings ? (
          <form className="formGrid" onSubmit={saveConsent}>
            {isOwner && <label className="checkRow"><input name="marketingMessagingEnabled" type="checkbox" defaultChecked={consentSettings.marketingMessagingEnabled !== false} /> Marketing messaging enabled for this workspace</label>}
            <Input name="optOutKeywords" label="Opt-out keywords (max 5, comma separated)" defaultValue={(consentSettings.optOutKeywords || []).join(", ")} />
            <Input name="optInKeywords" label="Opt-in keywords (max 5, comma separated)" defaultValue={(consentSettings.optInKeywords || []).join(", ")} />
            <Input name="optOutAutoReply" label="Opt-out confirmation message" defaultValue={consentSettings.optOutAutoReply || ""} />
            <Input name="optInAutoReply" label="Opt-in confirmation message" defaultValue={consentSettings.optInAutoReply || ""} />
            <button className="primaryAction" type="submit"><Save size={18} /> Save consent settings</button>
          </form>
        ) : !consentError ? <p className="pageIntro">Loading consent settings…</p> : null}
      </details>
    )}
    {restoreContact && <div className="modalBackdrop" role="presentation" onMouseDown={() => setRestoreContact(null)}><section className="editModal" role="dialog" aria-modal="true" onMouseDown={(event) => event.stopPropagation()}><header><div><p className="kicker">Marketing permission</p><h2>Record new consent</h2></div><button className="iconButton" type="button" onClick={() => setRestoreContact(null)} aria-label="Close"><X size={18} /></button></header><form className="formGrid" onSubmit={restore}><p>{restoreContact.name} | {restoreContact.phone}</p><Input name="optInSource" label="Consent source" required /><Input name="consentEvidence" label="Evidence of new consent" required minLength="10" /><button className="primaryAction" type="submit"><Save size={18} /> Restore permission</button></form></section></div>}
  </div>;
}

function Panel({ title, subtitle, children, className = "" }) { return <section className={["panel", className].filter(Boolean).join(" ")}><div className="panelHead"><div><h2>{title}</h2>{subtitle && <p>{subtitle}</p>}</div></div>{children}</section>; }
function Metric({ label, value }) { return <div className="metric"><span>{label}</span><strong>{value}</strong></div>; }
function Badge({ kind = "neutral", children }) { return <span className={`badge ${kind}`}>{children}</span>; }
function Input({ label, ...props }) { return <label>{label}<input {...props} /></label>; }
function PasswordField({ label, visible, onToggle, hint, enforcePolicy = false, ...props }) {
  const inputId = props.id || props.name;
  // Sign-in must accept existing accounts (e.g. Meta reviewer password may predate 12-char signup policy).
  const minLength = enforcePolicy ? PASSWORD_MIN_LENGTH : undefined;
  return <div className='fieldGroup'><label htmlFor={inputId}>{label}</label><span className="passwordWrap"><input {...props} id={inputId} type={visible ? "text" : "password"} minLength={minLength} /><button type="button" onClick={onToggle} aria-label={visible ? "Hide password" : "Show password"}>{visible ? <EyeOff size={17} /> : <Eye size={17} />}</button></span>{hint ? <small className="fieldHint">{hint}</small> : null}</div>;
}
function EmptyState({ text }) { return <div className="emptyState"><CircleAlert size={20} /><span>{text}</span></div>; }
function Pagination({ meta, onChange, label = "Records" }) {
  if (!meta || meta.pages <= 1) return null;
  const first = (meta.page - 1) * meta.pageSize + 1;
  const last = Math.min(meta.page * meta.pageSize, meta.total);
  return <nav className="pagination" aria-label={`${label} pagination`}><span>{label} {first}-{last} of {meta.total}</span><div><button className="secondaryAction" type="button" disabled={meta.page <= 1} onClick={() => onChange(meta.page - 1)}>Previous</button><strong>Page {meta.page} of {meta.pages}</strong><button className="secondaryAction" type="button" disabled={meta.page >= meta.pages} onClick={() => onChange(meta.page + 1)}>Next</button></div></nav>;
}
function DataTable({ headers, children }) {
  const rows = Children.map(children, (row) => {
    if (!isValidElement(row)) return row;
    const cells = Children.map(row.props.children, (cell, index) => isValidElement(cell) ? cloneElement(cell, { "data-label": headers[index] || "" }) : cell);
    return cloneElement(row, {}, cells);
  });
  return <div className="tableWrap"><table><thead><tr>{headers.map((header) => <th key={header}>{header}</th>)}</tr></thead><tbody>{rows}</tbody></table></div>;
}
function ResultMeters({ stats }) {
  const safe = stats && typeof stats === 'object' ? stats : {};
  return (
    <div className="meterGrid">
      <Metric label="Total" value={safe.total || 0} />
      <Metric label="Queued" value={safe.queued || 0} />
      <Metric label="Sent" value={safe.sent || 0} />
      <Metric label="Delivered" value={safe.delivered || 0} />
      <Metric label="Read" value={safe.read || 0} />
      <Metric label="Replies" value={safe.replied || 0} />
      <Metric label="Failed" value={safe.failed || 0} />
    </div>
  );
}
