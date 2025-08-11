import React, { useState } from 'react';
import api from '../services/api';

const CreateQuery: React.FC = () => {
  const [sqlText, setSqlText] = useState('');
  const [rows, setRows] = useState<any[]>([]);
  const [columns, setColumns] = useState<string[]>([]);
  const [meta, setMeta] = useState<any | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const runQuery = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.post('/query/sql', { sql: sqlText });
      const data = res.data?.rows || [];
      setRows(data);
      const cols = data[0] ? Object.keys(data[0]) : [];
      setColumns(cols);
      setMeta(res.data?.meta || null);
    } catch (e: any) {
      setError(e?.response?.data?.error || e?.message || 'Query failed');
      setRows([]);
      setColumns([]);
      setMeta(null);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Create Query</h1>
        <p className="text-gray-500">Run SQL against the active database</p>
      </div>

      <div className="bg-white rounded-2xl p-6 shadow border space-y-4">
        <textarea
          value={sqlText}
          onChange={(e) => setSqlText(e.target.value)}
          rows={6}
          className="w-full px-3 py-2 border rounded-lg font-mono text-sm"
          placeholder="Write any SQL query..."
        />
        <div className="flex items-center space-x-3">
          <button onClick={runQuery} disabled={loading || !sqlText.trim()} className="px-4 py-2 bg-blue-600 text-white rounded-lg disabled:opacity-50">
            {loading ? 'Running...' : 'Run Query'}
          </button>
          {error && <span className="text-sm text-red-600">{error}</span>}
        </div>
      </div>

      {meta && (
        <div className="bg-white rounded-2xl p-4 shadow border text-sm text-gray-700">
          <div className="flex flex-wrap gap-x-6 gap-y-1">
            {meta.command && <div><span className="font-medium">Command:</span> {meta.command}</div>}
            {typeof meta.rowCount === 'number' && <div><span className="font-medium">Row count:</span> {meta.rowCount}</div>}
            {Array.isArray(meta.rowsAffected) && <div><span className="font-medium">Rows affected:</span> {meta.rowsAffected.join(', ')}</div>}
            {Array.isArray(meta.fields) && meta.fields.length > 0 && <div><span className="font-medium">Fields:</span> {meta.fields.join(', ')}</div>}
          </div>
        </div>
      )}

      {rows.length > 0 && (
        <div className="bg-white rounded-2xl p-6 shadow border">
          <div className="overflow-x-auto">
            <table className="min-w-full border">
              <thead>
                <tr>
                  {columns.map((c) => (
                    <th key={c} className="px-3 py-2 text-left text-xs font-medium text-gray-600 uppercase tracking-wider border-b">{c}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((row, idx) => (
                  <tr key={idx} className="border-b">
                    {columns.map((c) => (
                      <td key={c} className="px-3 py-2 text-sm text-gray-800">{String(row[c] ?? '')}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default CreateQuery;
