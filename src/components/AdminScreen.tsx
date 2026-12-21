import {
  ArrowLeft,
  Download,
  Lock,
  RefreshCw,
  Search,
  Shield,
  Users,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import type { AdminUserRecord } from '../types/game';

interface AdminScreenProps {
  activeEmail: string;
  onBack: () => void;
}

const SESSION_SECRET_KEY = 'studydash_admin_secret_session';

function formatDateTime(iso: string): string {
  try {
    return new Date(iso).toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

export function AdminScreen({ activeEmail, onBack }: AdminScreenProps) {
  const [passcodeInput, setPasscodeInput] = useState('');
  const [unlockedSecret, setUnlockedSecret] = useState<string | null>(() =>
    sessionStorage.getItem(SESSION_SECRET_KEY)
  );
  const [users, setUsers] = useState<AdminUserRecord[]>([]);
  const [totalLogins, setTotalLogins] = useState(0);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchUsers = useCallback(
    async (secret: string) => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch('/api/admin-users', {
          headers: {
            'x-admin-email': activeEmail,
            'x-admin-secret': secret,
          },
        });
        const data = (await res.json()) as {
          error?: string;
          users?: AdminUserRecord[];
          totalLogins?: number;
        };

        if (!res.ok) {
          if (res.status === 401) {
            sessionStorage.removeItem(SESSION_SECRET_KEY);
            setUnlockedSecret(null);
          }
          setError(data.error ?? 'Unable to verify admin passcode.');
          setLoading(false);
          return;
        }

        sessionStorage.setItem(SESSION_SECRET_KEY, secret);
        setUnlockedSecret(secret);
        setUsers(data.users ?? []);
        setTotalLogins(data.totalLogins ?? 0);
      } catch {
        setError('Could not reach /api/admin-users. (Admin API works on your live Vercel deployment.)');
      } finally {
        setLoading(false);
      }
    },
    [activeEmail]
  );

  useEffect(() => {
    if (unlockedSecret) {
      void fetchUsers(unlockedSecret);
    }
  }, [unlockedSecret, fetchUsers]);

  const handleUnlock = async (e: FormEvent) => {
    e.preventDefault();
    const cleaned = passcodeInput.trim();
    if (!cleaned) {
      setError('Please enter your Admin Passcode.');
      return;
    }
    await fetchUsers(cleaned);
  };

  const handleLock = () => {
    sessionStorage.removeItem(SESSION_SECRET_KEY);
    setUnlockedSecret(null);
    setPasscodeInput('');
    setUsers([]);
  };

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return users;
    return users.filter(
      (u) => u.email.toLowerCase().includes(q) || u.displayName.toLowerCase().includes(q)
    );
  }, [users, search]);

  const activeTodayCount = useMemo(() => {
    const todayPrefix = new Date().toISOString().slice(0, 10);
    return users.filter((u) => u.lastSeenAt.startsWith(todayPrefix)).length;
  }, [users]);

  const handleExportCsv = () => {
    const header = ['Email', 'Display Name', 'Logins', 'First Seen', 'Last Active'];
    const rows = filteredUsers.map((u) => [
      u.email,
      u.displayName,
      String(u.loginCount),
      u.firstSeenAt,
      u.lastSeenAt,
    ]);
    const csv = [header, ...rows]
      .map((cols) => cols.map((c) => `"${c.replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `studydash-reviewers-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="page-shell">
      <div className="page-container" style={{ maxWidth: 860 }}>
        <header style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
          <button className="btn-white" onClick={onBack}>
            <ArrowLeft size={18} />
            <span>Back</span>
          </button>
          <div className="pill-badge" style={{ background: '#FFFFFF', border: '2px solid var(--sun-300)' }}>
            <Shield size={15} />
            <span>Owner Admin Directory</span>
          </div>
        </header>

        {!unlockedSecret ? (
          <section className="cute-card" style={{ maxWidth: 460, marginInline: 'auto', width: '100%' }}>
            <div style={{ textAlign: 'center', marginBottom: 14 }}>
              <div className="pill-badge" style={{ marginBottom: 8 }}>
                <Lock size={14} /> Protected Area
              </div>
              <h1 style={{ fontSize: '1.65rem', color: 'var(--sun-600)' }}>Admin Passcode</h1>
              <p style={{ fontSize: '0.86rem', fontWeight: 700, color: 'var(--ink-500)', marginTop: 4 }}>
                Signed in as {activeEmail}
              </p>
            </div>

            <form onSubmit={handleUnlock} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <input
                type="password"
                className="cute-input"
                value={passcodeInput}
                onChange={(e) => setPasscodeInput(e.target.value)}
                placeholder="Enter ADMIN_SECRET passcode"
              />
              {error && (
                <div style={{ color: '#DC2626', fontSize: '0.84rem', fontWeight: 700 }}>{error}</div>
              )}
              <button type="submit" className="btn-primary" disabled={loading}>
                {loading ? 'Verifying...' : 'Unlock Reviewer Directory'}
              </button>
            </form>
          </section>
        ) : (
          <section className="cute-card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
              <h1 style={{ fontSize: '1.65rem', color: 'var(--sun-600)', display: 'flex', alignItems: 'center', gap: 8 }}>
                <Users size={22} /> Reviewer Directory
              </h1>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <button className="btn-white" onClick={() => void fetchUsers(unlockedSecret)} disabled={loading}>
                  <RefreshCw size={15} /> Refresh
                </button>
                <button className="btn-white" onClick={handleExportCsv}>
                  <Download size={15} /> CSV
                </button>
                <button className="btn-white" onClick={handleLock}>
                  <Lock size={15} /> Lock
                </button>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(110px, 100%), 1fr))', gap: 10 }}>
              <div style={{ background: 'var(--sun-50)', border: '1.5px solid var(--sun-200)', borderRadius: 16, padding: 12, textAlign: 'center' }}>
                <div style={{ fontSize: '0.74rem', fontWeight: 800, color: 'var(--sun-600)' }}>TOTAL REVIEWERS</div>
                <div className="font-display" style={{ fontSize: '1.45rem', fontWeight: 700 }}>{users.length}</div>
              </div>
              <div style={{ background: 'var(--sun-50)', border: '1.5px solid var(--sun-200)', borderRadius: 16, padding: 12, textAlign: 'center' }}>
                <div style={{ fontSize: '0.74rem', fontWeight: 800, color: 'var(--sun-600)' }}>ACTIVE TODAY</div>
                <div className="font-display" style={{ fontSize: '1.45rem', fontWeight: 700 }}>{activeTodayCount}</div>
              </div>
              <div style={{ background: 'var(--sun-50)', border: '1.5px solid var(--sun-200)', borderRadius: 16, padding: 12, textAlign: 'center' }}>
                <div style={{ fontSize: '0.74rem', fontWeight: 800, color: 'var(--sun-600)' }}>TOTAL LOGINS</div>
                <div className="font-display" style={{ fontSize: '1.45rem', fontWeight: 700 }}>{totalLogins}</div>
              </div>
            </div>

            <div style={{ position: 'relative' }}>
              <Search size={16} color="#8C5E3C" style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)' }} />
              <input
                className="cute-input"
                style={{ paddingLeft: 38 }}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by email or name..."
              />
            </div>

            {error && <div style={{ color: '#DC2626', fontSize: '0.84rem', fontWeight: 700 }}>{error}</div>}

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {filteredUsers.map((u) => (
                <div
                  key={u.email}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: 8,
                    background: 'var(--sun-50)',
                    border: '1.5px solid var(--sun-200)',
                    borderRadius: 14,
                    padding: '10px 14px',
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 800, fontSize: '0.94rem' }}>{u.displayName}</div>
                    <div style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--ink-500)' }}>{u.email}</div>
                  </div>
                  <div style={{ textAlign: 'right', fontSize: '0.78rem', fontWeight: 700, color: 'var(--ink-700)' }}>
                    <div>{u.loginCount} login{u.loginCount === 1 ? '' : 's'}</div>
                    <div style={{ color: 'var(--ink-500)' }}>Last: {formatDateTime(u.lastSeenAt)}</div>
                  </div>
                </div>
              ))}
              {!loading && filteredUsers.length === 0 && (
                <p style={{ textAlign: 'center', color: 'var(--ink-500)', fontWeight: 700, padding: '16px 0' }}>
                  No reviewers found yet.
                </p>
              )}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
