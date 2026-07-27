'use client';

import { useState, useEffect, useCallback } from 'react';

interface Submission {
  id: string;
  widgetId: string;
  fields: Record<string, unknown>;
  geo: { country?: string; city?: string; provider?: string } | null;
  status: string;
  spamScore: number;
  createdAt: string;
  widget?: { name: string; type: string };
}

interface Stats {
  total: number;
  today: number;
  spamCount: number;
  topCountries: { country: string; count: number }[];
  dailyCounts: Record<string, number>;
}

interface DashboardData {
  submissions: Submission[];
  pagination: { total: number; page: number; limit: number; totalPages: number };
  stats: Stats;
}

export default function DashboardPage() {
  const [token, setToken] = useState('');
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [page, setPage] = useState(1);

  // Try to load token from localStorage
  useEffect(() => {
    const saved = localStorage.getItem('wp_token');
    if (saved) setToken(saved);
  }, []);

  const fetchData = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`/api/dashboard/submissions?page=${page}&limit=20`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        if (res.status === 401) {
          setError('Invalid or expired token. Please log in again.');
          localStorage.removeItem('wp_token');
          setToken('');
          return;
        }
        throw new Error(`HTTP ${res.status}`);
      }
      const json = await res.json();
      setData(json);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load data');
    } finally {
      setLoading(false);
    }
  }, [token, page]);

  useEffect(() => { fetchData(); }, [fetchData]);

  if (!token) {
    return (
      <div className="dashboard-content">
        <div className="auth-prompt">
          <h2>Authentication Required</h2>
          <p>Please <a href="/">log in</a> to access the dashboard.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="dashboard-content">
      <div className="dashboard-header">
        <h1>Submissions Dashboard</h1>
        <button className="btn btn-secondary" onClick={fetchData} disabled={loading}>
          {loading ? 'Loading...' : '↻ Refresh'}
        </button>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {data && (
        <>
          {/* Stat Cards */}
          <div className="stat-grid">
            <div className="stat-card">
              <div className="stat-label">Total Submissions</div>
              <div className="stat-value">{data.stats.total}</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Today</div>
              <div className="stat-value">{data.stats.today}</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Spam Flagged</div>
              <div className="stat-value stat-warning">{data.stats.spamCount}</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Top Countries</div>
              <div className="stat-countries">
                {data.stats.topCountries.length > 0
                  ? data.stats.topCountries.slice(0, 3).map((c) => (
                      <span key={c.country} className="country-badge">
                        {c.country} ({c.count})
                      </span>
                    ))
                  : <span className="stat-muted">No data yet</span>}
              </div>
            </div>
          </div>

          {/* Chart */}
          <div className="chart-card">
            <h3>Submissions (Last 30 Days)</h3>
            <MiniChart data={data.stats.dailyCounts} />
          </div>

          {/* Table */}
          <div className="table-card">
            <h3>Recent Submissions</h3>
            <div className="table-wrapper">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Widget</th>
                    <th>Fields</th>
                    <th>Location</th>
                    <th>Status</th>
                    <th>Spam Score</th>
                  </tr>
                </thead>
                <tbody>
                  {data.submissions.map((s) => (
                    <tr key={s.id}>
                      <td>{new Date(s.createdAt).toLocaleString()}</td>
                      <td>
                        <span className="widget-badge">{s.widget?.name || s.widgetId.slice(0, 8)}</span>
                      </td>
                      <td className="fields-cell">
                        {Object.entries(s.fields || {})
                          .filter(([k]) => !k.startsWith('_'))
                          .map(([k, v]) => (
                            <span key={k} className="field-chip">{k}: {String(v)}</span>
                          ))}
                      </td>
                      <td>
                        {s.geo ? (
                          <span className="geo-badge">{s.geo.city}, {s.geo.country}</span>
                        ) : (
                          <span className="stat-muted">—</span>
                        )}
                      </td>
                      <td>
                        <span className={`status-badge status-${s.status}`}>{s.status}</span>
                      </td>
                      <td>
                        <span className={`spam-score ${s.spamScore >= 0.7 ? 'high' : s.spamScore > 0 ? 'medium' : 'low'}`}>
                          {s.spamScore.toFixed(2)}
                        </span>
                      </td>
                    </tr>
                  ))}
                  {data.submissions.length === 0 && (
                    <tr><td colSpan={6} className="empty-row">No submissions yet</td></tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {data.pagination.totalPages > 1 && (
              <div className="pagination">
                <button
                  className="btn btn-sm"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => p - 1)}
                >← Prev</button>
                <span className="page-info">
                  Page {data.pagination.page} of {data.pagination.totalPages}
                </span>
                <button
                  className="btn btn-sm"
                  disabled={page >= data.pagination.totalPages}
                  onClick={() => setPage((p) => p + 1)}
                >Next →</button>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}

/** Simple canvas-free bar chart using CSS */
function MiniChart({ data }: { data: Record<string, number> }) {
  // Generate last 30 days
  const days: string[] = [];
  for (let i = 29; i >= 0; i--) {
    const d = new Date(Date.now() - i * 24 * 60 * 60 * 1000);
    days.push(d.toISOString().split('T')[0]);
  }

  const values = days.map((d) => data[d] || 0);
  const max = Math.max(...values, 1);

  return (
    <div className="mini-chart">
      {days.map((day, i) => (
        <div key={day} className="chart-bar-container" title={`${day}: ${values[i]}`}>
          <div
            className="chart-bar"
            style={{ height: `${(values[i] / max) * 100}%` }}
          />
        </div>
      ))}
    </div>
  );
}
