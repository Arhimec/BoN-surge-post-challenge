import { useState, useEffect, useRef, useCallback } from "react";

const STATS_URL = "http://localhost:8420/stats";
const POLL_MS = 2000;

const C = {
  bg: "#0a0e14",
  surface: "#111820",
  border: "#1a2230",
  text: "#c5cdd8",
  dim: "#5a6577",
  cyan: "#00e5ff",
  cyanDim: "rgba(0,229,255,0.15)",
  cyanGlow: "rgba(0,229,255,0.4)",
  green: "#00ff88",
  amber: "#ffb300",
  red: "#ff3d5a",
  purple: "#a855f7",
};

function formatNum(n) {
  if (n >= 1e6) return (n / 1e6).toFixed(2) + "M";
  if (n >= 1e3) return (n / 1e3).toFixed(1) + "K";
  return n.toLocaleString();
}

function formatTime(sec) {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
}

function MetricCard({ label, value, sub, color = C.cyan, big = false }) {
  return (
    <div
      style={{
        background: C.surface,
        border: `1px solid ${C.border}`,
        borderRadius: 8,
        padding: big ? "24px 20px" : "16px 14px",
        flex: 1,
        minWidth: big ? 200 : 140,
        position: "relative",
        overflow: "hidden",
      }}
    >
      <div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          height: 2,
          background: `linear-gradient(90deg, transparent, ${color}, transparent)`,
          opacity: 0.6,
        }}
      />
      <div
        style={{
          fontSize: 11,
          fontWeight: 600,
          textTransform: "uppercase",
          letterSpacing: "0.1em",
          color: C.dim,
          marginBottom: 8,
          fontFamily: "'JetBrains Mono', monospace",
        }}
      >
        {label}
      </div>
      <div
        style={{
          fontSize: big ? 40 : 28,
          fontWeight: 800,
          color,
          fontFamily: "'JetBrains Mono', monospace",
          lineHeight: 1,
          textShadow: `0 0 20px ${color}44`,
        }}
      >
        {value}
      </div>
      {sub && (
        <div
          style={{
            fontSize: 11,
            color: C.dim,
            marginTop: 6,
            fontFamily: "'JetBrains Mono', monospace",
          }}
        >
          {sub}
        </div>
      )}
    </div>
  );
}

function MiniChart({ data, width = 600, height = 160 }) {
  if (!data || data.length < 2) {
    return (
      <div
        style={{
          height,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          color: C.dim,
          fontFamily: "'JetBrains Mono', monospace",
          fontSize: 12,
        }}
      >
        Waiting for data...
      </div>
    );
  }

  const maxRate = Math.max(...data.map((d) => d.rate), 100);
  const padTop = 20;
  const padBottom = 30;
  const padLeft = 50;
  const padRight = 10;
  const chartW = width - padLeft - padRight;
  const chartH = height - padTop - padBottom;

  const points = data.map((d, i) => {
    const x = padLeft + (i / (data.length - 1)) * chartW;
    const y = padTop + chartH - (d.rate / maxRate) * chartH;
    return { x, y, ...d };
  });

  const pathD = points
    .map((p, i) => `${i === 0 ? "M" : "L"} ${p.x} ${p.y}`)
    .join(" ");

  const areaD =
    pathD +
    ` L ${points[points.length - 1].x} ${padTop + chartH} L ${padLeft} ${padTop + chartH} Z`;

  const yTicks = 5;
  const yLabels = Array.from({ length: yTicks + 1 }, (_, i) => {
    const val = (maxRate / yTicks) * i;
    const y = padTop + chartH - (val / maxRate) * chartH;
    return { val, y };
  });

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      style={{ width: "100%", height: "auto" }}
    >
      <defs>
        <linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={C.cyan} stopOpacity="0.3" />
          <stop offset="100%" stopColor={C.cyan} stopOpacity="0" />
        </linearGradient>
        <filter id="glow">
          <feGaussianBlur stdDeviation="2" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {yLabels.map((t, i) => (
        <g key={i}>
          <line
            x1={padLeft}
            y1={t.y}
            x2={width - padRight}
            y2={t.y}
            stroke={C.border}
            strokeWidth={0.5}
          />
          <text
            x={padLeft - 6}
            y={t.y + 3}
            textAnchor="end"
            fill={C.dim}
            fontSize={9}
            fontFamily="'JetBrains Mono', monospace"
          >
            {formatNum(Math.round(t.val))}
          </text>
        </g>
      ))}

      <path d={areaD} fill="url(#areaGrad)" />

      <path
        d={pathD}
        fill="none"
        stroke={C.cyan}
        strokeWidth={2}
        filter="url(#glow)"
      />

      {points.length > 0 && (
        <circle
          cx={points[points.length - 1].x}
          cy={points[points.length - 1].y}
          r={4}
          fill={C.cyan}
          filter="url(#glow)"
        />
      )}

      <text
        x={width / 2}
        y={height - 4}
        textAnchor="middle"
        fill={C.dim}
        fontSize={9}
        fontFamily="'JetBrains Mono', monospace"
      >
        Elapsed (seconds)
      </text>
    </svg>
  );
}

