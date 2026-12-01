import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BarChart3, Bell, ChevronDown, Filter, Info, LogOut, RefreshCw, Search,
} from 'lucide-react';
import { initialParameters, initialSystems, spareParts, systemForId } from './data/monitoring.js';
import ParameterCard from './components/ParameterCard.jsx';
import RefillChart from './components/RefillChart.jsx';
import NotificationPopover from './components/NotificationPopover.jsx';
import InvestigationDialog from './components/InvestigationDialog.jsx';
import AttentionOverlay from './components/AttentionOverlay.jsx';
import { lifeJourney } from './data/lifeJourney.js';

const clockTime = () => new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', second: '2-digit' }).toLowerCase();
const parameterNames = initialParameters.map(({ id }) => id);

function createChartData() {
  const weights = [0, 0, 98, 0, 120, 0, 0, 0, 0, 214, 18, 0, 25, 0, 28, 0, 0, 20, 0, 22, 0, 0, 23, 0, 18, 0, 24, 0, 17, 0, 95, 0, 18, 0, 0, 0];
  return weights.map((weight, index) => {
    const date = new Date();
    date.setDate(date.getDate() - (weights.length - index - 1));
    return {
      date: `${date.getDate()} ${date.toLocaleString('en', { month: 'short' })} ${index % 2 ? '06:25 pm' : '06:41 am'}`,
      cycles: index === 15 ? 1180 : index % 7 === 2 ? 72 : 0,
      weight,
    };
  });
}

function formatEvents(events) {
  return events.slice(0, 5);
}

