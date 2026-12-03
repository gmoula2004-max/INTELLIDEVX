import React, { useState } from 'react';
import { FluxApiSpecification } from '../../../types';
import {
  Code2,
  Lock,
  Search,
  Copy,
  Check
} from 'lucide-react';

interface FluxRendererProps {
  apiSpecification: FluxApiSpecification;
}

export const FluxRenderer: React.FC<FluxRendererProps> = ({ apiSpecification }) => {
  const [searchFilter, setSearchFilter] = useState('');
  const [methodFilter, setMethodFilter] = useState<string>('ALL');
  const [selectedEndpointId, setSelectedEndpointId] = useState<string | null>(
    apiSpecification.endpoints[0]?.id || null
  );
  const [copied, setCopied] = useState(false);

  const { openApiVersion, baseUrl, authType, endpoints } = apiSpecification;

  const filteredEndpoints = endpoints.filter((ep) => {
    const matchesSearch =
      ep.path.toLowerCase().includes(searchFilter.toLowerCase()) ||
      ep.summary.toLowerCase().includes(searchFilter.toLowerCase()) ||
      ep.description.toLowerCase().includes(searchFilter.toLowerCase());
    const matchesMethod = methodFilter === 'ALL' || ep.method === methodFilter;
    return matchesSearch && matchesMethod;
  });

  const selectedEndpoint = endpoints.find((ep) => ep.id === selectedEndpointId) || endpoints[0];

  const getMethodBadge = (method: string) => {
    switch (method) {
      case 'GET':
        return <span className="px-2 py-0.5 rounded font-mono text-[10px] font-bold bg-sky-500/10 text-sky-400 border border-sky-500/30">GET</span>;
      case 'POST':
        return <span className="px-2 py-0.5 rounded font-mono text-[10px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">POST</span>;
      case 'PUT':
      case 'PATCH':
        return <span className="px-2 py-0.5 rounded font-mono text-[10px] font-bold bg-amber-500/10 text-amber-400 border border-amber-500/30">{method}</span>;
      case 'DELETE':
        return <span className="px-2 py-0.5 rounded font-mono text-[10px] font-bold bg-rose-500/10 text-rose-400 border border-rose-500/30">DELETE</span>;
      default:
        return <span className="px-2 py-0.5 rounded font-mono text-[10px] bg-neutral-800 text-neutral-300">{method}</span>;
    }
  };

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-white border border-slate-200/90 rounded-2xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-xs">
        <div>
          <span className="text-xs font-mono text-slate-500 uppercase font-bold">API Specification Standard</span>
          <h3 className="text-lg font-bold text-slate-900 mt-1 flex items-center gap-2 font-mono">
            <Code2 className="w-5 h-5 text-pink-600" />
            OpenAPI {openApiVersion} Specification
          </h3>
          <p className="text-xs text-slate-500 mt-1 font-mono">
            Base URL: <code className="text-pink-600 bg-pink-50 px-2 py-0.5 rounded border border-pink-200 font-bold">{baseUrl}</code> • Auth: <span className="text-slate-700 font-semibold">{authType}</span>
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="px-3 py-1 rounded-full bg-pink-50 text-pink-700 border border-pink-200 text-xs font-mono font-semibold">
            {endpoints.length} Endpoints
          </span>
          <span className="px-3 py-1 rounded-full bg-slate-100 text-slate-700 border border-slate-200 text-xs font-mono font-semibold">
            REST / JSON
          </span>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
          <input
            type="text"
            placeholder="Filter by route path or summary..."
            value={searchFilter}
            onChange={(e) => setSearchFilter(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder-slate-400 focus:outline-none focus:border-pink-500 font-mono"
          />
        </div>
        <div className="flex items-center gap-2 self-start sm:self-auto">
          <span className="text-xs font-mono text-slate-500">Method:</span>
          {['ALL', 'GET', 'POST', 'PUT', 'DELETE'].map((m) => (
            <button
              key={m}
              onClick={() => setMethodFilter(m)}
              className={`px-2.5 py-1 text-[11px] font-mono rounded-lg cursor-pointer uppercase transition-all ${
                methodFilter === m
                  ? 'bg-pink-600 text-white font-bold shadow-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {m}
            </button>
          ))}
        </div>
      </div>

      {/* Main Grid: Endpoint List + Detail Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left List */}
        <div className="lg:col-span-6 space-y-2.5">
          {filteredEndpoints.map((ep) => (
            <div
              key={ep.id}
              onClick={() => setSelectedEndpointId(ep.id)}
              className={`p-4 rounded-2xl border transition-all cursor-pointer space-y-2 shadow-xs ${
                selectedEndpoint?.id === ep.id
                  ? 'bg-pink-50/50 border-pink-400 ring-2 ring-pink-500/15'
                  : 'bg-white border-slate-200/90 hover:border-slate-300'
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5 font-mono text-xs">
                  {getMethodBadge(ep.method)}
                  <span className="font-bold text-slate-900 tracking-wide">{ep.path}</span>
                </div>
                {ep.authRequired && (
                  <span className="flex items-center gap-1 text-[10px] font-mono text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200 font-semibold">
                    <Lock className="w-2.5 h-2.5" /> Auth
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500 font-mono line-clamp-1">{ep.summary}</p>
              <div className="flex items-center justify-between text-[11px] font-mono text-slate-400 pt-2 border-t border-slate-100">
                <span>Tag: <span className="font-semibold text-slate-600">{ep.tag}</span></span>
                <span className="flex items-center gap-1">
                  Status: {ep.statusCodes.join(', ')}
                </span>
              </div>
            </div>
          ))}
        </div>

        {/* Right Detail Panel */}
        {selectedEndpoint && (
          <div className="lg:col-span-6 bg-white border border-slate-200/90 rounded-2xl p-5 space-y-4 shadow-xs">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div className="flex items-center gap-2">
                {getMethodBadge(selectedEndpoint.method)}
                <span className="font-mono text-sm font-bold text-slate-900">{selectedEndpoint.path}</span>
              </div>
              <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600 border border-slate-200 text-xs font-mono font-semibold">
                {selectedEndpoint.id}
              </span>
            </div>

            <div className="space-y-2">
              <span className="text-xs font-mono text-slate-600 uppercase font-bold block">Description:</span>
              <p className="text-xs text-slate-700 font-mono bg-slate-50 p-3 rounded-xl border border-slate-200 leading-relaxed">
                {selectedEndpoint.description}
              </p>
            </div>

            {selectedEndpoint.sampleRequest && (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono text-slate-600 uppercase font-bold">Request Body (JSON):</span>
                  <button
                    onClick={() => handleCopy(selectedEndpoint.sampleRequest || '')}
                    className="text-[11px] font-mono text-slate-500 hover:text-slate-900 flex items-center gap-1 cursor-pointer font-semibold"
                  >
                    {copied ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                    Copy
                  </button>
                </div>
                <pre className="text-xs font-mono text-sky-800 p-3.5 bg-sky-50/70 rounded-xl border border-sky-200 overflow-x-auto leading-relaxed">
                  {selectedEndpoint.sampleRequest}
                </pre>
              </div>
            )}

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono text-slate-600 uppercase font-bold">Response Payload (200 OK):</span>
                <button
                  onClick={() => handleCopy(selectedEndpoint.sampleResponse)}
                  className="text-[11px] font-mono text-slate-500 hover:text-slate-900 flex items-center gap-1 cursor-pointer font-semibold"
                >
                  {copied ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                  Copy
                </button>
              </div>
              <pre className="text-xs font-mono text-emerald-800 p-3.5 bg-emerald-50/70 rounded-xl border border-emerald-200 overflow-x-auto leading-relaxed">
                {selectedEndpoint.sampleResponse}
              </pre>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-3 border-t border-slate-200 text-xs font-mono">
              <div>
                <span className="text-slate-500 uppercase text-[10px] block font-bold">Supported Status Codes:</span>
                <div className="flex gap-1.5 mt-1 flex-wrap">
                  {selectedEndpoint.statusCodes.map((code) => (
                    <span key={code} className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 border border-slate-200 font-semibold">
                      {code}
                    </span>
                  ))}
                </div>
              </div>
              <div>
                <span className="text-slate-500 uppercase text-[10px] block font-bold">Auth Scheme:</span>
                <span className="text-amber-700 font-semibold block mt-1">{selectedEndpoint.authRequired ? 'Bearer JWT Required' : 'Public Access'}</span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