function MilestoneBar({ total, target = 2500000 }) {
  const pct = Math.min((total / target) * 100, 100);
  const hit = total >= target;
  return (
    <div style={{ marginTop: 4 }}>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          fontSize: 11,
          fontFamily: "'JetBrains Mono', monospace",
          color: C.dim,
          marginBottom: 4,
        }}
      >
        <span>
          {formatNum(total)} / {formatNum(target)}
        </span>
        <span style={{ color: hit ? C.green : C.amber }}>
          {hit ? "MILESTONE HIT ✓" : `${pct.toFixed(1)}%`}
        </span>
      </div>
      <div
        style={{
          height: 6,
          background: C.border,
          borderRadius: 3,
          overflow: "hidden",
        }}
      >
        <div
          style={{
            height: "100%",
            width: `${pct}%`,
            background: hit
              ? `linear-gradient(90deg, ${C.green}, ${C.cyan})`
              : `linear-gradient(90deg, ${C.cyan}, ${C.purple})`,
            borderRadius: 3,
            transition: "width 0.5s ease",
            boxShadow: `0 0 8px ${hit ? C.green : C.cyan}66`,
          }}
        />
      </div>
    </div>
  );
}

export default function TPSDashboard() {
  const [stats, setStats] = useState(null);
  const [connected, setConnected] = useState(false);
  const [error, setError] = useState(null);
  const intervalRef = useRef(null);

  const poll = useCallback(async () => {
    try {
      const res = await fetch(STATS_URL);
      const data = await res.json();
      setStats(data);
      setConnected(true);
      setError(null);
    } catch (_e) {
      setConnected(false);
      setError("Cannot reach stats server");
    }
  }, []);

  useEffect(() => {
    poll();
    intervalRef.current = setInterval(poll, POLL_MS);
    return () => {
      if (intervalRef.current !== null) {
        clearInterval(intervalRef.current);
      }
    };
  }, [poll]);

  const isLive = connected && stats !== null && stats.remainingSec > 0;

  return (
    <div
      style={{
        minHeight: "100vh",
        background: C.bg,
        color: C.text,
        fontFamily: "'JetBrains Mono', 'Fira Code', monospace",
        padding: "20px 24px",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          marginBottom: 24,
          flexWrap: "wrap",
          gap: 12,
        }}
      >
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <span style={{ fontSize: 28 }}>🐻</span>
            <div>
              <h1
                style={{
                  margin: 0,
                  fontSize: 18,
                  fontWeight: 800,
                  color: "#fff",
                  letterSpacing: "-0.02em",
                }}
              >
                SUPERRAREBEARS
              </h1>
              <div
                style={{
                  fontSize: 11,
                  color: C.dim,
                  letterSpacing: "0.08em",
                  textTransform: "uppercase",
                }}
              >
                Battle of Nodes · Supernova Surge · Challenge 2
              </div>
            </div>
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div
            style={{
              width: 8,
              height: 8,
              borderRadius: "50%",
              background: isLive ? C.green : connected ? C.amber : C.red,
              boxShadow: `0 0 8px ${isLive ? C.green : connected ? C.amber : C.red}`,
              animation: isLive ? "pulse 2s infinite" : "none",
            }}
          />
          <span
            style={{
              fontSize: 11,
              color: isLive ? C.green : connected ? C.amber : C.red,
              fontWeight: 600,
              textTransform: "uppercase",
            }}
          >
            {isLive
              ? `LIVE — ${stats?.windowLabel ?? "Spamming"}`
              : connected
              ? "IDLE"
              : "DISCONNECTED"}
          </span>
        </div>
      </div>

      {!connected && (
        <div
          style={{
            background: `${C.red}15`,
            border: `1px solid ${C.red}44`,
            borderRadius: 8,
            padding: "16px 20px",
            marginBottom: 20,
            fontSize: 13,
          }}
        >
          <strong style={{ color: C.red }}>Not connected.</strong>{" "}
          <span style={{ color: C.dim }}>
            Start the spam command to launch the stats server on port 8420.
          </span>
          <br />
          <code
            style={{
              display: "inline-block",
              marginTop: 8,
              background: C.bg,
              padding: "4px 8px",
              borderRadius: 4,
              fontSize: 12,
            }}
          >
            ./bon-surge spam erd1... 1800 "Window A"
          </code>
        </div>
      )}

      <div
        style={{
          display: "flex",
          gap: 12,
          flexWrap: "wrap",
          marginBottom: 16,
        }}
      >
        <MetricCard
          label="Total Transactions"
          value={stats ? formatNum(stats.totalSent) : "—"}
          sub={stats ? `${stats.totalSent.toLocaleString()} exact` : ""}
          color="#fff"
          big
        />
        <MetricCard
          label="Current TPS"
          value={stats ? formatNum(Math.round(stats.currentRate)) : "—"}
          sub="tx/sec"
          color={C.cyan}
          big
        />
        <MetricCard
          label="Peak TPS"
          value={stats ? formatNum(Math.round(stats.peakRate)) : "—"}
          sub="max observed"
          color={C.green}
          big
        />
      </div>

      <div
        style={{
          display: "flex",
          gap: 12,
          flexWrap: "wrap",
          marginBottom: 20,
        }}
      >
        <MetricCard
          label="Avg TPS"
          value={stats ? formatNum(Math.round(stats.avgRate)) : "—"}
          color={C.purple}
        />
        <MetricCard
          label="Active Wallets"
          value={stats ? String(stats.activeWallets) : "—"}
          sub="/1000"
          color={C.amber}
        />
        <MetricCard
          label="Elapsed"
          value={stats ? formatTime(stats.elapsedSec) : "—"}
          color={C.dim}
        />
        <MetricCard
          label="Remaining"
          value={stats ? formatTime(stats.remainingSec) : "—"}
          color={stats !== null && stats.remainingSec < 60 ? C.red : C.dim}
        />
      </div>

      <div
        style={{
          background: C.surface,
          border: `1px solid ${C.border}`,
          borderRadius: 8,
          padding: "14px 16px",
          marginBottom: 20,
        }}
      >
        <div
          style={{
            fontSize: 11,
            fontWeight: 600,
            textTransform: "uppercase",
            letterSpacing: "0.1em",
            color: C.dim,
            marginBottom: 6,
          }}
        >
          2.5M Milestone (Bonus Points)
        </div>
        <MilestoneBar total={stats?.totalSent ?? 0} />
      </div>

      <div
        style={{
          background: C.surface,
          border: `1px solid ${C.border}`,
          borderRadius: 8,
          padding: "14px 16px",
          marginBottom: 20,
        }}
      >
        <div
          style={{
            fontSize: 11,
            fontWeight: 600,
            textTransform: "uppercase",
            letterSpacing: "0.1em",
            color: C.dim,
            marginBottom: 8,
          }}
        >
          TPS Over Time
        </div>
        <MiniChart data={stats?.rateHistory ?? []} />
      </div>

      <div
        style={{
          display: "flex",
          gap: 20,
          flexWrap: "wrap",
          fontSize: 11,
          color: C.dim,
          fontFamily: "'JetBrains Mono', monospace",
        }}
      >
        <span>Chain: B (Supernova)</span>
        <span>Block: 600ms</span>
        <span>Wallets: 1,000</span>
        <span>Gas/tx: 50,000</span>
        <span>Mempool window: 96</span>
        <span>
          API:{" "}
          <a
            href="https://api.battleofnodes.com"
            style={{ color: C.cyan, textDecoration: "none" }}
            target="_blank"
            rel="noopener noreferrer"
          >
            api.battleofnodes.com
          </a>
        </span>
      </div>

      <style>{`
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.4; }
        }
      `}</style>
    </div>
  );
}
