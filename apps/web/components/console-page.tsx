"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiFetch, operationalContext } from "../lib/api";

type Screen =
  | "dashboard"
  | "map"
  | "review"
  | "defects"
  | "assets"
  | "devices"
  | "models"
  | "reports";
type AnyRecord = Record<string, any>;
const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
const nav: { href: string; label: string; screen: Screen; icon: string }[] = [
  { href: "/", label: "Mission control", screen: "dashboard", icon: "◉" },
  { href: "/map", label: "Map workspace", screen: "map", icon: "⌖" },
  { href: "/review", label: "Review queue", screen: "review", icon: "◈" },
  { href: "/defects", label: "Defects & work", screen: "defects", icon: "▣" },
  { href: "/assets", label: "Asset twins", screen: "assets", icon: "◇" },
  { href: "/devices", label: "Edge fleet", screen: "devices", icon: "◌" },
  { href: "/models", label: "Model quality", screen: "models", icon: "∿" },
  { href: "/reports", label: "Reports", screen: "reports", icon: "▤" },
];

const severityClass = (severity: string) => `badge ${severity || "medium"}`;
const fmtDate = (date?: string) =>
  date
    ? new Date(date).toLocaleString("en", {
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "—";
const summarizeMetadata = (metadata: unknown) => {
  if (!metadata) return "No extra metadata";
  if (typeof metadata !== "object") return String(metadata);
  const parts = Object.entries(metadata as Record<string, unknown>).map(
    ([key, value]) => `${key.replaceAll("_", " ")}: ${String(value)}`,
  );
  return parts.length ? parts.join(" · ") : "No extra metadata";
};

export function ConsolePage({ screen }: { screen: Screen }) {
  const [workspace, setWorkspace] = useState("org-solarvista");
  const [message, setMessage] = useState("");
  const queryClient = useQueryClient();
  const path: Record<Screen, string> = {
    dashboard: "/api/v1/dashboard",
    map: "/api/v1/map/command",
    review: "/api/v1/findings?review_state=pending",
    defects: "/api/v1/findings",
    assets: "/api/v1/assets/asset-015",
    devices: "/api/v1/devices",
    models: "/api/v1/models",
    reports: "/api/v1/reports/preview",
  };
  const context = operationalContext(workspace);
  const query = useQuery({
    queryKey: ["fieldsight", workspace, screen],
    queryFn: () => apiFetch<AnyRecord>(path[screen], context),
  });
  const mutation = useMutation({
    mutationFn: ({ action, body }: { action: string; body?: AnyRecord }) =>
      apiFetch<AnyRecord>(action, context, {
        method: "POST",
        body: body ? JSON.stringify(body) : undefined,
      }),
    onSuccess: (result) => {
      setMessage(
        result.detail ||
          result.notice ||
          "Persistent action completed and audit evidence was recorded.",
      );
      queryClient.invalidateQueries({ queryKey: ["fieldsight", workspace] });
    },
    onError: (error: Error & { requestId?: string }) =>
      setMessage(
        `${error.message}${error.requestId ? ` (request ${error.requestId})` : ""}`,
      ),
  });
  const act = (action: string, body?: AnyRecord) =>
    mutation.mutate({ action, body });
  const menu = [
    ["org-solarvista", "SolarVista Operations"],
    ["org-atlas", "Atlas Infrastructure Services"],
    ["org-meridian", "Meridian Facilities Group"],
  ];
  return (
    <div className="console-shell">
      <aside className="sidebar">
        <Link href="/landing" className="brand">
          FieldSight <span>EDGE</span>
        </Link>
        <div className="org">
          <span>FS</span>
          <div>
            <b>Workspace</b>
            <select
              aria-label="Workspace"
              value={workspace}
              onChange={(e) => setWorkspace(e.target.value)}
            >
              {menu.map(([id, name]) => (
                <option key={id} value={id}>
                  {name}
                </option>
              ))}
            </select>
          </div>
          <i>⌄</i>
        </div>
        <nav>
          {nav.map((n) => (
            <Link
              className={screen === n.screen ? "active" : ""}
              href={n.href}
              key={n.href}
            >
              <i>{n.icon}</i>
              {n.label}
              {n.screen === "review" && <em>Live</em>}
            </Link>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="model-chip">
            <span className="pulse" /> deterministic provider <b>LOCAL</b>
          </div>
          <div className="user">
            <span>HD</span>
            <div>
              <b>Demo control plane</b>
              <small>Persistent synthetic workspace</small>
            </div>
          </div>
        </div>
      </aside>
      <main className="content">
        <header className="topbar">
          <div>
            <div className="crumb">
              DEMO ENVIRONMENT <span>/</span>{" "}
              {nav.find((x) => x.screen === screen)?.label.toUpperCase()}
            </div>
            <h1>{titleFor(screen)}</h1>
          </div>
          <div className="top-actions">
            <Link
              className="icon-button"
              href="/search"
              aria-label="Global search"
            >
              ⌕
            </Link>
            <Link
              className="icon-button notify"
              href="/operations"
              aria-label="Operations health"
            >
              ♢
            </Link>
            <Link href="/landing" className="outline-button">
              Product view
            </Link>
            {screen === "reports" ? (
              <a
                className="primary-button"
                href="http://localhost:8000/api/v1/reports/export.pdf"
              >
                Export PDF ↗
              </a>
            ) : (
              <button
                className="primary-button"
                onClick={() =>
                  setMessage(
                    "Guided demo: review a critical finding, create an approval-gated work order, then verify its evidence.",
                  )
                }
              >
                ⌁ Guided demo
              </button>
            )}
          </div>
        </header>
        <div className="demo-banner">
          <span>◈</span>
          <b>SAFE DEMO ENVIRONMENT</b> Live API records are persistent locally;
          imagery, locations, metrics, and model outputs remain synthetic.{" "}
          <a href="/landing">About this demo</a>
        </div>
        {message && (
          <div className="toast">
            <span>✓</span>
            {message}
            <button onClick={() => setMessage("")}>×</button>
          </div>
        )}
        {query.isPending ? (
          <div className="loading">
            <span className="spinner" /> Loading tenant-scoped operational data…
          </div>
        ) : query.isError ? (
          <div className="empty-state">
            <h2>Operational data is temporarily unavailable</h2>
            <p>{(query.error as Error & { requestId?: string }).message}</p>
            <button className="primary-button" onClick={() => query.refetch()}>
              Retry API request
            </button>
          </div>
        ) : (
          <ScreenBody screen={screen} data={query.data || {}} act={act} />
        )}
      </main>
    </div>
  );
}

function titleFor(screen: Screen) {
  return {
    dashboard: "Mission control",
    map: "Project & site map",
    review: "Image review & annotation",
    defects: "Defects & work orders",
    assets: "Asset digital twin",
    devices: "Edge device fleet",
    models: "Model registry & quality",
    reports: "Reporting workspace",
  }[screen];
}

type MapLayer = "assets" | "zones" | "flightPath" | "detections";
type FindingFilter = "all" | "critical" | "high" | "pending";

function InteractiveMapWorkspace({ data }: { data: AnyRecord }) {
  const findings: AnyRecord[] = Array.isArray(data.detections)
    ? data.detections
    : [];
  const assets: AnyRecord[] = Array.isArray(data.assets) ? data.assets : [];
  const sites: AnyRecord[] = Array.isArray(data.sites) ? data.sites : [];
  const flightPaths: AnyRecord[] = Array.isArray(data.flight_paths)
    ? data.flight_paths
    : [];
  const [findingFilter, setFindingFilter] = useState<FindingFilter>("all");
  const [selectedId, setSelectedId] = useState<string | null>(
    findings[0]?.id || null,
  );
  const [layers, setLayers] = useState<Record<MapLayer, boolean>>({
    assets: true,
    zones: true,
    flightPath: true,
    detections: true,
  });

  const filteredFindings = useMemo(
    () =>
      findings.filter((finding) => {
        if (findingFilter === "critical")
          return finding.severity === "critical";
        if (findingFilter === "high") return finding.severity === "high";
        if (findingFilter === "pending")
          return ["pending", "uncertain"].includes(finding.review_state);
        return true;
      }),
    [findings, findingFilter],
  );
  const selected =
    filteredFindings.find((finding) => finding.id === selectedId) ||
    filteredFindings[0] ||
    {};

  const coordinates = [
    ...assets
      .filter(
        (asset) => Number.isFinite(asset.lng) && Number.isFinite(asset.lat),
      )
      .map((asset) => [asset.lng, asset.lat]),
    ...sites
      .filter((site) => Number.isFinite(site.lng) && Number.isFinite(site.lat))
      .map((site) => [site.lng, site.lat]),
    ...flightPaths.flatMap((path) =>
      Array.isArray(path.coordinates) ? path.coordinates : [],
    ),
  ].filter(
    (coordinate): coordinate is [number, number] =>
      Array.isArray(coordinate) &&
      coordinate.length >= 2 &&
      Number.isFinite(coordinate[0]) &&
      Number.isFinite(coordinate[1]),
  );
  const lngs = coordinates.map(([lng]) => lng);
  const lats = coordinates.map(([, lat]) => lat);
  const minLng = Math.min(...lngs, 73.05);
  const maxLng = Math.max(...lngs, 73.08);
  const minLat = Math.min(...lats, 33.6);
  const maxLat = Math.max(...lats, 33.63);
  const project = (lng: number, lat: number) => ({
    x: 8 + ((lng - minLng) / Math.max(maxLng - minLng, 0.0001)) * 84,
    y: 92 - ((lat - minLat) / Math.max(maxLat - minLat, 0.0001)) * 84,
  });
  const fallbackPosition = (index: number) => ({
    x: 14 + ((index * 17) % 72),
    y: 18 + ((index * 23) % 62),
  });
  const positionFor = (record: AnyRecord, index: number) =>
    Number.isFinite(record.lng) && Number.isFinite(record.lat)
      ? project(record.lng, record.lat)
      : fallbackPosition(index);
  const coordinatesForBoundary = (site: AnyRecord) => {
    const ring = site.boundary?.coordinates?.[0];
    return Array.isArray(ring)
      ? ring
          .filter(
            (coordinate: unknown): coordinate is [number, number] =>
              Array.isArray(coordinate) &&
              coordinate.length >= 2 &&
              Number.isFinite(coordinate[0]) &&
              Number.isFinite(coordinate[1]),
          )
          .map(([lng, lat]: [number, number]) => {
            const point = project(lng, lat);
            return `${point.x},${point.y}`;
          })
          .join(" ")
      : "";
  };
  const filterOptions: { key: FindingFilter; label: string }[] = [
    { key: "all", label: "All findings" },
    { key: "critical", label: "Critical" },
    { key: "high", label: "High" },
    { key: "pending", label: "Pending review" },
  ];
  const countFor = (filter: FindingFilter) =>
    findings.filter((finding) => {
      if (filter === "critical") return finding.severity === "critical";
      if (filter === "high") return finding.severity === "high";
      if (filter === "pending")
        return ["pending", "uncertain"].includes(finding.review_state);
      return true;
    }).length;
  const layerOptions: { key: MapLayer; label: string }[] = [
    { key: "assets", label: "Assets" },
    { key: "zones", label: "Inspection zones" },
    { key: "flightPath", label: "Flight path" },
    { key: "detections", label: "AI detections" },
  ];

  return (
    <div className="map-layout">
      <section className="map-controls panel">
        <div className="project-select">
          <label>PROJECT</label>
          <b>
            Solar Farm Alpha <span>⌄</span>
          </b>
        </div>
        <div className="filter-group">
          <label>FILTER FINDINGS</label>
          {filterOptions.map(({ key, label }) => (
            <button
              type="button"
              className={findingFilter === key ? "selected" : ""}
              aria-pressed={findingFilter === key}
              key={key}
              onClick={() => setFindingFilter(key)}
            >
              {label}
              <em>{countFor(key)}</em>
            </button>
          ))}
        </div>
        <div className="filter-group">
          <label>LAYERS</label>
          {layerOptions.map(({ key, label }) => (
            <button
              type="button"
              key={key}
              className={`toggle ${layers[key] ? "selected" : ""}`}
              aria-pressed={layers[key]}
              onClick={() =>
                setLayers((current) => ({ ...current, [key]: !current[key] }))
              }
            >
              <span className={layers[key] ? "on" : ""} />
              {label}
            </button>
          ))}
        </div>
        <div className="map-summary">
          <b>CAPTURE COMPARISON</b>
          <p>
            {filteredFindings.length} findings shown from the tenant-scoped API
            response.
          </p>
          <span className="map-data-note">
            Synthetic geometry · API-backed records
          </span>
        </div>
      </section>
      <section className="big-map">
        <div className="map-toolbar">
          <span className="map-data-note">Live API overlays</span>
        </div>
        <div className="grid-lines" />
        {layers.zones && (
          <svg
            className="map-zones"
            viewBox="0 0 100 100"
            role="img"
            aria-label="Inspection zone boundaries from the map API"
          >
            {sites.map((site) => {
              const points = coordinatesForBoundary(site);
              return points ? <polygon key={site.id} points={points} /> : null;
            })}
          </svg>
        )}
        {layers.assets &&
          assets.map((asset, index) => {
            const position = positionFor(asset, index);
            return (
              <i
                key={asset.id}
                className="asset-point"
                title={asset.name}
                aria-label={`Asset ${asset.name || asset.id}`}
                style={{ left: `${position.x}%`, top: `${position.y}%` }}
              />
            );
          })}
        {layers.flightPath && (
          <svg className="flight-path" viewBox="0 0 100 100" aria-hidden="true">
            {flightPaths.map((path) => {
              const points = (
                Array.isArray(path.coordinates) ? path.coordinates : []
              )
                .filter(
                  (coordinate: unknown): coordinate is [number, number] =>
                    Array.isArray(coordinate) &&
                    coordinate.length >= 2 &&
                    Number.isFinite(coordinate[0]) &&
                    Number.isFinite(coordinate[1]),
                )
                .map(([lng, lat]) => {
                  const point = project(lng, lat);
                  return `${point.x},${point.y}`;
                })
                .join(" ");
              return points ? (
                <polyline
                  key={path.mission_id}
                  points={points}
                  fill="none"
                  stroke="#c0d37a"
                  strokeWidth=".8"
                  strokeDasharray="2 2"
                />
              ) : null;
            })}
          </svg>
        )}
        {layers.detections &&
          filteredFindings.map((finding, index) => {
            const position = positionFor(
              finding.asset || finding.media || {},
              index,
            );
            return (
              <button
                type="button"
                key={finding.id}
                className={`finding-pin ${finding.severity} ${
                  finding.id === selected.id ? "selected" : ""
                }`}
                style={{ left: `${position.x}%`, top: `${position.y}%` }}
                aria-label={`Select finding ${finding.label}`}
                aria-pressed={finding.id === selected.id}
                onClick={() => setSelectedId(finding.id)}
              >
                <span>◆</span>
              </button>
            );
          })}
        <div className="map-scale">100 m</div>
        <div className="map-legal">
          SYNTHETIC DEMO BASIN · no real geospatial data
        </div>
      </section>
      <aside className="finding-drawer">
        {selected.id ? (
          <>
            <img
              src={`${API}/api/media/${selected.media_id}/preview.svg`}
              alt="Synthetic aerial finding"
            />
            <div className="drawer-body">
              <div className="drawer-label">
                SELECTED FINDING{" "}
                <span className={severityClass(selected.severity)}>
                  {selected.severity}
                </span>
              </div>
              <h2>{selected.label}</h2>
              <p>
                {selected.asset?.name || selected.asset_id?.toUpperCase()} ·{" "}
                {selected.asset?.asset_type || "PV module row"}
              </p>
              <div className="confidence">
                <span>AI confidence</span>
                <b>{Math.round((selected.confidence || 0) * 100)}%</b>
                <i>
                  <em
                    style={{ width: `${(selected.confidence || 0) * 100}%` }}
                  />
                </i>
              </div>
              <div className="drawer-facts">
                <span>
                  CAPTURED<b>{fmtDate(selected.created_at)}</b>
                </span>
                <span>
                  MODEL<b>{selected.model_version}</b>
                </span>
                <span>
                  REVIEW<b>{selected.review_state}</b>
                </span>
              </div>
              <Link href="/review" className="primary-button full">
                Review evidence →
              </Link>
            </div>
          </>
        ) : (
          <div className="empty-drawer">
            No findings match the selected API filter.
          </div>
        )}
      </aside>
    </div>
  );
}

function InteractiveReviewWorkspace({
  items,
  act,
}: {
  items: AnyRecord[];
  act: (p: string, b?: AnyRecord) => void;
}) {
  const [selectedId, setSelectedId] = useState<string | null>(
    items[0]?.id || null,
  );
  const [severity, setSeverity] = useState(items[0]?.severity || "medium");
  const [note, setNote] = useState(items[0]?.review_note || "");
  const selected: AnyRecord =
    items.find((item) => item.id === selectedId) || items[0] || {};
  const detect: AnyRecord = {
    ...selected,
    severity: selected.id ? severity : selected.severity,
  };
  const selectFinding = (finding: AnyRecord) => {
    setSelectedId(finding.id);
    setSeverity(finding.severity || "medium");
    setNote(finding.review_note || "");
  };
  const submitReview = (decision: "approve" | "reject") => {
    if (!detect.id) return;
    act(`/api/defects/${detect.id}/review`, {
      decision,
      severity,
      note,
    });
  };
  return (
    <div className="review-layout">
      <aside className="review-queue">
        <div>
          <label>ACTIVE LEARNING QUEUE</label>
          <h3>{items.length} review tasks</h3>
        </div>
        <div className="queue-tabs">
          <button type="button" className="selected" aria-pressed="true">
            Needs review
          </button>
          <button type="button" aria-pressed="false">
            Verified
          </button>
        </div>
        {items.slice(0, 12).map((finding) => (
          <button
            type="button"
            className={
              "queue-item " + (finding.id === detect.id ? "current" : "")
            }
            key={finding.id}
            aria-pressed={finding.id === detect.id}
            onClick={() => selectFinding(finding)}
          >
            <img
              src={`${API}/api/media/${finding.media_id}/preview.svg`}
              alt="Synthetic queued evidence"
            />
            <div>
              <b>{finding.label}</b>
              <span>
                {finding.asset?.name || finding.asset_id?.toUpperCase()} ·{" "}
                {Math.round(finding.confidence * 100)}%
              </span>
            </div>
            <em className={severityClass(finding.severity)}>
              {finding.severity?.[0]?.toUpperCase()}
            </em>
          </button>
        ))}
      </aside>
      <section className="annotation-panel">
        <div className="annotation-toolbar">
          <span>
            ⌖{" "}
            <b>
              {detect.id ? `${items.indexOf(selected) + 1} / ` : "0 / "}
              {items.length || 0}
            </b>
          </span>
          <div>
            <button type="button">−</button>
            <button type="button">100%</button>
            <button type="button">+</button>
            <button type="button">⊞ Fit</button>
          </div>
          <span>⌘ Enter approve · ⌘ ⌫ reject</span>
        </div>
        <div className="annotation-stage">
          {detect.media_id && (
            <img
              src={`${API}/api/media/${detect.media_id}/preview.svg`}
              alt="Synthetic annotation canvas"
            />
          )}
          {detect.id && (
            <div
              className="annotation-box"
              style={{
                left: `${detect.bbox?.x || 25}%`,
                top: `${detect.bbox?.y || 25}%`,
                width: `${detect.bbox?.w || 34}%`,
                height: `${detect.bbox?.h || 25}%`,
              }}
            >
              <label>
                {detect.label} · {Math.round((detect.confidence || 0) * 100)}%
              </label>
              <i />
              <i />
              <i />
              <i />
            </div>
          )}
          <span className="synthetic-watermark">SYNTHETIC VISUAL EVIDENCE</span>
        </div>
        <div className="image-meta">
          <span>
            <b>Capture</b>
            {fmtDate(detect.created_at)}
          </span>
          <span>
            <b>Location</b>
            {detect.media?.lat?.toFixed?.(5) || "33.61800"},{" "}
            {detect.media?.lng?.toFixed?.(5) || "73.06300"}
          </span>
          <span>
            <b>Source</b>
            {detect.media?.source || "Drone"}
          </span>
          <span>
            <b>Evidence hash</b>
            {detect.media?.checksum || "sha256:synthetic"}
          </span>
        </div>
      </section>
      <aside className="review-inspector">
        <div className="review-heading">
          <label>FINDING INSPECTOR</label>
          <span className={severityClass(detect.severity)}>
            {detect.severity}
          </span>
        </div>
        <h2>{detect.label || "Select a finding"}</h2>
        <p>
          {detect.asset?.name || detect.asset_id?.toUpperCase()} ·{" "}
          {detect.asset?.asset_type || "PV module row"}
        </p>
        <div className="inspector-card">
          <span>
            AI confidence <b>{Math.round((detect.confidence || 0) * 100)}%</b>
          </span>
          <i className="confidence-bar">
            <em style={{ width: `${(detect.confidence || 0) * 100}%` }} />
          </i>
          <small>
            Threshold: 78% · routed for review due to evidence policy.
          </small>
        </div>
        <div className="form-area">
          <label>SEVERITY</label>
          <div className="severity-picker">
            {["low", "medium", "high", "critical"].map((option) => (
              <button
                type="button"
                key={option}
                className={severity === option ? `chosen ${option}` : ""}
                aria-pressed={severity === option}
                onClick={() => setSeverity(option)}
                disabled={!detect.id}
              >
                {option}
              </button>
            ))}
          </div>
          <label>REVIEW NOTE</label>
          <textarea
            value={note}
            onChange={(event) => setNote(event.target.value)}
            placeholder="Describe evidence, correction, or maintenance context…"
          />
          <div className="action-row">
            <button
              type="button"
              className="reject"
              disabled={!detect.id}
              onClick={() => submitReview("reject")}
            >
              Reject
            </button>
            <button
              type="button"
              className="approve"
              disabled={!detect.id}
              onClick={() => submitReview("approve")}
            >
              ✓ Approve finding
            </button>
          </div>
          <button
            type="button"
            className="create-order"
            disabled={!detect.id}
            onClick={() =>
              detect.id &&
              act(`/api/defects/${detect.id}/work-orders`, {
                assignee: "Field Ops North",
              })
            }
          >
            + Create work order
          </button>
        </div>
        <div className="evidence-chain">
          <label>EVIDENCE CHAIN</label>
          <p>
            <span>✓</span> Capture receipt sealed
          </p>
          <p>
            <span>✓</span> Model {detect.model_version || "vision-solar-1.4.2"}
          </p>
          <p>
            <span>✓</span> Annotation preserved
          </p>
        </div>
      </aside>
    </div>
  );
}

function InteractiveDefects({
  data,
  act,
}: {
  data: AnyRecord[];
  act: (p: string, b?: AnyRecord) => void;
}) {
  const [view, setView] = useState("table");
  const [severityFilter, setSeverityFilter] = useState("all");
  const [reviewFilter, setReviewFilter] = useState("all");
  const [siteFilter, setSiteFilter] = useState("all");
  const [exportStatus, setExportStatus] = useState("");
  const sites = useMemo(
    () =>
      Array.from(
        new Set(
          data
            .map((finding) => finding.asset?.site_id)
            .filter((site): site is string => Boolean(site)),
        ),
      ).sort(),
    [data],
  );
  const reviewStates = useMemo(
    () =>
      Array.from(
        new Set(
          data
            .map((finding) => finding.review_state)
            .filter((state): state is string => Boolean(state)),
        ),
      ).sort(),
    [data],
  );
  const filteredData = useMemo(
    () =>
      data.filter((finding) => {
        const severityMatches =
          severityFilter === "all" || finding.severity === severityFilter;
        const reviewMatches =
          reviewFilter === "all" || finding.review_state === reviewFilter;
        const siteMatches =
          siteFilter === "all" || finding.asset?.site_id === siteFilter;
        return severityMatches && reviewMatches && siteMatches;
      }),
    [data, reviewFilter, severityFilter, siteFilter],
  );
  const csvValue = (value: unknown) =>
    `"${String(value ?? "").replaceAll('"', '""')}"`;
  const exportFilteredFindings = () => {
    if (!filteredData.length) {
      setExportStatus("No API findings match the selected filters.");
      return;
    }
    const header = [
      "id",
      "finding",
      "asset",
      "site",
      "severity",
      "confidence",
      "review_state",
      "work_order",
    ];
    const rows = filteredData.map((finding) => [
      finding.id,
      finding.label,
      finding.asset?.name || finding.asset_id,
      finding.asset?.site_id,
      finding.severity,
      finding.confidence,
      finding.review_state,
      finding.work_order?.id || "",
    ]);
    const csv = [header, ...rows]
      .map((row) => row.map(csvValue).join(","))
      .join("\n");
    const url = URL.createObjectURL(
      new Blob([csv], { type: "text/csv;charset=utf-8" }),
    );
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "fieldsight-defects.csv";
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 0);
    setExportStatus(`Exported ${filteredData.length} API findings.`);
  };
  return (
    <div className="page-stack">
      <section className="toolbar-line">
        <div className="segmented">
          <button
            type="button"
            className={view === "table" ? "selected" : ""}
            aria-pressed={view === "table"}
            onClick={() => setView("table")}
          >
            ▤ Table
          </button>
          <button
            type="button"
            className={view === "board" ? "selected" : ""}
            aria-pressed={view === "board"}
            onClick={() => setView("board")}
          >
            ▦ Kanban
          </button>
        </div>
        <div className="toolbar-filters">
          <label className="toolbar-filter">
            <span>Severity</span>
            <select
              aria-label="Filter defects by severity"
              value={severityFilter}
              onChange={(event) => setSeverityFilter(event.target.value)}
            >
              <option value="all">All</option>
              <option value="critical">Critical</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>
          </label>
          <label className="toolbar-filter">
            <span>Review</span>
            <select
              aria-label="Filter defects by review status"
              value={reviewFilter}
              onChange={(event) => setReviewFilter(event.target.value)}
            >
              <option value="all">All</option>
              {reviewStates.map((state) => (
                <option key={state} value={state}>
                  {state}
                </option>
              ))}
            </select>
          </label>
          <label className="toolbar-filter">
            <span>Site</span>
            <select
              aria-label="Filter defects by site"
              value={siteFilter}
              onChange={(event) => setSiteFilter(event.target.value)}
            >
              <option value="all">All</option>
              {sites.map((site) => (
                <option key={site} value={site}>
                  {site.replace("site-", "")}
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            aria-label="Export filtered defects"
            onClick={exportFilteredFindings}
          >
            ▧ Export
          </button>
        </div>
      </section>
      {exportStatus && (
        <div className="data-status" role="status">
          {exportStatus}
        </div>
      )}
      {view === "table" ? (
        <section className="defect-table panel">
          <div className="table-head">
            <span>FINDING</span>
            <span>ASSET / SITE</span>
            <span>SEVERITY</span>
            <span>AI CONFIDENCE</span>
            <span>REVIEW</span>
            <span>WORK ORDER</span>
            <span />
          </div>
          {filteredData.slice(0, 20).map((finding) => (
            <div className="table-row" key={finding.id}>
              <div className="finding-cell">
                <img
                  src={`${API}/api/media/${finding.media_id}/preview.svg`}
                  alt="Evidence"
                />
                <div>
                  <b>{finding.label}</b>
                  <small>
                    {fmtDate(finding.created_at)} · {finding.model_version}
                  </small>
                </div>
              </div>
              <div>
                <b>{finding.asset?.name || finding.asset_id?.toUpperCase()}</b>
                <small>
                  {finding.asset?.site_id?.replace("site-", "") ||
                    "Unknown site"}
                </small>
              </div>
              <span className={severityClass(finding.severity)}>
                {finding.severity}
              </span>
              <div className="mini-confidence">
                <b>{Math.round(finding.confidence * 100)}%</b>
                <i>
                  <em style={{ width: `${finding.confidence * 100}%` }} />
                </i>
              </div>
              <span className={`review-state ${finding.review_state}`}>
                {finding.review_state}
              </span>
              <div>
                {finding.work_order ? (
                  <>
                    <b>{finding.work_order.id.toUpperCase()}</b>
                    <small>{finding.work_order.status}</small>
                  </>
                ) : (
                  <button
                    type="button"
                    className="small-primary"
                    onClick={() =>
                      act(`/api/defects/${finding.id}/work-orders`, {
                        assignee: "Unassigned",
                      })
                    }
                  >
                    Create
                  </button>
                )}
              </div>
              <button
                type="button"
                className="row-menu"
                aria-label={`Actions for ${finding.label}`}
              >
                •••
              </button>
            </div>
          ))}
          {!filteredData.length && (
            <div className="defects-empty">
              No findings match the selected API filters.
            </div>
          )}
        </section>
      ) : (
        <InteractiveKanban data={filteredData} act={act} />
      )}
    </div>
  );
}

function InteractiveKanban({
  data,
  act,
}: {
  data: AnyRecord[];
  act: (p: string, b?: AnyRecord) => void;
}) {
  const columns = ["New", "Assigned", "In progress", "Resolved"];
  const creatable = data.find(
    (finding) => finding.review_state === "verified" && !finding.work_order,
  );
  return (
    <div className="kanban">
      {columns.map((column) => {
        const cards = data.filter(
          (finding) => finding.work_order?.status === column,
        );
        return (
          <section key={column}>
            <header>
              <b>{column}</b>
              <span>{cards.length}</span>
            </header>
            {cards.slice(0, 4).map((finding) => (
              <article key={finding.id}>
                <img
                  src={`${API}/api/media/${finding.media_id}/preview.svg`}
                  alt="Synthetic evidence"
                />
                <span className={severityClass(finding.severity)}>
                  {finding.severity}
                </span>
                <h4>{finding.label}</h4>
                <p>{finding.asset?.name || finding.asset_id}</p>
                <footer>
                  <b>{finding.work_order?.assignee || "Unassigned"}</b>
                  <small>
                    SLA {finding.work_order?.sla_due || "not scheduled"}
                  </small>
                </footer>
              </article>
            ))}
            {!cards.length && (
              <div className="defects-empty">No API records in this state.</div>
            )}
            {column === "New" && creatable && (
              <button
                type="button"
                className="add-card"
                onClick={() =>
                  act(`/api/defects/${creatable.id}/work-orders`, {
                    assignee: "Ayesha Malik",
                  })
                }
              >
                + Create work order
              </button>
            )}
          </section>
        );
      })}
    </div>
  );
}

function ScreenBody({
  screen,
  data,
  act,
}: {
  screen: Screen;
  data: AnyRecord;
  act: (p: string, b?: AnyRecord) => void;
}) {
  if (data.offline)
    return (
      <div className="empty-state">
        <h2>Control center is waiting for the local API</h2>
        <p>
          Start the FastAPI service on port 8000 to load the seeded inspection
          operation.
        </p>
        <code>cd apps/api && uvicorn app.main:app --reload</code>
      </div>
    );
  if (screen === "dashboard") return <Dashboard data={data} />;
  if (screen === "map") return <InteractiveMapWorkspace data={data} />;
  if (screen === "review")
    return (
      <InteractiveReviewWorkspace
        items={Array.isArray(data) ? data : []}
        act={act}
      />
    );
  if (screen === "defects")
    return (
      <InteractiveDefects data={Array.isArray(data) ? data : []} act={act} />
    );
  if (screen === "assets") return <AssetTwin data={data} />;
  if (screen === "devices") return <Devices data={data} act={act} />;
  if (screen === "models") return <Models data={data} act={act} />;
  return <Reports data={data} act={act} />;
}

function Dashboard({ data }: { data: AnyRecord }) {
  const k = data.kpis || {};
  return (
    <div className="page-stack">
      <section className="mission-hero">
        <div>
          <label>OPERATIONS PULSE · 07 JUL 2026</label>
          <h2>Good afternoon, Husnain.</h2>
          <p>{data.insight}</p>
        </div>
        <div className="hero-status">
          <span className="pulse" /> All core services healthy{" "}
          <small>Last refresh just now</small>
        </div>
      </section>
      <div className="metrics-grid">
        {[
          [k.active_projects, "Active projects", "▦"],
          [k.new_findings, "New findings", "◈"],
          [k.critical_defects, "Critical defects", "▲"],
          [k.pending_review, "Review queue", "◌"],
          [k.open_work_orders, "Open work orders", "⌁"],
          [k.sync_queue, "Sync queue", "↻"],
        ].map(([value, label, icon], i) => (
          <article className={"metric metric-" + i} key={String(label)}>
            <i>{icon}</i>
            <b>{value ?? "—"}</b>
            <span>{label}</span>
            <small>
              {i === 2
                ? "requires attention"
                : i === 3
                  ? "confidence-gated"
                  : "last 24 hours"}
            </small>
          </article>
        ))}
      </div>
      <div className="dashboard-grid">
        <section className="panel coverage">
          <PanelHead
            kicker="INSPECTION COVERAGE"
            title="Solar Farm Alpha"
            action="94% complete"
          />
          <div className="coverage-map">
            <div className="contours" />
            <div className="zone z1">Zone A</div>
            <div className="zone z2">Zone B</div>
            <div className="zone z3 alert">Zone C · attention</div>
            <i className="flight-line" />
            <span className="map-legend">
              ↑ NORTH · synthetic site geometry
            </span>
          </div>
          <div className="coverage-footer">
            <span>
              <i className="dot good" /> Captured 126 ha
            </span>
            <span>
              <i className="dot warn" /> 8 ha re-fly suggested
            </span>
            <Link href="/map">Open map workspace →</Link>
          </div>
        </section>
        <section className="panel priority">
          <PanelHead
            kicker="OPERATIONAL PRIORITY"
            title="Findings requiring action"
            action="View all"
          />
          <div className="priority-list">
            {(data.priority || []).slice(0, 5).map((d: AnyRecord) => (
              <div className="priority-row" key={d.id}>
                <img
                  src={`${API}/api/media/${d.media_id}/preview.svg`}
                  alt="Synthetic visual evidence"
                />
                <div>
                  <b>{d.label}</b>
                  <span>
                    {d.asset_id?.toUpperCase()} ·{" "}
                    {d.media?.site_id?.replace("site-", "")}
                  </span>
                </div>
                <em className={severityClass(d.severity)}>{d.severity}</em>
                <small>{Math.round(d.confidence * 100)}%</small>
              </div>
            ))}
          </div>
        </section>
        <section className="panel uploads">
          <PanelHead
            kicker="CAPTURE ACTIVITY"
            title="Recent drone & edge uploads"
            action="View media"
          />
          <div className="upload-strip">
            {(data.recent_uploads || [])
              .slice(0, 4)
              .map((m: AnyRecord, i: number) => (
                <article key={m.id}>
                  <img
                    src={`${API}/api/media/${m.id}/preview.svg`}
                    alt="Synthetic capture"
                  />
                  <b>{m.source.split("·")[0]}</b>
                  <span>{fmtDate(m.captured_at)}</span>
                  <i>{i === 1 ? "AI queue" : "Complete"}</i>
                </article>
              ))}
          </div>
        </section>
        <section className="panel health">
          <PanelHead
            kicker="EDGE + MODEL HEALTH"
            title="System confidence"
            action="Details"
          />
          <div className="health-lines">
            <div>
              <span>Edge devices online</span>
              <b>3 / 5</b>
              <i>
                <em style={{ width: "68%" }} />
              </i>
            </div>
            <div>
              <span>Reviewer acceptance</span>
              <b>86%</b>
              <i>
                <em style={{ width: "86%" }} />
              </i>
            </div>
            <div>
              <span>Data drift risk</span>
              <b>Low</b>
              <i>
                <em style={{ width: "18%" }} />
              </i>
            </div>
            <div>
              <span>Evidence integrity</span>
              <b>100%</b>
              <i>
                <em style={{ width: "100%" }} />
              </i>
            </div>
          </div>
          <div className="health-note">
            Model health is within the validation band.{" "}
            <Link href="/models">Open registry →</Link>
          </div>
        </section>
      </div>
    </div>
  );
}

function PanelHead({
  kicker,
  title,
  action,
}: {
  kicker: string;
  title: string;
  action: string;
}) {
  return (
    <div className="panel-head">
      <div>
        <label>{kicker}</label>
        <h3>{title}</h3>
      </div>
      <button>
        {action} <span>→</span>
      </button>
    </div>
  );
}

function AssetTwin({ data }: { data: AnyRecord }) {
  const a = data.asset || {};
  return (
    <div className="asset-layout">
      <section className="asset-head panel">
        <div className="asset-symbol">▥</div>
        <div>
          <label>ASSET DIGITAL TWIN</label>
          <h2>{a.name || "PV-015"}</h2>
          <p>
            {a.asset_type || "PV module row"} ·{" "}
            {a.site_id?.replace("site-", "") || "Alpha East Array"} · installed
            2023
          </p>
        </div>
        <div className="risk-orb">
          <small>CURRENT RISK</small>
          <b>{a.risk_score || 74}</b>
          <span>/100</span>
        </div>
        <button className="outline-button">Export evidence package ↗</button>
      </section>
      <div className="asset-grid">
        <section className="panel asset-visual">
          <PanelHead
            kicker="CURRENT EVIDENCE"
            title="Inspection comparison"
            action="Compare dates"
          />
          <div className="compare-images">
            <div>
              <img
                src={`${API}/api/media/${data.media?.[0]?.id || "img-015"}/preview.svg`}
                alt="Synthetic baseline"
              />
              <span>Jul 01 · baseline</span>
            </div>
            <div>
              <img
                src={`${API}/api/media/${data.media?.[1]?.id || "img-021"}/preview.svg`}
                alt="Synthetic latest"
              />
              <span>Jul 07 · latest capture</span>
            </div>
          </div>
        </section>
        <section className="panel risk-panel">
          <PanelHead
            kicker="RISK PROFILE"
            title="Condition over time"
            action="90 days"
          />
          <div className="risk-chart">
            <svg viewBox="0 0 400 150">
              <path
                d="M0 126 C46 118 72 93 104 101 S151 74 186 88 S230 43 267 63 S331 24 400 37"
                fill="none"
                stroke="#ff8b2c"
                strokeWidth="4"
              />
              <path
                d="M0 149 V126 C46 118 72 93 104 101 S151 74 186 88 S230 43 267 63 S331 24 400 37 V149Z"
                fill="#ff8b2c"
                opacity=".09"
              />
            </svg>
            <span>Increasing risk after the Jul 06 flight</span>
          </div>
          <div className="risk-details">
            <span>
              <b>3</b> verified defects
            </span>
            <span>
              <b>1</b> open work order
            </span>
            <span>
              <b>18</b> captures
            </span>
          </div>
        </section>
        <section className="panel timeline">
          <PanelHead
            kicker="ASSET HISTORY"
            title="Evidence & decisions"
            action="View all"
          />
          {(data.timeline || []).slice(0, 5).map((x: AnyRecord, i: number) => (
            <div className="timeline-event" key={i}>
              <i className={i === 2 ? "orange" : ""} />
              <div>
                <b>{x.event}</b>
                <span>{x.source}</span>
              </div>
              <time>{x.date}</time>
            </div>
          ))}
        </section>
        <section className="panel asset-work">
          <PanelHead
            kicker="MAINTENANCE"
            title="Linked work orders"
            action="Open board"
          />
          {(data.work_orders || []).length ? (
            (data.work_orders || []).map((w: AnyRecord) => (
              <article className="work-snippet" key={w.id}>
                <span className={severityClass(w.severity)}>{w.severity}</span>
                <b>{w.title}</b>
                <p>
                  {w.assignee} · due {w.sla_due}
                </p>
              </article>
            ))
          ) : (
            <div className="empty-small">
              No work order linked to this synthetic asset.
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

function Devices({
  data,
  act,
}: {
  data: AnyRecord;
  act: (p: string, b?: AnyRecord) => void;
}) {
  return (
    <div className="page-stack">
      <section className="fleet-hero panel">
        <div>
          <label>EDGE OPERATIONS</label>
          <h2>
            5 deployed devices · <em>3 online</em>
          </h2>
          <p>
            Local queues preserve inspection capture when uplink is
            intermittent. Synchronization resumes with evidence and model
            metadata intact.
          </p>
        </div>
        <div className="sync-status">
          <span className="pulse" /> <b>47 queued jobs</b>
          <small>across 3 devices</small>
          <button onClick={() => act("/api/devices/edge-03/sync")}>
            Synchronize FS-DRONE-NORTH →
          </button>
        </div>
      </section>
      <section className="device-grid">
        {(data.devices || []).map((d: AnyRecord) => (
          <article className="device-card panel" key={d.id}>
            <header>
              <div className={`device-state ${d.state}`}>
                <i />
                {d.state}
              </div>
              <button>•••</button>
            </header>
            <h3>{d.name}</h3>
            <p>{d.site}</p>
            <div className="device-metrics">
              <span>
                Battery <b>{d.battery}%</b>
                <i>
                  <em style={{ width: `${d.battery}%` }} />
                </i>
              </span>
              <span>
                CPU <b>{d.cpu}%</b>
                <i>
                  <em style={{ width: `${d.cpu}%` }} />
                </i>
              </span>
              <span>
                Storage <b>{d.storage}%</b>
                <i>
                  <em style={{ width: `${d.storage}%` }} />
                </i>
              </span>
            </div>
            <div className="device-footer">
              <span>
                Model <b>{d.model}</b>
              </span>
              <span>
                Queue <b>{d.pending} jobs</b>
              </span>
            </div>
            <footer>
              <small>Last sync {d.last_sync}</small>
              {d.pending > 0 ? (
                <button onClick={() => act(`/api/devices/${d.id}/sync`)}>
                  Sync queue ↻
                </button>
              ) : (
                <button
                  onClick={() =>
                    act(`/api/devices/${d.id}/mode`, { mode: "offline" })
                  }
                >
                  Simulate offline
                </button>
              )}
            </footer>
          </article>
        ))}
      </section>
      <section className="panel device-events">
        <PanelHead
          kicker="DEVICE ACTIVITY"
          title="Edge synchronization & health events"
          action="Open logs"
        />
        {(data.events || []).slice(0, 5).map((e: AnyRecord) => (
          <div key={e.id}>
            <i>↻</i>
            <span>
              <b>{e.action}</b>
              <small>
                {e.actor} · {summarizeMetadata(e.metadata)}
              </small>
            </span>
            <time>{fmtDate(e.at)}</time>
          </div>
        ))}
      </section>
    </div>
  );
}

function Models({
  data,
  act,
}: {
  data: AnyRecord;
  act: (p: string, b?: AnyRecord) => void;
}) {
  return (
    <div className="page-stack">
      <section className="model-banner panel">
        <div>
          <label>MODEL GOVERNANCE</label>
          <h2>
            Production model quality is <em>within guardrails.</em>
          </h2>
          <p>
            Monitoring combines labeled synthetic evaluations, human review
            acceptance, and confidence-distribution drift proxies.
          </p>
        </div>
        <div className="quality-score">
          <small>PRODUCTION QUALITY</small>
          <b>
            89<span>/100</span>
          </b>
          <i>
            <em style={{ width: "89%" }} />
          </i>
        </div>
      </section>
      <div className="model-grid">
        <section className="panel model-list">
          <PanelHead
            kicker="VERSION REGISTRY"
            title="Vision model releases"
            action="Model cards"
          />
          {(data.models || []).map((m: AnyRecord) => (
            <article
              key={m.id}
              className={m.status === "production" ? "deployed" : ""}
            >
              <div>
                <b>{m.version}</b>
                <span className={`model-status ${m.status}`}>{m.status}</span>
                <small>
                  Precision {Math.round(m.precision * 100)}% · Recall{" "}
                  {Math.round(m.recall * 100)}%
                </small>
              </div>
              {m.status !== "production" ? (
                <button onClick={() => act(`/api/models/${m.id}/deploy`)}>
                  Deploy simulation
                </button>
              ) : (
                <strong>● Live on {m.deployed_to} devices</strong>
              )}
            </article>
          ))}
        </section>
        <section className="panel distribution">
          <PanelHead
            kicker="CONFIDENCE DISTRIBUTION"
            title="Last 30 days"
            action="Dataset v3"
          />
          <div className="histogram">
            {(data.confidence_distribution || []).map(
              (x: AnyRecord, i: number) => (
                <div key={x.range}>
                  <i style={{ height: `${30 + x.count}px` }} />
                  <span>{x.range.replace("–", "–\n")}</span>
                </div>
              ),
            )}
          </div>
          <p className="chart-note">
            <i className="dot good" /> Distribution is stable against the
            validation baseline.
          </p>
        </section>
        <section className="panel evals">
          <PanelHead
            kicker="VALIDATION HISTORY"
            title="Evaluation suites"
            action="Run evaluation"
          />
          {(data.evaluations || []).map((e: AnyRecord) => (
            <div className="eval-row" key={e.dataset}>
              <div>
                <b>{e.dataset}</b>
                <small>{e.date} · synthetic labeled benchmark</small>
              </div>
              <span>
                <b>{Math.round(e.precision * 100)}%</b> precision
              </span>
              <span>
                <b>{Math.round(e.recall * 100)}%</b> recall
              </span>
              <button>View →</button>
            </div>
          ))}
        </section>
      </div>
    </div>
  );
}

function Reports({
  data,
  act,
}: {
  data: AnyRecord;
  act: (p: string, b?: AnyRecord) => void;
}) {
  return (
    <div className="report-layout">
      <section className="report-builder panel">
        <label>REPORT BUILDER</label>
        <h2>Field evidence, ready for decisions.</h2>
        <p>
          Choose the operational scope, review evidence, then export a signed
          synthetic demo PDF.
        </p>
        <div className="template-cards">
          <button className="chosen">
            <i>▤</i>
            <b>Executive inspection</b>
            <span>Summary, findings, maps, work orders</span>
          </button>
          <button>
            <i>◫</i>
            <b>Maintenance dispatch</b>
            <span>Issues, assignments, SLA context</span>
          </button>
        </div>
        <div className="scope-form">
          <label>PROJECT</label>
          <select>
            <option>Solar Farm Alpha</option>
            <option>North Utility Corridor</option>
          </select>
          <label>REPORTING PERIOD</label>
          <div>
            <input value="Jul 01, 2026" readOnly />
            <input value="Jul 07, 2026" readOnly />
          </div>
          <label>INCLUDE FINDINGS</label>
          <div className="check-row">
            <button className="check on">✓ Critical & high</button>
            <button className="check on">✓ Verified only</button>
            <button className="check">□ Image evidence</button>
          </div>
        </div>
        <button
          className="primary-button full"
          onClick={() =>
            act("/api/reports", {
              title: "Solar Farm Alpha — Inspection Report",
            })
          }
        >
          Generate report preview →
        </button>
      </section>
      <section className="report-preview">
        <div className="paper">
          <div className="paper-header">
            <span>
              FIELDSIGHT <b>EDGE</b>
            </span>
            <small>INSPECTION REPORT · SYNTHETIC DEMO</small>
          </div>
          <h1>{data.title || "Solar Farm Alpha — Inspection Report"}</h1>
          <p className="paper-sub">
            Issued 07 July 2026 · Prepared for operations review
          </p>
          <h3>Executive summary</h3>
          <p>{data.summary || "Loading report summary."}</p>
          <div className="paper-stats">
            {Object.entries(data.statistics || {}).map(([k, v]) => (
              <span key={k}>
                <b>{String(v)}</b>
                {k.replace("_", " ")}
              </span>
            ))}
          </div>
          <h3>Priority findings</h3>
          {(data.findings || []).slice(0, 3).map((d: AnyRecord) => (
            <div className="paper-finding" key={d.id}>
              <img
                src={`${API}/api/media/${d.media_id}/preview.svg`}
                alt="Synthetic report evidence"
              />
              <div>
                <span className={severityClass(d.severity)}>{d.severity}</span>
                <b>{d.label}</b>
                <p>
                  {d.asset_id?.toUpperCase()} · AI confidence{" "}
                  {Math.round(d.confidence * 100)}%
                </p>
              </div>
            </div>
          ))}
          <h3>Recommendations</h3>
          <ol>
            {(data.recommendations || []).map((x: string) => (
              <li key={x}>{x}</li>
            ))}
          </ol>
          <footer>
            FieldSight Edge · Evidence-first inspection operations · Synthetic
            data only
          </footer>
        </div>
      </section>
    </div>
  );
}
