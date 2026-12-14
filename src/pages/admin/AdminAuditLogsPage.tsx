import { useCallback, useEffect, useMemo, useState } from 'react';
import { RefreshCw, Search } from 'lucide-react';
import { Badge, Button, SectionHeading } from '@/components/common';
import { AlertBanner, EmptyState } from '@/components/feedback';
import { useDocumentTitle } from '@/hooks';
import { adminService, isSupabaseConfigured } from '@/services';
import type { AdminAuditLogRecord } from '@/types';
import { mapAuthErrorToFriendlyMessage } from '@/utils';

export function AdminAuditLogsPage() {
  useDocumentTitle('Audit Logs');
  const configured = isSupabaseConfigured();

  const [logs, setLogs] = useState<AdminAuditLogRecord[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [tableFilter, setTableFilter] = useState('all');
  const [isLoading, setIsLoading] = useState(configured);
  const [error, setError] = useState<string | null>(null);

  const loadLogs = useCallback(async () => {
    if (!configured) {
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    setError(null);
    try {
      const list = await adminService.listAuditLogs(200);
      setLogs(list);
    } catch (err) {
      setError(mapAuthErrorToFriendlyMessage(err));
    } finally {
      setIsLoading(false);
    }
  }, [configured]);

  useEffect(() => {
    void loadLogs();
  }, [loadLogs]);

  const distinctTables = useMemo(
    () => Array.from(new Set(logs.map((l) => l.targetTable))).sort(),
    [logs],
  );

  const filteredLogs = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return logs.filter((log) => {
      if (tableFilter !== 'all' && log.targetTable !== tableFilter) return false;
      if (q) {
        const hay = `${log.actionType} ${log.targetTable} ${log.targetLabel ?? ''} ${log.targetId ?? ''} ${log.actorId ?? ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [logs, searchTerm, tableFilter]);

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 border-b border-stone-border pb-6 sm:flex-row sm:items-end sm:justify-between">
        <SectionHeading
          as="h1"
          headingId="main-content"
          eyebrow="Immutable Governance"
          title="Admin Audit Logs"
          description="Tamper-resistant record of brand approvals, suspensions, product reviews, category changes, homepage publishes, and platform settings updates."
        />
        <Button type="button" variant="secondary" onClick={() => void loadLogs()} disabled={!configured}>
          <RefreshCw className="h-4 w-4" aria-hidden="true" />
          Refresh Logs
        </Button>
      </div>

      {!configured && (
        <AlertBanner
          tone="warning"
          title="Supabase not configured"
          description="Connect VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env.local and run migration 0005 to view admin audit logs."
        />
      )}

      {error && <AlertBanner tone="warning" title="Audit Log Notice" description={error} />}

      <div className="flex flex-col gap-4 border border-stone-border bg-surface p-5 md:flex-row md:items-center md:justify-between">
        <div className="relative flex-1 sm:max-w-sm">
          <label htmlFor="audit-search" className="sr-only">
            Search audit logs
          </label>
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-muted"
            aria-hidden="true"
          />
          <input
            id="audit-search"
            type="search"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search action, target record, or actor ID..."
            className="min-h-[2.5rem] w-full border border-stone-border bg-alabaster pl-9 pr-3 text-xs text-forest"
          />
        </div>

        <select
          aria-label="Filter by target table"
          value={tableFilter}
          onChange={(e) => setTableFilter(e.target.value)}
          className="min-h-[2.5rem] border border-stone-border bg-alabaster px-3 text-xs text-forest"
        >
          <option value="all">All Tables</option>
          {distinctTables.map((tbl) => (
            <option key={tbl} value={tbl}>
              {tbl}
            </option>
          ))}
        </select>
      </div>

      {isLoading ? (
        <div className="border border-stone-border bg-surface p-10 text-center text-sm text-stone-muted">
          Loading immutable audit trail...
        </div>
      ) : filteredLogs.length === 0 ? (
        <EmptyState
          eyebrow="Audit Trail"
          title="No administrative events recorded yet"
          description="Brand reviews, product approvals, category edits, and settings updates automatically append chronological records here."
        />
      ) : (
        <div className="overflow-x-auto border border-stone-border bg-surface">
          <table className="w-full min-w-[60rem] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-stone-border bg-sand/40 font-semibold uppercase tracking-editorial text-forest">
                <th className="px-4 py-3">Timestamp</th>
                <th className="px-4 py-3">Action Performed</th>
                <th className="px-4 py-3">Target Table</th>
                <th className="px-4 py-3">Affected Record</th>
                <th className="px-4 py-3">Admin Actor ID</th>
                <th className="px-4 py-3">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-border/70">
              {filteredLogs.map((log) => (
                <tr key={log.id} className="align-top hover:bg-alabaster/60">
                  <td className="px-4 py-3 whitespace-nowrap text-stone-muted">
                    {new Date(log.createdAt).toLocaleString('en-IN')}
                  </td>
                  <td className="px-4 py-3">
                    <Badge tone="sand">{log.actionType}</Badge>
                  </td>
                  <td className="px-4 py-3 font-mono text-stone-muted">{log.targetTable}</td>
                  <td className="px-4 py-3">
                    <span className="block font-medium text-forest">
                      {log.targetLabel || '—'}
                    </span>
                    {log.targetId && (
                      <span className="font-mono text-[0.65rem] text-stone-subtle">
                        {log.targetId}
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 font-mono text-[0.68rem] text-stone-subtle">
                    {log.actorId || 'System'}
                  </td>
                  <td className="px-4 py-3 max-w-xs">
                    <pre className="max-h-20 overflow-auto bg-alabaster p-2 font-mono text-[0.65rem] text-forest">
                      {JSON.stringify(log.details)}
                    </pre>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
