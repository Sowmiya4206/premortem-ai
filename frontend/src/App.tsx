
import {
  Activity,
  AlertTriangle,
  Brain,
  Database,
  LayoutDashboard,
  Network,
  Settings,
  ShieldCheck,
  Server,
  Zap,
  ArrowUpRight,
  Clock
} from "lucide-react";
import { useEffect, useState } from "react";
import { BrowserRouter, Routes, Route, Link } from "react-router-dom";
import { checkBackend } from "./services/api";
import Simulation from "./pages/Simulation";
import "./App.css";

function Dashboard() {
  const [backendStatus, setBackendStatus] = useState("Checking...");

  useEffect(() => {
    checkBackend()
      .then(() => setBackendStatus("Backend connected"))
      .catch(() => setBackendStatus("Backend offline"));
  }, []);

  return (
    <div className="app-container">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon"><ShieldCheck size={25} /></div>
          <div>
            <h2>PreMortem<span>AI</span></h2>
            <small>INTELLIGENT RISK PLATFORM</small>
          </div>
        </div>

        <p className="nav-label">WORKSPACE</p>
        <nav>
          <Link to="/" className="nav-item active"><LayoutDashboard size={18}/> Dashboard</Link>
          <a className="nav-item"><Network size={18}/> Infrastructure</a>
          <Link to="/simulation" className="nav-item"><Zap size={18}/> Simulations</Link>
          <a className="nav-item"><Brain size={18}/> Memory Insights</a>
        </nav>

        <p className="nav-label">SYSTEM</p>
        <nav>
          <a className="nav-item"><Activity size={18}/> Monitoring</a>
          <a className="nav-item"><Settings size={18}/> Settings</a>
        </nav>

        <div className="sidebar-bottom">
          <div className="user-avatar">S</div>
          <div><strong>Admin User</strong><small>Engineering Workspace</small></div>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div>
            <p className="breadcrumb">WORKSPACE / OVERVIEW</p>
            <h1>Dashboard</h1>
          </div>
          <div className="topbar-right">
            <span className="system-status">
              <span className="status-dot"></span>
              {backendStatus}
            </span>
            <div className="user-avatar">S</div>
          </div>
        </header>

        <section className="welcome-section">
          <div>
            <p className="eyebrow">PROACTIVE FAILURE INTELLIGENCE</p>
            <h2>Anticipate failures. <span>Stay resilient.</span></h2>
            <p>Simulate infrastructure failures and discover risks before they impact your systems.</p>
          </div>
          <div className="welcome-icon"><ShieldCheck size={65}/></div>
        </section>

        <section className="stats-grid">
          <div className="stat-card">
            <div className="stat-heading"><span>Infrastructure Services</span><Server size={19}/></div>
            <h2>03</h2><small>Services registered</small>
          </div>
          <div className="stat-card">
            <div className="stat-heading"><span>Simulations Run</span><Activity size={19}/></div>
            <h2>12</h2><small>Total test scenarios</small>
          </div>
          <div className="stat-card">
            <div className="stat-heading"><span>Critical Risks</span><AlertTriangle size={19}/></div>
            <h2 className="danger-text">01</h2><small>Requires attention</small>
          </div>
          <div className="stat-card">
            <div className="stat-heading"><span>Memory Records</span><Brain size={19}/></div>
            <h2>18</h2><small>Experiences recalled</small>
          </div>
        </section>

        <section className="content-grid">
          <div className="panel infrastructure-panel">
            <div className="panel-heading">
              <div><h3>Infrastructure Overview</h3><p>Service dependency architecture</p></div>
              <span className="live-tag">LIVE VIEW</span>
            </div>
            <div className="dependency-flow">
              <div className="service-node">
                <div className="node-icon"><LayoutDashboard size={21}/></div>
                <div><strong>Frontend</strong><small>nginx · Web Layer</small></div>
                <span className="node-status"></span>
              </div>
              <div className="flow-line"></div>
              <div className="service-node">
                <div className="node-icon"><Server size={21}/></div>
                <div><strong>Backend</strong><small>python · API Layer</small></div>
                <span className="node-status"></span>
              </div>
              <div className="flow-line"></div>
              <div className="service-node failed-node">
                <div className="node-icon"><Database size={21}/></div>
                <div><strong>Database</strong><small>postgres · Data Layer</small></div>
                <span className="failed-status"></span>
              </div>
            </div>
            <p className="graph-note">Illustrative dependency view · Database failure scenario</p>
          </div>

          <div className="panel risk-panel">
            <div className="panel-heading">
              <div><h3>Latest Risk Assessment</h3><p>Database failure scenario</p></div>
              <AlertTriangle color="#ff6b6b" size={21}/>
            </div>
            <div className="risk-score">
              <h2>100<span>%</span></h2>
              <span className="critical-badge">CRITICAL RISK</span>
            </div>
            <div className="progress-track"><div className="progress-fill"></div></div>
            <div className="risk-details"><span>Affected services</span><strong>3 / 3</strong></div>
            <div className="risk-details"><span>Failed component</span><strong>Database</strong></div>
            <div className="risk-recommendation">
              <AlertTriangle size={18}/><p>Immediate mitigation required.</p>
            </div>
          </div>
        </section>

        <section className="panel memory-panel">
          <div className="panel-heading">
            <div className="memory-title">
              <div className="memory-icon"><Brain size={23}/></div>
              <div><h3>Hindsight Memory Intelligence</h3><p>Learning from previous infrastructure experiences</p></div>
            </div>
            <span className="memory-tag">MEMORY ACTIVE</span>
          </div>
          <div className="memory-content">
            <div>
              <small>RECALLED EXPERIENCE</small>
              <h4>Database Recovery Insight</h4>
              <p>Previous experience suggests restarting the database may help restore dependent services.</p>
            </div>
            <div className="memory-action"><span>Historical context available</span><ArrowUpRight size={19}/></div>
          </div>
        </section>

        <footer>
          <span>PreMortem AI · Intelligent Failure Simulation</span>
          <span><Clock size={13}/> Decision support system</span>
        </footer>
      </main>
    </div>
  );
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Dashboard />} />
        <Route path="/simulation" element={<Simulation />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
