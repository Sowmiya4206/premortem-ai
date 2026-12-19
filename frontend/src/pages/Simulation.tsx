
import { useState, useEffect } from "react";
import API from "../services/api";
import "./Simulation.css";

import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
} from "@xyflow/react";

import "@xyflow/react/dist/style.css";
import jsPDF from "jspdf";
function Simulation() {
  const [file, setFile] = useState<File | null>(null);
  const [failedService, setFailedService] = useState("database");
  const [result, setResult] = useState<any>(null);
  const [graph, setGraph] = useState<any>(null);
  const [comparison, setComparison] = useState<any>(null);
  const [compareLoading, setCompareLoading] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [propagationStep, setPropagationStep] = useState(0);

  // Automatic Failure Propagation
  useEffect(() => {
    if (!result) return;

    const affectedCount =
      result.simulation.affected_services.length;

    if (propagationStep >= affectedCount) return;

    const timer = setTimeout(() => {
      setPropagationStep((prev) => prev + 1);
    }, 1000);

    return () => clearTimeout(timer);
  }, [result, propagationStep]);

  const graphNodes = graph
    ? graph.nodes.map((service: string, index: number) => {
        const isFailed =
  result?.simulation?.failed_service === service &&
  propagationStep >= 1;

        const affectedServices =
  result?.simulation?.affected_services || [];

const isAffected =
  affectedServices.includes(service) &&
  affectedServices.indexOf(service) < propagationStep;

        return {
          id: service,
          position: {
            x: 100 + index * 280,
            y: 120,
          },
          data: {
            label: `${service.toUpperCase()} ${
  isFailed
    ? "🔴 FAILED"
    : isAffected
    ? "🟠 IMPACTED"
    : "🟢 HEALTHY"
}`,
          },
          style: {
            background: isFailed
              ? "#7f1d1d"
              : isAffected
              ? "#78350f"
              : "#14532d",
            color: "#ffffff",
            border: isFailed
              ? "2px solid #ef4444"
              : isAffected
              ? "2px solid #f59e0b"
              : "2px solid #22c55e",
            borderRadius: "12px",
            padding: "20px",
            width: 180,
            fontSize: "14px",
            fontWeight: "bold",
          },
        };
      })
    : [];

  const graphEdges = graph
  ? graph.edges.map((edge: any) => {
      

      const affectedServices =
  result?.simulation?.affected_services || [];

const sourceIndex = affectedServices.indexOf(edge.from);
const targetIndex = affectedServices.indexOf(edge.to);

const isImpactConnection =
  sourceIndex !== -1 &&
  targetIndex !== -1 &&
  (
    sourceIndex < propagationStep ||
    targetIndex < propagationStep
  );

      return {
        id: `${edge.from}-${edge.to}`,
        source: edge.from,
        target: edge.to,
        animated: isImpactConnection,
style: {
  stroke: isImpactConnection ? "#f59e0b" : "#22c55e",
  strokeWidth: isImpactConnection ? 4 : 2,
  transition: "stroke 0.5s ease, stroke-width 0.5s ease",
},
      };
    })
  : [];

  const runSimulation = async () => {
    if (!file) {
      setError("Please upload a YAML file.");
      return;
    }

    if (!failedService.trim()) {
      setError("Please enter a service name.");
      return;
    }

    setLoading(true);
    setPropagationStep(0);
    setError("");
    setResult(null);
    setGraph(null);

    const formData = new FormData();
    formData.append("file", file);
    formData.append("failed_service", failedService.trim());

    try {
      const response = await API.post("/assess-risk", formData);
      setResult(response.data);

      const graphResponse = await API.post(
        "/analyze-graph",
        formData
      );

      setGraph(graphResponse.data);
    } catch (err: any) {
      setResult(null);
      setGraph(null);

      setError(
        err.response?.data?.detail ||
        "Simulation failed. Please check the backend."
      );
    } finally {
      setLoading(false);
    }
  };

const compareMemory = async () => {
  if (!file) {
    setError("Please upload a YAML file first.");
    return;
  }

  setCompareLoading(true);
  setError("");
  setComparison(null);

  const formData = new FormData();
  formData.append("file", file);
  formData.append("failed_service", failedService);

  try {
    const response = await API.post("/compare-memory", formData);
    setComparison(response.data);
  } catch (err: any) {
    setError(
      err.response?.data?.detail ||
      "Memory comparison failed."
    );
  } finally {
    setCompareLoading(false);
  }
};

const downloadReport = () => {
  if (!result) return;

  const report = {
    project: "PreMortem AI",
    generated_at: new Date().toLocaleString(),
    failed_service: failedService,
    simulation: {
  ...result.simulation,
  risk_level: result.risk_assessment.risk_level,
},
    risk_assessment: result.risk_assessment,
    memory_insights: (result.memory_context || [])
  .filter(
    (item: any, index: number, self: any[]) =>
      index === self.findIndex(
        (memory: any) =>
          memory.text?.trim().toLowerCase() ===
          item.text?.trim().toLowerCase()
      )
  )
  .slice(0, 5),
  };

  const blob = new Blob(
    [JSON.stringify(report, null, 2)],
    { type: "application/json" }
  );

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = "premortem-simulation-report.json";
  link.click();

  URL.revokeObjectURL(url);
};
const downloadPDFReport = () => {
  if (!result) return;

  const doc = new jsPDF();
  // Professional Cover Page
const pageWidth = doc.internal.pageSize.getWidth();

doc.setFillColor(15, 23, 42);
doc.rect(0, 0, pageWidth, 297, "F");

doc.setTextColor(34, 211, 238);
doc.setFontSize(16);
doc.text("PREMORTEM AI", pageWidth / 2, 65, {
  align: "center",
});

doc.setTextColor(255, 255, 255);
doc.setFontSize(28);
doc.text("Infrastructure Risk", pageWidth / 2, 105, {
  align: "center",
});
doc.text("Analysis Report", pageWidth / 2, 120, {
  align: "center",
});

doc.setFontSize(12);
doc.setTextColor(203, 213, 225);
doc.text(
  "Failure Simulation & Predictive Risk Assessment",
  pageWidth / 2,
  140,
  { align: "center" }
);

doc.setDrawColor(34, 211, 238);
doc.line(45, 155, pageWidth - 45, 155);

doc.setFontSize(12);
doc.text(
  `Generated: ${new Date().toLocaleDateString()}`,
  pageWidth / 2,
  175,
  { align: "center" }
);

doc.text(
  `Failed Service: ${failedService.toUpperCase()}`,
  pageWidth / 2,
  190,
  { align: "center" }
);

// Team Details
doc.setTextColor(34, 211, 238);
doc.setFontSize(13);
doc.text("BYTEBLOOM", pageWidth / 2, 210, {
  align: "center",
});

doc.setTextColor(255, 255, 255);
doc.setFontSize(10);
doc.text("Project Team", pageWidth / 2, 220, {
  align: "center",
});

doc.setFontSize(9);
doc.text(
  "SOWMIYA S | RUPAK N",
  pageWidth / 2,
  229,
  { align: "center" }
);

doc.text(
  "MAHATHI S | LOGESH KUMAAR P M",
  pageWidth / 2,
  237,
  { align: "center" }
);

// Technology Stack
doc.setTextColor(34, 211, 238);
doc.setFontSize(11);
doc.text("TECHNOLOGY STACK", pageWidth / 2, 250, {
  align: "center",
});

doc.setTextColor(203, 213, 225);
doc.setFontSize(9);
doc.text(
  "React | TypeScript | Python | FastAPI",
  pageWidth / 2,
  259,
  { align: "center" }
);

doc.text(
  "React Flow | NetworkX | Hindsight | jsPDF",
  pageWidth / 2,
  267,
  { align: "center" }
);

// Start simulation report on a new page
doc.addPage();
// NEW PAGE 2 DESIGN CODE

const margin = 20;
const contentWidth = pageWidth - margin * 2;
const pageHeight = doc.internal.pageSize.getHeight();

let y = 25;

// Colours
const navy = [15, 23, 42];
const teal = [8, 145, 178];
const darkGrey = [55, 65, 81];
const lightGrey = [107, 114, 128];

// Helper: Section heading
const drawSectionHeading = (heading: string) => {
  if (y > pageHeight - 35) {
    doc.addPage();
    y = 25;
  }

  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.setTextColor(teal[0], teal[1], teal[2]);
  doc.text(heading, margin, y);

  doc.setDrawColor(teal[0], teal[1], teal[2]);
  doc.setLineWidth(0.5);
  doc.line(margin, y + 3, pageWidth - margin, y + 3);

  y += 9;
};

// Helper: Report text with automatic wrapping

const addReportText = (label: string, value: any) => {
  const textValue =
    value === undefined || value === null || value === ""
      ? "Not available"
      : String(value);

  doc.setFontSize(10);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(darkGrey[0], darkGrey[1], darkGrey[2]);

  const labelText = `${label}: `;
  const labelWidth = doc.getTextWidth(labelText);

  doc.text(labelText, margin, y);

  doc.setFont("helvetica", "normal");

  const valueLines = doc.splitTextToSize(
    textValue,
    contentWidth - labelWidth
  );

  doc.text(
  valueLines,
  margin + labelWidth,
  y
);

  y += Math.max(valueLines.length, 1) * 4.5 + 1.5;

  if (y > pageHeight - 25) {
    doc.addPage();
    y = 25;
  }
};


// Page title
doc.setFont("helvetica", "bold");
doc.setFontSize(20);
doc.setTextColor(navy[0], navy[1], navy[2]);

doc.text("SIMULATION REPORT", margin, y);

y += 9;

doc.setFont("helvetica", "normal");
doc.setFontSize(9);
doc.setTextColor(
  lightGrey[0],
  lightGrey[1],
  lightGrey[2]
);

doc.text(
  "Infrastructure Failure Analysis and Risk Assessment",
  margin,
  y
);

y += 12;

// Report details
drawSectionHeading("REPORT DETAILS");

addReportText(
  "Generated Date",
  new Date().toLocaleString()
);

addReportText(
  "Failed Service",
  failedService.toUpperCase()
);

// Simulation results
drawSectionHeading("SIMULATION RESULTS");

const impactScore =
  result?.risk_assessment?.impact_score ?? 0;

const riskLevel =
  result?.risk_assessment?.risk_level ??
  result?.simulation?.risk_level ??
  "UNKNOWN";

addReportText("Impact Score", `${impactScore}%`);

addReportText(
  "Dependency Depth",
  result?.risk_assessment?.dependency_depth ??
    result?.simulation?.dependency_depth ??
    0
);
const affectedServices =
  result?.simulation?.affected_services ?? [];

const unaffectedServices =
  result?.simulation?.unaffected_services ?? [];
drawSectionHeading("IMPACT CALCULATION");

const reportWeights: Record<string, number> = {
  database: 5,
  backend: 3,
  frontend: 1,
};

const totalReportWeight = [
  ...affectedServices,
  ...unaffectedServices,
].reduce(
  (sum: number, service: string) =>
    sum + (reportWeights[service.toLowerCase()] ?? 1),
  0
);

const affectedReportWeight = affectedServices.reduce(
  (sum: number, service: string) =>
    sum + (reportWeights[service.toLowerCase()] ?? 1),
  0
);

addReportText(
  "Calculation Basis",
  "Weighted service criticality"
);

addReportText(
  "Affected Weight",
  `${affectedReportWeight}`
);

addReportText(
  "Total Infrastructure Weight",
  `${totalReportWeight}`
);

addReportText(
  "Formula",
  "(Affected Weight / Total Weight) × 100"
);
addReportText(
  "Actual Calculation",
  `(${affectedReportWeight} / ${totalReportWeight}) × 100 = ${impactScore}%`
);

addReportText(
  "Risk Thresholds",
  "CRITICAL: >=75%, HIGH: >=50%, MEDIUM: >=25%, LOW: <25%"
);
// Risk badge
const riskColors: Record<string, number[]> = {
  CRITICAL: [220, 38, 38],
  HIGH: [234, 88, 12],
  MEDIUM: [202, 138, 4],
  LOW: [22, 163, 74],
};

const badgeColor =
  riskColors[String(riskLevel).toUpperCase()] ??
  [100, 116, 139];

doc.setFillColor(
  badgeColor[0],
  badgeColor[1],
  badgeColor[2]
);

doc.roundedRect(
  margin,
  y,
  42,
  10,
  2,
  2,
  "F"
);

doc.setFont("helvetica", "bold");
doc.setFontSize(9);
doc.setTextColor(255, 255, 255);

doc.text(
  String(riskLevel).toUpperCase(),
  margin + 21,
  y + 6.5,
  { align: "center" }
);

y += 19;

// Dependency impact
drawSectionHeading("DEPENDENCY IMPACT");

addReportText(
  "Failed Service",
  failedService
);

addReportText(
  "Affected Services",
  affectedServices.length
    ? affectedServices.join(", ")
    : "None"
);

addReportText(
  "Unaffected Services",
  unaffectedServices.length
    ? unaffectedServices.join(", ")
    : "None"
);

addReportText(
  "Root Cause",
  result?.simulation?.possible_root_cause ??
    result?.simulation?.root_cause ??
    "Not available"
);

// Recommendation
drawSectionHeading("RISK ASSESSMENT & RECOMMENDATION");

addReportText(
  "Recommendation",
  result?.risk_assessment?.memory_recommendations?.join(" ") ||
    result?.risk_assessment?.recommendation ||
    `Recover the ${failedService} service and verify its health before restoring dependent services.`
);

// Memory insights
drawSectionHeading("HINDSIGHT MEMORY INSIGHTS");

const memoryInsights =
  result?.memory_context ??
  result?.risk_assessment?.memory_insights ??
  result?.risk_assessment?.hindsight_insights ??
  result?.memory_insights ??
  [];

if (Array.isArray(memoryInsights) && memoryInsights.length > 0) {
  memoryInsights.slice(0, 5).forEach((insight: any, index: number) => {
    const insightText =
      typeof insight === "string"
        ? insight
        : insight?.text ??
  insight?.recommendation ??
  insight?.lesson ??
  insight?.description ??
  JSON.stringify(insight);

    addReportText(
      `Insight ${index + 1}`,
      insightText
    );
  });
} else {
  addReportText(
    "Memory Insights",
    "No relevant historical incident insights available."
  );
}

// Incident timeline
console.log("Before timeline:", {
  page: doc.getNumberOfPages(),
  y: y,
});

drawSectionHeading("INCIDENT TIMELINE");

const timelineEvents = [
  {
    title: "Failure Initiated",
    description: `${failedService} service was selected for failure simulation.`,
  },
  {
    title: "Dependency Analysis",
    description: "Infrastructure dependencies were analysed.",
  },
  {
    title: "Impact Assessment",
    description: `${affectedServices.length} service(s) affected, including the failed service. ${Math.max(affectedServices.length - 1, 0)} dependent service(s) impacted.`,
  },
  {
    title: "Risk Assessment",
    description: `Impact score: ${impactScore}% | Risk level: ${riskLevel}.`,
  },
  {
    title: "Recovery Planning",
    description: "Recovery recommendations were generated.",
  },
];

timelineEvents.forEach((event, index) => {
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.setTextColor(navy[0], navy[1], navy[2]);

  doc.text(`${index + 1}. ${event.title}`, margin, y);

  y += 3;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(darkGrey[0], darkGrey[1], darkGrey[2]);

  const descriptionLines = doc.splitTextToSize(
    event.description,
    contentWidth - 8
  );

  doc.text(descriptionLines, margin + 8, y);

  y += descriptionLines.length * 4 + 2;

  if (
  index < timelineEvents.length - 1 &&
  y > pageHeight - 25
) {
  doc.addPage();
  y = 25;
}
});
console.log("After timeline:", {
  page: doc.getNumberOfPages(),
  y: y,
});

// Footer on every report page
const totalPages = doc.getNumberOfPages();
for (let i = 2; i <= totalPages; i++) {
  doc.setPage(i);

  doc.setDrawColor(203, 213, 225);
  doc.line(
    margin,
    pageHeight - 15,
    pageWidth - margin,
    pageHeight - 15
  );

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(
    lightGrey[0],
    lightGrey[1],
    lightGrey[2]
  );

  doc.text(
    "PreMortem AI | BYTEBLOOM",
    margin,
    pageHeight - 9
  );

  doc.text(
    `Page ${i} of ${totalPages}`,
    pageWidth - margin,
    pageHeight - 9,
    { align: "right" }
  );
}
doc.setTextColor(0, 0, 0);
  doc.save("premortem-simulation-report.pdf");
};
  return (
    <div className="simulation-page">

      {/* Page Header */}
      <h1>Failure Simulation</h1>

      <p className="simulation-subtitle">
        Upload infrastructure configuration and simulate a service failure.
      </p>

      {/* Simulation Form */}
      <div className="simulation-form">

        <div className="form-group">
          <label>Upload YAML Configuration</label>
          
          <input
            type="file"
            accept=".yaml,.yml"
            onChange={(e) =>
              setFile(e.target.files?.[0] || null)
            }
          />
        </div>

        <div className="form-group">
          <label>Service to Fail</label>

          <input
            type="text"
            value={failedService}
            onChange={(e) =>
              setFailedService(e.target.value)
            }
            placeholder="Example: database"
          />
        </div>

        <div className="simulation-actions">

  {/* Run Simulation */}
  <button
    className="run-button"
    onClick={runSimulation}
    disabled={loading}
  >
    {loading ? "Simulating..." : "Run Simulation"}
  </button>

  {/* Download JSON Report */}
  <button
    onClick={downloadReport}
    disabled={!result}
    className="run-button"
  >
    📥 Download Simulation Report
  </button>

  {/* Compare Memory */}
  <button
    className="run-button"
    onClick={compareMemory}
    disabled={compareLoading || !file}
    style={{ background: "#0891b2" }}
  >
    {compareLoading ? "Comparing..." : "Compare Before & After Memory"}
  </button>

  {/* Download PDF */}
  <button
    onClick={downloadPDFReport}
    disabled={!result}
    className="run-button"
  >
    📄 Download PDF Report
  </button>

</div>
      </div>

      {/* Error Message */}
      {error && (
  <p className="error-message">
    {error}
  </p>
)}

      {/* Simulation Results */}
      {result && (
        <div>

          <h2>Simulation Results</h2>

          {/* Dependency Graph */}
          {graph && (
            <div className="result-card">

              <h3>Infrastructure Dependency Graph</h3>
              <div className="propagation-status">
  <h4>⚡ Failure Propagation Status</h4>

  <p>
    {propagationStep === 0
      ? "Preparing simulation..."
      : propagationStep >= result.simulation.affected_services.length
      ? "Failure propagation completed!"
      : `Propagation in progress: ${propagationStep} / ${result.simulation.affected_services.length}`}
  </p>
  <div className="propagation-percentage">
  {result.simulation.affected_services.length > 0
    ? Math.round(
        (propagationStep /
          result.simulation.affected_services.length) * 100
      )
    : 0}%
</div>
<div className="progress-track">
  <div
    className="progress-fill"
    style={{
      width: `${
        result.simulation.affected_services.length > 0
          ? (propagationStep /
              result.simulation.affected_services.length) * 100
          : 0
      }%`,
    }}
  />
</div>
</div>

              <p style={{ color: "#94a3b8" }}>
                Visual representation of service dependencies
              </p>
              {/* Live Incident Timeline */}
<div className="incident-timeline">
  <h4>🕒 Live Incident Timeline</h4>

  {result.simulation.affected_services
    .slice(0, propagationStep)
    .map((service: string, index: number) => (
      <div className="timeline-item" key={service}>
        <span className="timeline-marker">
          {service === result.simulation.failed_service
            ? "🔴"
            : "🟠"}
        </span>

        <div>
          <strong>
            {service === result.simulation.failed_service
              ? "Service Failure"
              : "Service Impacted"}
          </strong>

          <p>{service.toUpperCase()}</p>

          <small>
            Step {index + 1} · {index + 1} second
            {index === 0 ? "" : "s"} into simulation
          </small>
        </div>
      </div>
    ))}

  {propagationStep === 0 && (
    <p>Waiting for failure propagation...</p>
  )}
</div>

              <div className="dependency-graph-container">
                <ReactFlow
                  nodes={graphNodes}
                  edges={graphEdges}
                  fitView
                  fitViewOptions={{
                    padding: 0.1,
                    minZoom: 0.7,
                  }}
                  style={{
                    width: "100%",
                    height: "100%",
                  }}
                >
                  <Background
                    color="#475569"
                    gap={20}
                  />

                  <Controls />

                  <MiniMap />
                </ReactFlow>
              </div>

              {/* Graph Legend */}
              <div className="graph-legend">
                <span style={{ color: "#ef4444" }}>
                  🔴 Failed
                </span>

                <span style={{ color: "#f59e0b" }}>
                  🟠 Affected
                </span>

                <span style={{ color: "#22c55e" }}>
                  🟢 Healthy
                </span>
              </div>
              {/* Dependency Impact Summary */}
<div className="dependency-impact-summary">
  <h4>Dependency Impact Summary</h4>

  <p>
    Failed Service:{" "}
    <strong>{result.simulation.failed_service}</strong>
  </p>

  <p>
    Impacted Services:{" "}
    <strong>
      {result.simulation.affected_services.length}
    </strong>
  </p>

  <p>
    Unaffected Services:{" "}
    <strong>
      {result.simulation.unaffected_services.length}
    </strong>
  </p>

  <p>
    Propagation Depth:{" "}
    <strong>
      {result.simulation.dependency_depth} Levels
    </strong>
  </p>
</div>
            </div>
          )}

          {/* Risk Summary Cards */}
          <div className="result-grid">

            <div className="result-card">
              <p>Impact Score</p>

              <h1 className="risk-value">
                {result.risk_assessment.impact_score}%
              </h1>
            </div>

            <div className="result-card">
              <p>Risk Level</p>

              <h1 className="risk-value">
                {result.risk_assessment.risk_level}
              </h1>
            </div>
            <div className="result-card">
  <p>Dependency Depth</p>

  <h1 className="risk-value">
    {result.risk_assessment.dependency_depth} Levels
  </h1>
</div>
            <div className="result-card">
              <p>Affected Services</p>

              <h1>
                {result.simulation.total_affected}
              </h1>
            </div>

          </div>

          {/* Affected and Unaffected Services */}
          <div className="result-card">

            <h3>Affected Services</h3>

            {result.simulation.affected_services.map(
              (service: string) => (
                <p className="service-item" key={service}>
                  🔴 {service}
                  {service === result.simulation.failed_service
                    ? " (Failed)"
                    : " (Affected)"}
                </p>
              )
            )}

            <h3>Unaffected Services</h3>

            {result.simulation.unaffected_services.length > 0
              ? result.simulation.unaffected_services.map(
                  (service: string) => (
                    <p className="service-item" key={service}>
                      🟢 {service}
                    </p>
                  )
                )
              : <p>No unaffected services</p>}

          </div>

          {/* Risk Recommendation */}
          <div className="result-card">
            {/* Root Cause Analysis */}
<div className="result-card">
  <h3>🔍 Root Cause Analysis</h3>

  <p>
    <strong>Possible Root Cause:</strong>
  </p>

  <p>
    {result.simulation.possible_root_cause}
  </p>

  <h4>Investigation Steps</h4>

  <ul>
    {result.simulation.investigation_steps?.map(
      (step: string, index: number) => (
        <li key={index}>{step}</li>
      )
    )}
  </ul>
</div>
            <h3>Risk Assessment</h3>

            <p className="service-item">
              {result.risk_assessment.recommendation}
            </p>

          </div>
          {/* Preventive Lessons */}
<div className="result-card">
  <h3>🛡️ Preventive Lessons</h3>

  {result.risk_assessment.preventive_lessons?.length > 0 ? (
    <ul>
      {result.risk_assessment.preventive_lessons.map(
        (lesson: string, index: number) => (
          <li key={index}>
            {lesson}
          </li>
        )
      )}
    </ul>
  ) : (
    <p>No preventive lessons available.</p>
  )}
</div>
{/* Recovery Priority */}
<div className="result-card">
  <h3>🚨 Intelligent Recovery Priority</h3>

  {result.risk_assessment.recovery_priority?.length > 0 ? (
    result.risk_assessment.recovery_priority.map(
      (step: string, index: number) => (
        <div className="recovery-item" key={index}>
          <strong>Recovery Step {index + 1}</strong>
          <p>⚡ {step}</p>
        </div>
      )
    )
  ) : (
    <p>No recovery priorities available.</p>
  )}
</div>
          {/* Hindsight Memory Insights */}
<div className="result-card">
  <h3>Hindsight Memory Insights</h3>

  {result.memory_context && result.memory_context.length > 0 ? (
    result.memory_context.map((memory: any, index: number) => (
      <p className="service-item" key={index}>
        💡 {memory.text}
      </p>
    ))
    ) : (
    <p>No relevant previous memories found.</p>
  )}

</div>
          
{comparison && (
  <div className="result-card">
    <h3>Hindsight Memory Comparison</h3>

    <div className="comparison-grid">
      {/* Before Memory */}
      <div className="comparison-panel before-panel">
        <h3>Before Memory 🔴</h3>

        <p>Impact Score</p>
        <h1 className="risk-value">
          {comparison.before_memory.impact_score}%
        </h1>

        <p>
          Risk: {comparison.before_memory.risk_level}
        </p>

        <h4>Recommendation</h4>
        <p>
          {comparison.before_memory.recommendation}
        </p>

        <p>No historical recovery guidance available.</p>
      </div>

      {/* After Memory */}
      <div className="comparison-panel after-panel">
        <h3>After Memory 🟢</h3>

        <p>Impact Score</p>
        <h1 className="risk-value">
          {comparison.after_memory.impact_score}%
        </h1>

        <p>
          Risk: {comparison.after_memory.risk_level}
        </p>

        <h4>Improved Recovery Guidance</h4>

        <p>
          {comparison.after_memory.recommendation}
        </p>

        {comparison.after_memory.memory_recommendations?.length > 0 ? (
          comparison.after_memory.memory_recommendations.map(
            (item: string, index: number) => (
              <div className="recovery-item" key={index}>
                <strong>Recovery Action {index + 1}</strong>
                <p>💡 {item}</p>
              </div>
            )
          )
        ) : (
          <p>No historical recovery recommendations found.</p>
        )}
        
      </div>
    </div>
    {/* Memory Improvement Summary */}
    <div className="memory-summary">
      <h3>🧠 Memory Improvement Summary</h3>

  <p className="service-item">
    🧠 Historical Incidents:
    {" "}
    {comparison.recalled_memories?.length || 0} memories retrieved
  </p>

  <p className="service-item">
    💡 Recovery Actions:
    {" "}
    {comparison.after_memory.memory_recommendations?.length || 0} recommendations generated
  </p>

  <p className="service-item">
    ✅ Risk Assessment:
    {comparison.after_memory.risk_level}
  </p>

  <p className="service-item">
    📊 Impact Score:
    {comparison.after_memory.impact_score}%
  </p>

  <p className="service-item">
    The system used historical incident context to provide
    additional recovery guidance.
  </p>
</div>
    <h3>Recalled Historical Experiences</h3>

    {comparison.recalled_memories?.length > 0 ? (
      comparison.recalled_memories.map(
        (memory: any, index: number) => (
          <p className="service-item" key={index}>
            💡 {memory.text}
          </p>
        )
      )
    ) : (
      <p>No previous memories found.</p>
    )}
  </div>
)}

        </div>
      )}
      {!result && (
        <div className="empty-state">
          <h3>🚀 Ready to Simulate?</h3>
          <p>
            Upload your infrastructure YAML file, select a service
            to fail, and run the simulation to analyze potential risks.
          </p>
        </div>
      )}
    </div>
    
  );
}

export default Simulation;
