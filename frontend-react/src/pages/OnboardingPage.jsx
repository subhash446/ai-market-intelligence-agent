/**
 * OnboardingPage — Split-Canvas Business Workspace Setup (3-step wizard)
 * AI Market Intelligence Agent (AMIA) — React frontend
 *
 * Flow:
 *  1. Auth guard: handled by ProtectedRoute in App.jsx
 *  2. Step 1 — Load industries from GET /industries, select one, preview auto-wired feeds
 *              live in the Workspace Blueprint panel.
 *  3. Step 2 — Enter business profile (Indian B2B defaults), submit POST /business.
 *  4. After POST /business success: cache business → show Step 3 Executive Dossier.
 *  5. Step 3 — Refresh session JWT to embed businessId and enter /dashboard.
 */

import { useCallback, useContext, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { listIndustries, getIndustryMaterials, createBusiness } from '../api/business.api.js';
import { post as apiPost } from '../api/client.js';
import { clearTokens, getRefreshToken, setTokens, setCachedBusiness } from '../auth/auth.js';
import { AuthContext } from '../context/AuthContext.jsx';
import { isEmail } from '../utils/validate.js';
import { getWorkspaceMonogram } from '../utils/format.js';
import { createLatestRequestGuard, runLatestIndustryPreview } from '../utils/requestGuard.js';
import '../styles/pages/onboarding.css';

/* ----------------------------------------------------------------
 * Industry icon map
 * ---------------------------------------------------------------- */
const INDUSTRY_ICONS = {
  'packaged drinking water': 'fa-solid fa-bottle-water',
  'plastic manufacturing':   'fa-solid fa-industry',
  'food & beverage':         'fa-solid fa-utensils',
  'dairy':                   'fa-solid fa-cow',
  'fmcg':                    'fa-solid fa-boxes-stacked',
  'manufacturing':           'fa-solid fa-industry',
  'agriculture':             'fa-solid fa-seedling',
  'construction':            'fa-solid fa-helmet-safety',
  'textile':                 'fa-solid fa-shirt',
};

function getIndustryIcon(name) {
  return INDUSTRY_ICONS[(name ?? '').toLowerCase()] ?? 'fa-solid fa-building';
}

function getFeedBadgeMeta(mat) {
  if (!mat?.hasAutomatedFeed) {
    return {
      variant: 'neutral',
      icon: null,
      label: 'Supplier Quote',
    };
  }
  if (mat.isProxy) {
    const sym = String(mat.defaultExternalSymbol || '').toUpperCase();
    const isCrude = sym.includes('BRENT') || sym.includes('WTI') || sym.includes('CRUDE');
    return {
      variant: 'warning',
      icon: 'fa-solid fa-chart-line',
      label: isCrude ? 'Crude Proxy' : `Proxy: ${mat.defaultExternalSymbol}`,
    };
  }
  return {
    variant: 'info',
    icon: 'fa-solid fa-building-columns',
    label: `Mandi: ${mat.defaultExternalSymbol}`,
  };
}

/* ----------------------------------------------------------------
 * Main component
 * ---------------------------------------------------------------- */
export function OnboardingPage() {
  const navigate = useNavigate();
  const auth = useContext(AuthContext);
  const user = auth?.user ?? null;
  const logout = auth?.logout;
  const refreshUser = auth?.refreshUser;
  const setBusiness = auth?.setBusiness;

  /* ── Step state ─────────────────────────────────────────────── */
  const [currentStep, setCurrentStep] = useState(1); // 1 | 2 | 3

  /* ── Step 1 — Industry & Material Preview ───────────────────── */
  const [industries,           setIndustries]          = useState(null);
  const [industriesError,      setIndustriesError]     = useState(false);
  const [selectedIndustryId,   setSelectedIndustryId]  = useState(null);
  const [selectedIndustryName, setSelectedIndustryName] = useState('');
  const [previewMaterials,     setPreviewMaterials]    = useState([]);
  const [previewLoading,       setPreviewLoading]      = useState(false);
  const [previewError,         setPreviewError]        = useState(false);
  const [previewGuard]         = useState(() => createLatestRequestGuard());
  const industryGridRef = useRef(null);

  /* ── Step 2 — Business details ──────────────────────────────── */
  const [bizName,       setBizName]       = useState('');
  const [contactEmail,  setContactEmail]  = useState('');
  const [contactPhone,  setContactPhone]  = useState('');
  const [address,       setAddress]       = useState('');
  const [step2Errors,   setStep2Errors]   = useState({});
  const [step2FormErr,  setStep2FormErr]  = useState('');
  const [step2409Err,   setStep2409Err]   = useState(false);
  const [creating,      setCreating]      = useState(false);
  const bizNameRef = useRef(null);

  /* ── Step 3 — Confirmation ──────────────────────────────────── */
  const [createdBusiness,  setCreatedBusiness]  = useState(null);
  const [refreshing,       setRefreshing]       = useState(false);
  const [step3Error,       setStep3Error]       = useState('');
  const dashboardBtnRef = useRef(null);

  /* ----------------------------------------------------------------
   * Load industries on mount (Step 1)
   * ---------------------------------------------------------------- */
  const loadIndustries = useCallback(async () => {
    setIndustries(null);
    setIndustriesError(false);
    try {
      const data = await listIndustries();
      setIndustries(data ?? []);
    } catch {
      setIndustriesError(true);
      setIndustries([]);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    listIndustries()
      .then((data) => {
        if (!cancelled) {
          setIndustries(data ?? []);
          setIndustriesError(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setIndustriesError(true);
          setIndustries([]);
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => () => {
    previewGuard.invalidate();
  }, [previewGuard]);

  /* ----------------------------------------------------------------
   * Navigation & sign-out helpers
   * ---------------------------------------------------------------- */
  function goToStep(n) {
    setCurrentStep(n);
    if (typeof window !== 'undefined' && typeof window.scrollTo === 'function') {
      window.scrollTo(0, 0);
    }
  }

  function handleSignOut() {
    if (typeof logout === 'function') {
      logout();
      return;
    }
    clearTokens();
    navigate('/login', { replace: true });
  }

  function handleStep1Continue() {
    if (!selectedIndustryId) return;
    goToStep(2);
    setTimeout(() => bizNameRef.current?.focus(), 0);
  }

  function handleStep2Back() {
    goToStep(1);
  }

  /* ----------------------------------------------------------------
   * Step 2 — Form submission → POST /business
   * ---------------------------------------------------------------- */
  async function handleStep2Submit(e) {
    e.preventDefault();
    setStep2Errors({});
    setStep2FormErr('');
    setStep2409Err(false);

    const trimName    = bizName.trim();
    const trimEmail   = contactEmail.trim();
    const trimPhone   = contactPhone.trim();
    const trimAddress = address.trim();

    const errors = {};

    if (!trimName || trimName.length < 2 || trimName.length > 150) {
      errors.name = 'Business name is required (2–150 characters).';
    }

    if (trimEmail && !isEmail(trimEmail).valid) {
      errors.contactEmail = 'Please enter a valid email address.';
    }

    if (Object.keys(errors).length > 0) {
      setStep2Errors(errors);
      bizNameRef.current?.focus();
      return;
    }

    setCreating(true);

    const body = { name: trimName, industryId: selectedIndustryId };
    if (trimEmail) body.contactEmail = trimEmail;
    if (trimPhone) body.contactPhone = trimPhone;
    if (trimAddress) body.address    = trimAddress;

    try {
      const result = await createBusiness(body);
      setCreatedBusiness(result);

      setCachedBusiness({
        id:         result.id,
        name:       result.name,
        industryId: result.industryId,
      });

      goToStep(3);
      setTimeout(() => dashboardBtnRef.current?.focus(), 0);
    } catch (err) {
      setCreating(false);
      _handleCreateError(err, setStep2Errors, setStep2FormErr, setStep2409Err);
    }
  }

  /* ----------------------------------------------------------------
   * Step 3 — "Enter Dashboard" → token refresh
   * ---------------------------------------------------------------- */
  async function handleGotoDashboard() {
    setStep3Error('');
    setRefreshing(true);

    const refreshToken = getRefreshToken();

    try {
      const res  = await apiPost('/auth/refresh', { refreshToken }, { skipAuth: true });
      const data = res.data;

      if (!data?.accessToken) {
        throw new Error('No access token in refresh response');
      }

      setTokens(data.accessToken, refreshToken);
      if (typeof refreshUser === 'function') {
        refreshUser();
      }

      if (createdBusiness && typeof setBusiness === 'function') {
        setBusiness({
          id:           createdBusiness.id,
          name:         createdBusiness.name,
          industryId:   createdBusiness.industryId,
          industryName: createdBusiness.industryName ?? selectedIndustryName,
        });
      }

      navigate('/dashboard', { replace: true });
    } catch {
      setRefreshing(false);
      setStep3Error('retry_login');
    }
  }

  /* ----------------------------------------------------------------
   * Industry selection + race-safe material preview
   * ---------------------------------------------------------------- */
  function handleSelectIndustry(industry) {
    setSelectedIndustryId(industry.id);
    setSelectedIndustryName(industry.name);

    void runLatestIndustryPreview({
      industryId: industry.id,
      fetchMaterials: getIndustryMaterials,
      guard: previewGuard,
      onStart: () => {
        setPreviewLoading(true);
        setPreviewError(false);
        setPreviewMaterials([]);
      },
      onSuccess: (materials) => {
        setPreviewMaterials(materials);
      },
      onError: () => {
        setPreviewMaterials([]);
        setPreviewError(true);
      },
      onSettled: () => {
        setPreviewLoading(false);
      },
    });
  }

  /* ----------------------------------------------------------------
   * Stepper helper
   * ---------------------------------------------------------------- */
  function isStepComplete(n) {
    return n < currentStep || (currentStep === 3 && n === 3);
  }

  function stepIndicatorClass(n) {
    if (isStepComplete(n)) return 'ob-stepper__item ob-stepper__item--complete';
    if (n === currentStep) return 'ob-stepper__item ob-stepper__item--active';
    return 'ob-stepper__item';
  }

  const step1HelperText = !selectedIndustryId
    ? 'Select an industry to continue'
    : previewLoading
      ? 'Resolving market feeds...'
      : previewError
        ? 'Feed preview unavailable'
        : previewMaterials.length > 0
          ? `${previewMaterials.length} ${previewMaterials.length === 1 ? 'feed' : 'feeds'} ready`
          : 'Custom tracking workspace ready';

  const monogram = getWorkspaceMonogram(bizName, selectedIndustryName);
  const liveBusinessName = bizName.trim() || 'Untitled Workspace';
  const hasPhoneConfigured = contactPhone.trim().length > 0;

  return (
    <div className="onboarding-shell">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      {/* Full-Width Minimal Top Chrome Bar */}
      <header className="ob-topbar" role="banner">
        <div className="ob-topbar__inner">
          <div className="ob-topbar__brand">
            <span className="ob-topbar__emblem" aria-hidden="true">
              <svg width="24" height="24" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
                <rect width="32" height="32" rx="7" fill="#2563eb" />
                <path
                  d="M8 22V15M14 22V10M20 22V17M25 22V13"
                  stroke="#ffffff"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                />
              </svg>
            </span>
            <span className="ob-topbar__wordmark-full">AI Market Intelligence Agent</span>
            <span className="ob-topbar__wordmark-compact" aria-hidden="true">AMIA</span>
            <span className="ob-topbar__divider" aria-hidden="true" />
            <span className="ob-topbar__context font-mono">WORKSPACE SETUP</span>
          </div>

          <div className="ob-topbar__account">
            {user?.email && (
              <span className="ob-topbar__email" title={user.email}>
                {user.email}
              </span>
            )}
            <button
              type="button"
              id="onboarding-signout-btn"
              className="btn btn--ghost btn--sm ob-topbar__signout"
              onClick={handleSignOut}
            >
              <i className="fa-solid fa-arrow-right-from-bracket" aria-hidden="true" />
              <span>Sign out</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main id="main-content" className="ob-main" role="main">
        <div className={`ob-stage${currentStep === 3 ? ' ob-stage--dossier' : ''}`}>

          {/* Precision 3-Step Horizontal Rail */}
          <nav className="ob-stepper" aria-label="Setup progress">
            {[
              { num: 1, code: '01', label: 'Industry' },
              { num: 2, code: '02', label: 'Business Profile' },
              { num: 3, code: '03', label: 'Ready' },
            ].map((item, idx) => {
              const complete = isStepComplete(item.num);
              return (
                <div key={item.num} className="ob-stepper__segment">
                  {idx > 0 && (
                    <span
                      className={`ob-stepper__connector${
                        item.num <= currentStep ? ' ob-stepper__connector--filled' : ''
                      }`}
                      aria-hidden="true"
                    />
                  )}
                  <div
                    id={`indicator-${item.num}`}
                    className={stepIndicatorClass(item.num)}
                    aria-current={currentStep === item.num ? 'step' : undefined}
                  >
                    <span className="ob-stepper__circle" aria-hidden="true">
                      {complete ? (
                        <i className="fa-solid fa-check" />
                      ) : (
                        <span className="font-mono">{item.code}</span>
                      )}
                    </span>
                    <span className="ob-stepper__label">{item.label}</span>
                  </div>
                </div>
              );
            })}
          </nav>

          {currentStep < 3 ? (
            /* ── Split Canvas: Interactive Console + Live Blueprint ── */
            <div className="ob-split">
              <div className="ob-console">
                {/* ── Step 1 — Industry Selection ────────────────── */}
                <section
                  id="step-1"
                  className={`onboarding-step${currentStep === 1 ? ' onboarding-step--active' : ''}`}
                  aria-labelledby="step1-heading"
                >
                  <div className="ob-step-header">
                    <h1 id="step1-heading" className="ob-heading">
                      Configure your market desk
                    </h1>
                    <p className="ob-subtitle">
                      Select your primary industry to auto-wire mandi benchmarks, global proxies, and tracked materials.
                    </p>
                  </div>

                  <div
                    ref={industryGridRef}
                    id="industry-grid"
                    className="industry-grid"
                    role="group"
                    aria-label="Available industries"
                  >
                    <IndustryGrid
                      industries={industries}
                      hasError={industriesError}
                      selectedId={selectedIndustryId}
                      onSelect={handleSelectIndustry}
                      onRetry={loadIndustries}
                    />
                  </div>

                  {/* Mobile-only compact Auto-Wired Material Feeds before Continue */}
                  {selectedIndustryId && (
                    <div className="ob-mobile-feeds">
                      <AutoWiredFeedsPanel
                        selectedIndustryId={selectedIndustryId}
                        selectedIndustryName={selectedIndustryName}
                        previewMaterials={previewMaterials}
                        previewLoading={previewLoading}
                        previewError={previewError}
                        compact
                      />
                    </div>
                  )}

                  <div className="ob-cta-bar">
                    <span className="ob-cta-bar__meta font-mono" aria-live="polite">
                      {step1HelperText}
                    </span>
                    <button
                      type="button"
                      id="step1-continue-btn"
                      className="btn btn--primary ob-continue-btn"
                      disabled={!selectedIndustryId}
                      aria-describedby="step1-heading"
                      onClick={handleStep1Continue}
                    >
                      <span>Continue</span>
                      <i className="fa-solid fa-arrow-right" aria-hidden="true" />
                    </button>
                  </div>
                </section>

                {/* ── Step 2 — Business Profile Form ─────────────── */}
                <section
                  id="step-2"
                  className={`onboarding-step${currentStep === 2 ? ' onboarding-step--active' : ''}`}
                  aria-labelledby="step2-heading"
                >
                  <div className="ob-step-header">
                    <h1 id="step2-heading" className="ob-heading">
                      Business profile
                    </h1>
                    <p className="ob-subtitle">
                      Set workspace identity and delivery contacts for automated price alerts and morning digests.
                    </p>
                  </div>

                  {step2FormErr && (
                    <div className="form-alert form-alert--error form-alert--visible" role="alert" aria-live="assertive">
                      <i className="fa-solid fa-circle-exclamation" aria-hidden="true" />
                      <span className="form-alert__message">{step2FormErr}</span>
                    </div>
                  )}

                  {step2409Err && (
                    <div className="form-alert form-alert--error form-alert--visible" role="alert" aria-live="assertive">
                      <i className="fa-solid fa-circle-exclamation" aria-hidden="true" />
                      <span className="form-alert__message">
                        You already have a business profile.{' '}
                        <a
                          href="/dashboard"
                          onClick={(e) => {
                            e.preventDefault();
                            navigate('/dashboard');
                          }}
                        >
                          Enter Dashboard
                        </a>
                      </span>
                    </div>
                  )}

                  <form
                    id="ob-form"
                    className="ob-form-card"
                    onSubmit={handleStep2Submit}
                    noValidate
                    autoComplete="on"
                  >
                    <div className="form-group">
                      <label className="form-label form-label--required" htmlFor="ob-business-name">
                        Business name
                      </label>
                      <input
                        ref={bizNameRef}
                        type="text"
                        id="ob-business-name"
                        name="name"
                        className={`form-control ob-input${step2Errors.name ? ' form-control--error' : ''}`}
                        placeholder="e.g. Sharma Polymers Pvt. Ltd."
                        autoComplete="organization"
                        maxLength={150}
                        required
                        aria-required="true"
                        aria-describedby="ob-business-name-error"
                        value={bizName}
                        onChange={(e) => {
                          setBizName(e.target.value);
                          setStep2Errors((prev) => {
                            const next = { ...prev };
                            delete next.name;
                            return next;
                          });
                          setStep2FormErr('');
                        }}
                      />
                      {step2Errors.name && (
                        <p id="ob-business-name-error" className="form-error form-error--visible" role="alert" aria-live="polite">
                          {step2Errors.name}
                        </p>
                      )}
                    </div>

                    <div className="form-group">
                      <label className="form-label" htmlFor="ob-contact-email">
                        Contact email <span className="form-label__optional">(optional)</span>
                      </label>
                      <input
                        type="email"
                        id="ob-contact-email"
                        name="contactEmail"
                        className={`form-control ob-input${step2Errors.contactEmail ? ' form-control--error' : ''}`}
                        placeholder="procurement@sharmapolymers.in"
                        autoComplete="email"
                        inputMode="email"
                        aria-describedby="ob-contact-email-error"
                        value={contactEmail}
                        onChange={(e) => {
                          setContactEmail(e.target.value);
                          setStep2Errors((prev) => {
                            const next = { ...prev };
                            delete next.contactEmail;
                            return next;
                          });
                          setStep2FormErr('');
                        }}
                      />
                      {step2Errors.contactEmail && (
                        <p id="ob-contact-email-error" className="form-error form-error--visible" role="alert" aria-live="polite">
                          {step2Errors.contactEmail}
                        </p>
                      )}
                    </div>

                    <div className="form-group">
                      <label className="form-label" htmlFor="ob-contact-phone">
                        WhatsApp / Contact phone <span className="form-label__optional">(optional)</span>
                      </label>
                      <input
                        type="tel"
                        id="ob-contact-phone"
                        name="contactPhone"
                        className="form-control ob-input font-mono"
                        placeholder="+91 98765 43210"
                        autoComplete="tel"
                        value={contactPhone}
                        onChange={(e) => setContactPhone(e.target.value)}
                      />
                      <p className="form-hint">
                        Used for 7:00 AM WhatsApp morning digests &amp; two-way quote copilot.
                      </p>
                    </div>

                    <div className="form-group">
                      <label className="form-label" htmlFor="ob-address">
                        Plant / Office address <span className="form-label__optional">(optional)</span>
                      </label>
                      <textarea
                        id="ob-address"
                        name="address"
                        className="form-control form-control--textarea ob-input ob-textarea"
                        placeholder="Plot 14, Sector 62, Noida, UP 201309"
                        rows={3}
                        maxLength={500}
                        autoComplete="street-address"
                        value={address}
                        onChange={(e) => setAddress(e.target.value)}
                      />
                    </div>

                    <div className="ob-form-actions">
                      <button
                        type="button"
                        id="step2-back-btn"
                        className="btn btn--ghost"
                        onClick={handleStep2Back}
                      >
                        <i className="fa-solid fa-arrow-left" aria-hidden="true" />
                        <span>Back</span>
                      </button>
                      <button
                        type="submit"
                        id="ob-create-btn"
                        className={`btn btn--primary${creating ? ' btn--loading' : ''}`}
                        disabled={creating}
                      >
                        <span>Create Workspace</span>
                      </button>
                    </div>
                  </form>
                </section>
              </div>

              {/* ── Sticky Right Column — Live Workspace Blueprint ── */}
              <aside className="ob-blueprint-aside" aria-label="Live Workspace Blueprint">
                <div className="ob-blueprint">
                  <div className="ob-blueprint__top">
                    <div className="ob-blueprint__eyebrow">
                      <span className="ob-blueprint__desk font-mono">YOUR AMIA DESK</span>
                      <span className="ob-blueprint__tag font-mono">LIVE BLUEPRINT</span>
                    </div>
                    <div className="ob-blueprint__status font-mono">
                      <span
                        className={`ob-blueprint__dot${
                          selectedIndustryId ? ' ob-blueprint__dot--active' : ''
                        }`}
                        aria-hidden="true"
                      />
                      <span>{selectedIndustryId ? 'READY' : 'AWAITING'}</span>
                    </div>
                  </div>

                  {/* Dynamic Workspace Identity Block */}
                  <div className="ob-blueprint__identity">
                    <div className="ob-blueprint__monogram font-mono" aria-hidden="true">
                      {monogram}
                    </div>
                    <div className="ob-blueprint__identity-meta">
                      <div className="ob-blueprint__biz-name">{liveBusinessName}</div>
                      <div className="ob-blueprint__industry-row">
                        <span
                          className={`ob-blueprint__industry-pill${
                            selectedIndustryName ? ' ob-blueprint__industry-pill--set' : ''
                          }`}
                        >
                          <i className={getIndustryIcon(selectedIndustryName)} aria-hidden="true" />
                          <span>{selectedIndustryName || 'Select an industry'}</span>
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Auto-Wired Material Feeds Panel */}
                  <div className="ob-blueprint__section">
                    <div className="ob-blueprint__section-head">
                      <span className="ob-blueprint__section-title font-mono">AUTO-WIRED MATERIAL FEEDS</span>
                      {selectedIndustryId && !previewLoading && (
                        <span className="ob-blueprint__count font-mono">
                          {previewMaterials.length}
                        </span>
                      )}
                    </div>

                    <AutoWiredFeedsPanel
                      selectedIndustryId={selectedIndustryId}
                      selectedIndustryName={selectedIndustryName}
                      previewMaterials={previewMaterials}
                      previewLoading={previewLoading}
                      previewError={previewError}
                    />
                  </div>

                  {/* Alert & Digest Routing Preview Footer */}
                  <div className="ob-blueprint__footer">
                    <div className="ob-blueprint__section-title font-mono">ALERT &amp; DIGEST ROUTING</div>
                    <div className="ob-routing-list">
                      <div className="ob-routing-row">
                        <span className="ob-routing-row__label">
                          <i className="fa-solid fa-envelope" aria-hidden="true" />
                          <span>Email Digest</span>
                        </span>
                        <span className="ob-routing-pill ob-routing-pill--ready font-mono">Ready</span>
                      </div>
                      <div className="ob-routing-row">
                        <span className="ob-routing-row__label">
                          <i className="fa-brands fa-whatsapp" aria-hidden="true" />
                          <span>WhatsApp Alerts &amp; Copilot</span>
                        </span>
                        <span
                          className={`ob-routing-pill font-mono ${
                            hasPhoneConfigured ? 'ob-routing-pill--configured' : 'ob-routing-pill--optional'
                          }`}
                        >
                          {hasPhoneConfigured ? 'Configured' : 'Optional'}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </aside>
            </div>
          ) : (
            /* ── Step 3 — Centered Executive Dossier ─────────────── */
            <section
              id="step-3"
              className="onboarding-step onboarding-step--active"
              aria-labelledby="step3-heading"
            >
              <div className="ob-dossier">
                <div className="ob-dossier__icon" aria-hidden="true">
                  <i className="fa-solid fa-check" />
                </div>

                <h1 id="step3-heading" className="ob-dossier__title">
                  Workspace ready
                </h1>

                <p className="ob-dossier__subtitle" aria-live="polite">
                  <strong id="ob-created-name">{createdBusiness?.name ?? ''}</strong> is live with{' '}
                  <strong id="ob-materials-count">{String(createdBusiness?.materialsGenerated ?? 0)}</strong>{' '}
                  tracked materials.
                </p>

                {createdBusiness?.materials && createdBusiness.materials.length > 0 && (
                  <div className="ob-dossier__table-wrap">
                    <div className="ob-dossier__table-header font-mono">
                      <span>CONFIGURED MATERIALS</span>
                      <span>FEED SOURCE</span>
                    </div>
                    <div className="ob-dossier__table-body">
                      {createdBusiness.materials.map((m) => (
                        <div key={m.id} className="ob-dossier__row">
                          <div className="ob-dossier__mat">
                            <span className="ob-dossier__mat-name">{m.name}</span>
                            <span className="ob-dossier__mat-unit font-mono">({m.unit})</span>
                          </div>
                          <div className="ob-dossier__badge-col">
                            {m.hasAutomatedFeed ? (
                              <span className="badge badge--info ob-feed-pill font-mono">
                                <i className="fa-solid fa-bolt" aria-hidden="true" />
                                <span>Automated ({m.externalSymbol})</span>
                              </span>
                            ) : (
                              <span className="badge badge--neutral ob-feed-pill font-mono">
                                Supplier Quote
                              </span>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {step3Error === 'retry_login' && (
                  <div className="form-alert form-alert--error form-alert--visible ob-dossier__alert" role="alert" aria-live="assertive">
                    <i className="fa-solid fa-circle-exclamation" aria-hidden="true" />
                    <span className="form-alert__message">
                      Failed to refresh your session. Please{' '}
                      <a
                        href="/login"
                        onClick={(e) => {
                          e.preventDefault();
                          navigate('/login');
                        }}
                      >
                        sign in again
                      </a>
                      .
                    </span>
                  </div>
                )}

                <button
                  ref={dashboardBtnRef}
                  type="button"
                  id="ob-goto-dashboard-btn"
                  className={`btn btn--primary btn--full btn--lg ob-dossier__cta${refreshing ? ' btn--loading' : ''}`}
                  disabled={refreshing}
                  onClick={handleGotoDashboard}
                >
                  <span>Enter Dashboard</span>
                  <i className="fa-solid fa-arrow-right" aria-hidden="true" />
                </button>
              </div>
            </section>
          )}
        </div>
      </main>
    </div>
  );
}

/* ----------------------------------------------------------------
 * AutoWiredFeedsPanel — shared feed preview for Blueprint & Mobile
 * ---------------------------------------------------------------- */
function AutoWiredFeedsPanel({
  selectedIndustryId,
  selectedIndustryName,
  previewMaterials,
  previewLoading,
  previewError,
  compact = false,
}) {
  if (!selectedIndustryId) {
    return (
      <div className="ob-blueprint__empty">
        <i className="fa-solid fa-layer-group ob-blueprint__empty-icon" aria-hidden="true" />
        <p className="ob-blueprint__empty-text">
          Select an industry on the left to preview automated mandi benchmarks, global proxies, and tracked materials.
        </p>
      </div>
    );
  }

  if (previewLoading) {
    return (
      <div className="ob-blueprint__loading" role="status">
        <i className="fa-solid fa-spinner fa-spin" aria-hidden="true" />
        <span>Loading {selectedIndustryName} feeds...</span>
      </div>
    );
  }

  if (previewError) {
    return (
      <p className="onboarding-preview-error" role="alert">
        Could not load materials preview for this industry. Select the industry card again to retry.
      </p>
    );
  }

  if (previewMaterials.length === 0) {
    return (
      <p className="ob-blueprint__note">
        {selectedIndustryName === 'FMCG'
          ? 'FMCG is configured as a flexible generic template. Add custom materials tailored to your product lines after setup.'
          : 'No default materials pre-configured. Custom materials can be added from the Materials workspace.'}
      </p>
    );
  }

  return (
    <div
      className={`ob-feed-list${compact ? ' ob-feed-list--compact' : ''}`}
      style={{ borderColor: 'var(--color-border)' }}
    >
      {previewMaterials.map((mat) => {
        const badge = getFeedBadgeMeta(mat);
        return (
          <div
            key={mat.name}
            className="ob-feed-row"
            style={{
              backgroundColor: 'var(--color-bg-elevated)',
              borderColor: 'var(--color-border)',
            }}
          >
            <div className="ob-feed-row__main">
              <div className="ob-feed-row__title-line">
                <span className="ob-feed-row__name">{mat.name}</span>
                <span className="ob-feed-row__unit font-mono">
                  {mat.defaultUnit || mat.unit}
                </span>
              </div>
              {mat.disclaimer && (
                <span className="ob-feed-row__desc">{mat.disclaimer}</span>
              )}
            </div>
            <div className="ob-feed-row__badge">
              <span className={`badge badge--${badge.variant} ob-feed-pill font-mono`}>
                {badge.icon && <i className={badge.icon} aria-hidden="true" />}
                <span>{badge.label}</span>
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
}

/* ----------------------------------------------------------------
 * IndustryGrid — Step 1 architectural industry cards
 * ---------------------------------------------------------------- */
function IndustryGrid({ industries, hasError, selectedId, onSelect, onRetry }) {
  if (industries === null) {
    return (
      <>
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="industry-card-skeleton skeleton" aria-hidden="true" />
        ))}
      </>
    );
  }

  if (hasError || industries.length === 0) {
    return (
      <div className="error-state">
        <div className="error-state__icon">
          <i className="fa-solid fa-circle-exclamation" aria-hidden="true" />
        </div>
        <h3 className="error-state__title">Could not load industries</h3>
        <p className="error-state__message">
          {hasError
            ? 'Please check your connection and try again.'
            : 'No industries available. Please try again.'}
        </p>
        <div className="error-state__action">
          <button type="button" className="btn btn--secondary btn--sm" onClick={onRetry}>
            Try again
          </button>
        </div>
      </div>
    );
  }

  return (
    <>
      {industries.map((industry) => {
        const selected = selectedId === industry.id;
        return (
          <button
            key={industry.id}
            type="button"
            className={`industry-card${selected ? ' industry-card--selected' : ''}`}
            aria-pressed={selected}
            data-industry-id={industry.id}
            onClick={() => onSelect(industry)}
          >
            <div className="industry-card__top">
              <span className="industry-card__icon" aria-hidden="true">
                <i className={getIndustryIcon(industry.name)} />
              </span>
              {selected && (
                <span className="industry-card__check" aria-hidden="true">
                  <i className="fa-solid fa-check" />
                </span>
              )}
            </div>
            <span className="industry-card__name">{industry.name}</span>
            <span className="industry-card__description">{industry.description ?? ''}</span>
          </button>
        );
      })}
    </>
  );
}

/* ----------------------------------------------------------------
 * Error handler for POST /business
 * ---------------------------------------------------------------- */
function _handleCreateError(err, setErrors, setFormErr, set409) {
  if (!err?.status) {
    setFormErr('Could not connect to the server. Check your connection.');
    return;
  }
  switch (err.status) {
    case 409:
      set409(true);
      break;
    case 400:
      if (err.details && Array.isArray(err.details)) {
        const fe = {};
        err.details.forEach((d) => {
          if (d.field === 'name')         fe.name         = 'Business name is required (2–150 characters).';
          if (d.field === 'contactEmail') fe.contactEmail = 'Please enter a valid email address.';
        });
        setErrors(fe);
      } else {
        setFormErr(err.message || 'Please check your details and try again.');
      }
      break;
    default:
      setFormErr('Something went wrong. Please try again.');
  }
}