export default function App() {
  const [systems, setSystems] = useState(() => initialSystems.map((system) => ({
    ...system,
    status: system.health < 80 ? 'Critical' : system.health < 89 ? 'Warning' : 'Healthy',
    updatedAt: clockTime(),
  })));
  const [parameters, setParameters] = useState(initialParameters);
  const [updatedAt, setUpdatedAt] = useState(clockTime());
  const [chartData, setChartData] = useState(createChartData);
  const [notifications, setNotifications] = useState([]);
  const [events, setEvents] = useState([
    { id: 1, time: 'now', system: 'PLC Monitoring', message: 'Demo telemetry initialized' },
    { id: 2, time: 'now', system: 'Gateway Monitoring', message: 'Simulated heartbeat received' },
    { id: 3, time: 'now', system: 'Dashboard Monitoring', message: 'No production connection active' },
  ]);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [filterTab, setFilterTab] = useState('Time Range');
  const [timeRange, setTimeRange] = useState('Yesterday');
  const [search, setSearch] = useState('');
  const [selectedParameters, setSelectedParameters] = useState(parameterNames);
  const [appliedParameters, setAppliedParameters] = useState(parameterNames);
  const [activeNotification, setActiveNotification] = useState(null);
  const [journeyStep, setJourneyStep] = useState(0);
  const [attentionNotice, setAttentionNotice] = useState(null);
  const [smsStatus, setSmsStatus] = useState(null);
  const [sending, setSending] = useState(false);
  const [sendResult, setSendResult] = useState(null);
  const systemsRef = useRef(systems);
  const attentionTimerRef = useRef(null);
  const attentionActiveRef = useRef(false);

  const addEvent = useCallback((event) => {
    setEvents((current) => [{ ...event, id: Date.now() + Math.random(), time: clockTime() }, ...current].slice(0, 12));
  }, []);

  useEffect(() => {
    const timer = window.setInterval(() => {
      if (attentionActiveRef.current) return;
      const current = systemsRef.current;
      const next = current.map((system) => {
        const change = Math.random() > 0.58 ? (Math.random() > 0.5 ? 1 : -1) : 0;
        const health = Math.min(99, Math.max(78, system.health + change));
        return {
          ...system,
          health,
          response: Math.max(18, system.response + Math.round(Math.random() * 18 - 9)),
          status: health < 80 ? 'Critical' : health < 89 ? 'Warning' : 'Healthy',
          updatedAt: clockTime(),
        };
      });
      systemsRef.current = next;
      setSystems(next);
      setUpdatedAt(clockTime());

      setParameters((currentParameters) => currentParameters.map((parameter) => {
        if (parameter.id === 'utility') return { ...parameter, value: (26.5 + Math.random() * 1.8).toFixed(2) };
        if (parameter.id === 'production') return { ...parameter, value: (294.44 + Math.random() * 0.01).toFixed(3) };
        if (parameter.id === 'energy') return { ...parameter, value: (Math.random() * 0.03).toFixed(1) };
        if (parameter.id === 'cycles') return { ...parameter, value: (2772 + Math.floor(Math.random() * 4)).toLocaleString('en-US') };
        return parameter;
      }));

      setChartData((current) => {
        const lastIndex = current.length - 1;
        const nextData = [...current];
        nextData[lastIndex] = { ...nextData[lastIndex], cycles: Math.random() > 0.8 ? Math.floor(Math.random() * 26) : 0 };
        return nextData;
      });
    }, 2500);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => () => window.clearTimeout(attentionTimerRef.current), []);

  const visibleParameters = useMemo(() => parameters.filter((parameter) => (
    appliedParameters.includes(parameter.id)
    && `${parameter.label} ${parameter.value}`.toLowerCase().includes(search.toLowerCase())
  )), [parameters, appliedParameters, search]);

  const activeAlerts = systems.filter((system) => system.status !== 'Healthy').length;
  const averageHealth = Math.round(systems.reduce((total, system) => total + system.health, 0) / systems.length);
  const unreadCount = notifications.filter((notification) => !notification.sent).length;

  const createNotification = (parameter) => {
    const system = systemForId(parameter.systemId);
    const notification = {
      id: `${Date.now()}-${Math.random()}`,
      parameterId: parameter.id,
      parameterLabel: parameter.label,
      systemId: parameter.systemId,
      systemName: system?.name ?? 'Dashboard Monitoring',
      time: clockTime(),
      sent: false,
    };
    setNotifications((current) => [notification, ...current]);
    addEvent({ system: notification.systemName, message: `Investigation required · ${parameter.label}` });
  };

  const createSystemNotification = (system) => {
    const linkedParameter = initialParameters.find((parameter) => parameter.systemId === system.id);
    if (linkedParameter) triggerAttention({ ...linkedParameter, label: system.name });
  };

  const triggerAttention = (parameter) => {
    createNotification(parameter);
    window.clearTimeout(attentionTimerRef.current);
    attentionActiveRef.current = true;
    setAttentionNotice({ id: Date.now(), label: parameter.label });

    try {
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
        const announcement = new SpeechSynthesisUtterance('Attention! Multiple system alerts detected. Investigation required.');
        announcement.rate = 0.94;
        window.speechSynthesis.speak(announcement);
      }
    } catch (error) {
      console.error('The demo attention announcement could not be played.', error);
    }

    attentionTimerRef.current = window.setTimeout(() => {
      attentionActiveRef.current = false;
      setAttentionNotice(null);
    }, 5000);
  };

  const openInvestigation = (notification) => {
    setActiveNotification(notification);
    setJourneyStep(0);
    setNotificationsOpen(false);
    setSendResult(null);
  };

  const advanceJourney = () => {
    const event = lifeJourney[journeyStep];
    if (!event) return;
    addEvent({ system: 'Life Journey Investigation', message: `Event ${String(journeyStep + 1).padStart(2, '0')} reviewed · ${event.title}` });
    setJourneyStep((step) => Math.min(step + 1, lifeJourney.length));
  };

  useEffect(() => {
    if (!activeNotification) return undefined;
    let active = true;
    fetch('/api/sms/status')
      .then(async (response) => {
        const result = await response.json();
        if (!response.ok) throw new Error(result.message || 'SMS status is unavailable.');
        return result;
      })
      .then((result) => { if (active) setSmsStatus(result); })
      .catch((error) => {
        if (active) setSmsStatus({ configured: false, message: error.message || 'Could not reach the local SMS service.' });
      });
    return () => { active = false; };
  }, [activeNotification]);

  const sendInvestigationSms = async () => {
    if (!activeNotification || sending) return;
    setSending(true);
    setSendResult(null);
    try {
      const response = await fetch('/api/sms/investigate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ journeyId: activeNotification.id, completedEvents: lifeJourney.length }),
      });
      const result = await response.json();
      if (!response.ok) {
        const error = new Error(result.message || `SMS request failed (${response.status}).`);
        error.code = result.code;
        error.moreInfo = result.moreInfo;
        throw error;
      }
      setSendResult({ success: true, messageSid: result.messageSid });
      setNotifications((current) => current.map((notification) => (
        notification.id === activeNotification.id ? { ...notification, sent: true } : notification
      )));
      addEvent({ system: activeNotification.systemName, message: `Demo investigation SMS sent · ${activeNotification.parameterLabel}` });
    } catch (error) {
      setSendResult({
        error: error.message || 'SMS could not be sent. Check the Twilio trial configuration and try again.',
        code: error.code,
        moreInfo: error.moreInfo,
      });
    } finally {
      setSending(false);
    }
  };

  const refresh = () => {
    const refreshed = systemsRef.current.map((system) => ({
      ...system,
      response: Math.max(18, system.response + Math.round(Math.random() * 24 - 12)),
      updatedAt: clockTime(),
    }));
    systemsRef.current = refreshed;
    setSystems(refreshed);
    setUpdatedAt(clockTime());
    addEvent({ system: 'Dashboard Monitoring', message: 'Demo values refreshed manually' });
  };

  const toggleParameter = (id) => {
    setSelectedParameters((current) => current.includes(id)
      ? current.filter((value) => value !== id)
      : [...current, id]);
  };

  const applyFilters = () => {
    setAppliedParameters(selectedParameters);
    setFiltersOpen(false);
  };

  return (
    <div className="dashboard-shell">
      <aside className="sidebar">
        <div className="logo-mark" aria-label="Tumblast"><span>SS'EC</span></div>
        <nav className="sidebar-nav" aria-label="Dashboard navigation">
          <button className="sidebar-item active" aria-label="Dashboard" title="Dashboard" onClick={() => document.getElementById('dashboard-home')?.scrollIntoView({ behavior: 'smooth' })}>1</button>
          <button className={`sidebar-item filter-nav ${filtersOpen ? 'active' : ''}`} aria-label="Filters" title="Filters" onClick={() => setFiltersOpen((open) => !open)}><Filter size={17} /></button>
        </nav>
        <button className="sidebar-user" aria-label="Demo profile">D</button>
      </aside>

      <main className="dashboard-main" id="dashboard-home">
        <header className="topbar">
          <div className="page-title"><h1>Tumblast</h1><span className="demo-label"><i /> DEMO DATA</span></div>
          <div className="topbar-right">
            <div className="machine-chip" aria-hidden="true"><span>●</span><BarChart3 size={15} /></div>
            <div className="notification-anchor">
              <button className={`topbar-icon ${unreadCount ? 'has-notifications' : ''}`} aria-label={`Notifications${unreadCount ? `, ${unreadCount} new` : ''}`} aria-expanded={notificationsOpen} onClick={() => setNotificationsOpen((open) => !open)}>
                <Bell size={19} />{unreadCount > 0 && <span className="bell-count">{unreadCount > 9 ? '9+' : unreadCount}</span>}
              </button>
              {notificationsOpen && <NotificationPopover notifications={notifications} onInvestigate={openInvestigation} onClose={() => setNotificationsOpen(false)} />}
            </div>
            <div className="account-profile"><div><strong>Doiter 1</strong><span>demo@local</span></div><b>Admin</b></div>
            <button className="topbar-icon logout-button" aria-label="Exit demo" title="Exit demo" onClick={() => { setNotificationsOpen(false); setFiltersOpen(false); }}><LogOut size={18} /></button>
          </div>
        </header>

        <div className="dashboard-content">
          <section className="machine-status-panel" aria-label="Machine status">
            <div className="machine-label">
              <span>Machine Status</span>
              <span className="machine-status-badge"><i /> {activeAlerts ? 'Monitoring' : 'Running'}</span>
              <time>{updatedAt}</time>
            </div>
            <div className="system-health-line">
              {systems.map((system) => (
                <button key={system.id} className={`system-health-chip ${system.status.toLowerCase()}`} title={`${system.name}: ${system.health}% health · ${system.response} ms · ${system.status} · updated ${system.updatedAt}`} onClick={() => createSystemNotification(system)}>
                  <i />{system.name.replace(' Monitoring', '')} <b>{system.health}%</b><small>{system.response} ms</small>
                </button>
              ))}
              <span className="overall-health">Overall health <strong>{averageHealth}%</strong></span>
            </div>
          </section>

          <div className="section-rule-heading">
            <h2>Lifetime Parameters</h2>
            <div className="section-actions">
              <label className="search-field"><Search size={14} /><input value={search} onChange={(event) => setSearch(event.target.value)} aria-label="Search parameters" placeholder="Search parameters" /></label>
              <button className={`filter-button ${filtersOpen ? 'active' : ''}`} onClick={() => setFiltersOpen((open) => !open)}><Filter size={15} /> Filters <ChevronDown size={14} /></button>
              <span className="last-updated">Last updated {updatedAt}</span>
              <button className="refresh-button" onClick={refresh} aria-label="Refresh dashboard" title="Refresh dashboard"><RefreshCw size={17} /></button>
            </div>
          </div>

          {filtersOpen && (
            <section className="filters-panel" aria-label="Dashboard filters">
              <div className="filters-main">
                <h3>Filters</h3>
                <div className="filter-tabs" role="tablist">
                  {['Time Range', 'Cycle Range', 'Item'].map((tab) => <button key={tab} role="tab" aria-selected={filterTab === tab} className={filterTab === tab ? 'active' : ''} onClick={() => setFilterTab(tab)}>{tab}</button>)}
                </div>
                {filterTab === 'Time Range' && (
                  <div className="range-options">{['Hour', 'Shift', 'Yesterday', 'Week', 'Month', 'Year', 'Custom'].map((range) => <button className={timeRange === range ? 'active' : ''} key={range} onClick={() => setTimeRange(range)}>{range}</button>)}</div>
                )}
                {filterTab === 'Cycle Range' && <p className="filter-help">Demo cycle range: 2,772 completed blast cycles.</p>}
                {filterTab === 'Item' && <p className="filter-help">Choose which lifetime parameter tiles to display.</p>}
                <button className="apply-filter-button" onClick={applyFilters}>Apply Filter</button>
              </div>
              <div className="parameter-choices">
                <div className="parameter-choices-heading">Parameters <b>{selectedParameters.length}/{initialParameters.length}</b></div>
                <div className="parameter-checkboxes">
                  {parameters.map((parameter) => <label key={parameter.id}><input type="checkbox" checked={selectedParameters.includes(parameter.id)} onChange={() => toggleParameter(parameter.id)} />{parameter.label}</label>)}
                </div>
                <div className="parameter-choice-actions"><button onClick={() => setSelectedParameters(parameterNames)}>Select All</button><button onClick={() => setSelectedParameters([])}>Clear All</button></div>
              </div>
            </section>
          )}

          <div className="parameter-grid">
            {visibleParameters.map((parameter) => (
              <ParameterCard key={parameter.id} parameter={parameter} updatedAt={updatedAt} onClick={() => triggerAttention(parameter)} />
            ))}
            {visibleParameters.length === 0 && <div className="empty-parameters">No parameters match the selected search and filters.</div>}
          </div>

          <section className="chart-section">
            <div className="chart-heading">
              <div><h3>Blast Cycles per Refill Interval</h3><p>Cycles completed between consecutive refills. <span>· DEMO DATA</span></p></div>
              <div className="chart-range"><span>{timeRange}</span><ChevronDown size={14} /></div>
            </div>
            <RefillChart data={chartData} onBarClick={() => triggerAttention(initialParameters.find((parameter) => parameter.id === 'cycles'))} />
          </section>

          <section className="industrial-section">
            <h3>Impeller Current</h3>
            <div className="info-banner"><Info size={18} /><span>No impeller current readings for this machine yet. Energy figures are simulated demo values.</span></div>
          </section>

          <section className="industrial-section spare-section">
            <div className="spare-heading"><div><h3>Spare Part Life</h3><p>Run hours / replacement limit</p></div><span className="demo-subtle">SIMULATED VALUES</span></div>
            <div className="spare-table-wrap">
              <table className="spare-table">
                <thead><tr><th>Spare Part</th><th>Impeller 1</th><th>Life used</th></tr></thead>
                <tbody>{spareParts.map((part) => <tr key={part.name}><td>{part.name}</td><td>{part.hours} hrs / {part.limit}.0 hrs</td><td><div className="part-progress"><span style={{ width: `${Math.min(100, (part.hours / part.limit) * 100)}%` }} /></div></td></tr>)}</tbody>
              </table>
            </div>
          </section>

          <section className="events-section">
            <div className="events-heading"><h3>Recent Events</h3><span>DEMO ACTIVITY</span></div>
            <div className="events-list">{formatEvents(events).map((event) => <div className="event-row" key={event.id}><time>{event.time}</time><strong>{event.system}</strong><span>{event.message}</span></div>)}</div>
          </section>

          <footer className="dashboard-footer"><span>All displayed readings are simulated <b>DEMO DATA</b> — no production systems are connected.</span><span>Last updated {updatedAt}</span></footer>
        </div>
      </main>

      {activeNotification && (
        <InvestigationDialog
          notification={activeNotification}
          smsStatus={smsStatus}
          sending={sending}
          sendResult={sendResult}
          journey={lifeJourney}
          journeyStep={journeyStep}
          onNextEvent={advanceJourney}
          onSend={sendInvestigationSms}
          onClose={() => { if (!sending) { setActiveNotification(null); setSendResult(null); setJourneyStep(0); } }}
        />
      )}
      {attentionNotice && <AttentionOverlay key={attentionNotice.id} label={attentionNotice.label} />}
    </div>
  );
}
