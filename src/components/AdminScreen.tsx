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

const SESSION_SECRET_KEY = 'runrn_admin_secret_session';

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
    const header = ['Email', 'Nurse Name', 'Login Count', 'First Seen', 'Last Active'];
    const rows = users.map((u) => [
      `"${u.email.replace(/"/g, '""')}"`,
      `"${u.displayName.replace(/"/g, '""')}"`,
      String(u.loginCount),
      `"${u.firstSeenAt}"`,
      `"${u.lastSeenAt}"`,
    ]);
    const csv = [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `runrn-students-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="page-shell">
      <div className="bg-blobs">
        <div className="bg-blob" style={{ width: 260, height: 260, top: -60, right: -60 }} />
        <div className="bg-blob" style={{ width: 300, height: 300, bottom: -80, left: -70 }} />
      </div>

      <div className="page-container" style={{ maxWidth: 860 }}>
        {/* Header */}
        <header style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
          <button className="btn-white" onClick={onBack}>
            <ArrowLeft size={18} />
            <span>Back</span>
          </button>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {unlockedSecret && (
              <button className="btn-white" style={{ padding: '8px 14px', fontSize: '0.84rem' }} onClick={handleLock}>
                <Lock size={15} />
                <span>Lock</span>
              </button>
            )}
            <div className="pill-badge" style={{ background: '#FFFFFF', border: '2px solid var(--pink-200)' }}>
              <Shield size={15} />
              <span>Owner Admin</span>
            </div>
          </div>
        </header>

        {!unlockedSecret ? (
          <section
            className="cute-card"
            style={{
              maxWidth: 460,
              marginInline: 'auto',
              width: '100%',
              textAlign: 'center',
              display: 'flex',
              flexDirection: 'column',
              gap: 14,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'center' }}>
              <span className="pill-badge">
                <Lock size={14} /> Protected Area
              </span>
            </div>
            <h1 style={{ fontSize: '1.75rem', color: 'var(--pink-600)' }}>Admin Passcode 🛡️</h1>
            <p style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--berry-700)' }}>
              Enter your private Admin Passcode to view all students who signed in to RunRN.
            </p>

            <form onSubmit={handleUnlock} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <input
                className="cute-input"
                type="password"
                autoFocus
                placeholder="Enter Admin Passcode"
                value={passcodeInput}
                onChange={(e) => {
                  setPasscodeInput(e.target.value);
                  if (error) setError(null);
                }}
              />

              {error && (
                <div
                  style={{
                    fontSize: '0.84rem',
                    fontWeight: 800,
                    color: '#E11D48',
                    background: '#FFF1F4',
                    border: '1.5px solid #FECDD3',
                    borderRadius: 12,
                    padding: '8px 12px',
                  }}
                >
                  {error}
                </div>
              )}

              <button type="submit" className="btn-pink" disabled={loading}>
                <Shield size={18} />
                <span>{loading ? 'Checking...' : 'Unlock Student List'}</span>
              </button>
            </form>
          </section>
        ) : (
          <>
            {/* Overview Stats */}
            <section className="cute-card">
              <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
                <div>
                  <h1 style={{ fontSize: '1.8rem', color: 'var(--pink-600)' }}>Student Email Directory 🩺</h1>
                  <p style={{ fontSize: '0.88rem', fontWeight: 700, color: 'var(--berry-700)', marginTop: 2 }}>
                    Private owner view ({activeEmail})
                  </p>
                </div>

                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <button
                    className="btn-white"
                    style={{ padding: '9px 15px', fontSize: '0.86rem' }}
                    disabled={loading}
                    onClick={() => void fetchUsers(unlockedSecret)}
                  >
                    <RefreshCw size={15} />
                    <span>{loading ? 'Refreshing...' : 'Refresh'}</span>
                  </button>
                  <button
                    className="btn-pink"
                    style={{ padding: '9px 16px', fontSize: '0.86rem' }}
                    disabled={users.length === 0}
                    onClick={handleExportCsv}
                  >
                    <Download size={15} />
                    <span>Export CSV</span>
                  </button>
                </div>
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
                  gap: 10,
                  marginTop: 16,
                }}
              >
                <div style={{ background: 'var(--pink-50)', borderRadius: 18, padding: 14, textAlign: 'center' }}>
                  <div style={{ fontSize: '0.76rem', fontWeight: 800, color: 'var(--pink-500)' }}>UNIQUE STUDENTS</div>
                  <div className="font-display" style={{ fontSize: '1.6rem', fontWeight: 700 }}>
                    {users.length}
                  </div>
                </div>
                <div style={{ background: 'var(--pink-50)', borderRadius: 18, padding: 14, textAlign: 'center' }}>
                  <div style={{ fontSize: '0.76rem', fontWeight: 800, color: 'var(--pink-500)' }}>TOTAL LOGINS</div>
                  <div className="font-display" style={{ fontSize: '1.6rem', fontWeight: 700 }}>
                    {totalLogins}
                  </div>
                </div>
                <div style={{ background: 'var(--pink-50)', borderRadius: 18, padding: 14, textAlign: 'center' }}>
                  <div style={{ fontSize: '0.76rem', fontWeight: 800, color: 'var(--pink-500)' }}>ACTIVE TODAY</div>
                  <div className="font-display" style={{ fontSize: '1.6rem', fontWeight: 700 }}>
                    {activeTodayCount}
                  </div>
                </div>
              </div>
            </section>

            {/* Search & Student List */}
            <section className="cute-card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div style={{ position: 'relative' }}>
                <Search
                  size={17}
                  color="#9F6784"
                  style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)' }}
                />
                <input
                  className="cute-input"
                  style={{ paddingLeft: 40 }}
                  placeholder="Search by email or nurse name..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>

              {error && (
                <div style={{ color: '#E11D48', fontWeight: 800, fontSize: '0.86rem' }}>{error}</div>
              )}

              {filteredUsers.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '24px 10px', color: 'var(--berry-500)', fontWeight: 700 }}>
                  <Users size={28} style={{ marginBottom: 6, opacity: 0.6 }} />
                  <div>{users.length === 0 ? 'No students have logged in yet.' : 'No matching emails found.'}</div>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {filteredUsers.map((u) => (
                    <div
                      key={u.email}
                      style={{
                        display: 'flex',
                        flexWrap: 'wrap',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: 10,
                        padding: '12px 15px',
                        borderRadius: 16,
                        background: 'var(--pink-50)',
                        border: '1.5px solid var(--pink-100)',
                      }}
                    >
                      <div>
                        <div className="font-display" style={{ fontWeight: 700, fontSize: '1.02rem', color: 'var(--berry-900)' }}>
                          {u.displayName}{' '}
                          <span style={{ fontWeight: 700, fontSize: '0.86rem', color: 'var(--pink-600)' }}>
                            ({u.email})
                          </span>
                        </div>
                        <div style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--berry-500)', marginTop: 2 }}>
                          First seen: {formatDateTime(u.firstSeenAt)} • Last active: {formatDateTime(u.lastSeenAt)}
                        </div>
                      </div>

                      <span className="pill-badge">
                        {u.loginCount} {u.loginCount === 1 ? 'login' : 'logins'}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </>
        )}
      </div>
    </div>
  );
}
