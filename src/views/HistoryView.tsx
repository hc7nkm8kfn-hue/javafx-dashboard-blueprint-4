import React, { useState, useMemo } from 'react';
import { PredictionRun, Reservoir } from '../types';
import {
  History,
  Search,
  Filter,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Database,
  Trash2,
  Eye,
  Download,
  Terminal,
  RefreshCw,
  CheckCircle2,
  SlidersHorizontal,
  X,
  FileSpreadsheet,
  AlertTriangle,
  Info,
  ShieldCheck,
  Cpu,
  Layers,
  Code2,
} from 'lucide-react';

interface HistoryViewProps {
  predictionHistory: PredictionRun[];
  onDeleteHistory: (id: number) => void;
  reservoirs?: Reservoir[];
}

export const HistoryView: React.FC<HistoryViewProps> = ({
  predictionHistory,
  onDeleteHistory,
  reservoirs = [],
}) => {
  // Search state
  const [searchTerm, setSearchTerm] = useState<string>('');

  // Filter states
  const [selectedReservoirFilter, setSelectedReservoirFilter] = useState<string>('ALL');
  const [selectedAlgorithmFilter, setSelectedAlgorithmFilter] = useState<string>('ALL');
  const [selectedRiskFilter, setSelectedRiskFilter] = useState<string>('ALL');

  // Sorting states
  const [sortBy, setSortBy] = useState<'timestamp' | 'maeScore' | 'reservoirName' | 'algorithm'>('timestamp');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');

  // Pagination states
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(5);

  // Inspector Modal state
  const [selectedRunForModal, setSelectedRunForModal] = useState<PredictionRun | null>(null);

  // Database Panel Toggle
  const [showDbConsole, setShowDbConsole] = useState<boolean>(true);
  const [activeDbTab, setActiveDbTab] = useState<'SQL_QUERY' | 'SCHEMA' | 'POOL_METRICS'>('SQL_QUERY');

  // Filter & Search Logic
  const filteredHistory = useMemo(() => {
    return predictionHistory.filter((run) => {
      // Search term matching
      const matchesSearch =
        searchTerm === '' ||
        run.reservoirName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        run.userName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        run.algorithm.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (run.depletionMonth && run.depletionMonth.toLowerCase().includes(searchTerm.toLowerCase())) ||
        `PR-${run.id}`.toLowerCase().includes(searchTerm.toLowerCase());

      // Reservoir filter
      const matchesReservoir =
        selectedReservoirFilter === 'ALL' ||
        run.reservoirName === selectedReservoirFilter ||
        String(run.reservoirId) === selectedReservoirFilter;

      // Algorithm filter
      const matchesAlgorithm =
        selectedAlgorithmFilter === 'ALL' || run.algorithm === selectedAlgorithmFilter;

      // Risk level filter
      const isCriticalRisk = run.depletionMonth && !run.depletionMonth.toLowerCase().includes('none');
      const matchesRisk =
        selectedRiskFilter === 'ALL' ||
        (selectedRiskFilter === 'DEPLETION_RISK' && isCriticalRisk) ||
        (selectedRiskFilter === 'SAFE' && !isCriticalRisk);

      return matchesSearch && matchesReservoir && matchesAlgorithm && matchesRisk;
    });
  }, [predictionHistory, searchTerm, selectedReservoirFilter, selectedAlgorithmFilter, selectedRiskFilter]);

  // Sorting Logic
  const sortedHistory = useMemo(() => {
    return [...filteredHistory].sort((a, b) => {
      let comparison = 0;
      if (sortBy === 'timestamp') {
        comparison = a.timestamp.localeCompare(b.timestamp);
      } else if (sortBy === 'maeScore') {
        comparison = a.maeScore - b.maeScore;
      } else if (sortBy === 'reservoirName') {
        comparison = a.reservoirName.localeCompare(b.reservoirName);
      } else if (sortBy === 'algorithm') {
        comparison = a.algorithm.localeCompare(b.algorithm);
      }

      return sortOrder === 'asc' ? comparison : -comparison;
    });
  }, [filteredHistory, sortBy, sortOrder]);

  // Pagination Logic
  const totalItems = sortedHistory.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safeCurrentPage = Math.min(currentPage, totalPages);

  const paginatedHistory = useMemo(() => {
    const startIndex = (safeCurrentPage - 1) * pageSize;
    return sortedHistory.slice(startIndex, startIndex + pageSize);
  }, [sortedHistory, safeCurrentPage, pageSize]);

  // Handle Sort Change Toggle
  const handleSortChange = (field: 'timestamp' | 'maeScore' | 'reservoirName' | 'algorithm') => {
    if (sortBy === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(field);
      setSortOrder('desc');
    }
    setCurrentPage(1);
  };

  // Reset All Filters
  const handleResetFilters = () => {
    setSearchTerm('');
    setSelectedReservoirFilter('ALL');
    setSelectedAlgorithmFilter('ALL');
    setSelectedRiskFilter('ALL');
    setSortBy('timestamp');
    setSortOrder('desc');
    setCurrentPage(1);
  };

  // Generated SQL Query String for DB Console Simulation
  const generatedSqlQuery = useMemo(() => {
    const whereClauses: string[] = ['1=1'];
    if (selectedReservoirFilter !== 'ALL') {
      whereClauses.push(`p.reservoir_id = '${selectedReservoirFilter}'`);
    }
    if (selectedAlgorithmFilter !== 'ALL') {
      whereClauses.push(`p.algorithm = '${selectedAlgorithmFilter}'`);
    }
    if (selectedRiskFilter === 'DEPLETION_RISK') {
      whereClauses.push(`p.depletion_month IS NOT NULL AND p.depletion_month NOT LIKE '%None%'`);
    } else if (selectedRiskFilter === 'SAFE') {
      whereClauses.push(`(p.depletion_month IS NULL OR p.depletion_month LIKE '%None%')`);
    }
    if (searchTerm) {
      whereClauses.push(`(r.name ILIKE '%${searchTerm}%' OR u.username ILIKE '%${searchTerm}%')`);
    }

    const orderByCol =
      sortBy === 'timestamp'
        ? 'p.created_at'
        : sortBy === 'maeScore'
        ? 'p.mae_score'
        : sortBy === 'reservoirName'
        ? 'r.name'
        : 'p.algorithm';

    const offset = (safeCurrentPage - 1) * pageSize;

    return `SELECT p.id, p.created_at, u.username, r.name AS reservoir_name,
       p.algorithm, p.window_size, p.alpha_smoothing, p.mae_score, p.depletion_month
FROM prediction_history p
JOIN reservoir r ON p.reservoir_id = r.id
JOIN sys_user u ON p.user_id = u.id
WHERE ${whereClauses.join('\n  AND ')}
ORDER BY ${orderByCol} ${sortOrder.toUpperCase()}
LIMIT ${pageSize} OFFSET ${offset};`;
  }, [
    selectedReservoirFilter,
    selectedAlgorithmFilter,
    selectedRiskFilter,
    searchTerm,
    sortBy,
    sortOrder,
    pageSize,
    safeCurrentPage,
  ]);

  // CSV Export Handler
  const handleExportHistoryCsv = () => {
    const headers = [
      'ID',
      'Timestamp',
      'User',
      'Reservoir',
      'Algorithm',
      'Window Size',
      'Smoothing Alpha',
      'MAE Score (mm)',
      'Depletion Month',
    ];
    const csvRows = [
      headers.join(','),
      ...sortedHistory.map((run) =>
        [
          run.id,
          `"${run.timestamp}"`,
          `"${run.userName}"`,
          `"${run.reservoirName}"`,
          `"${run.algorithm}"`,
          run.windowSize,
          run.smoothingFactor,
          run.maeScore,
          `"${run.depletionMonth || 'Safe'}"`,
        ].join(',')
      ),
    ];

    const blob = new Blob([csvRows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `AquaCast_Prediction_History_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="p-4 max-w-7xl mx-auto space-y-5">
      {/* Header Bar */}
      <div className="bg-[#162335] p-4 rounded-xl border border-[#1E3A5F] flex flex-col md:flex-row justify-between items-start md:items-center gap-3 shadow-lg">
        <div className="flex items-center space-x-3">
          <div className="p-2.5 bg-[#17A2B8]/10 rounded-xl border border-[#17A2B8]/30">
            <History className="w-6 h-6 text-[#17A2B8]" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <h1 className="text-lg font-bold text-white">Module 9: Prediction History Log & Audit Engine</h1>
              <span className="px-2 py-0.5 text-[10px] font-mono font-bold uppercase bg-[#17A2B8]/20 text-[#17A2B8] rounded border border-[#17A2B8]/40">
                JDBC / DAO Persistence
              </span>
            </div>
            <p className="text-xs text-[#9AA0A6]">
              Search, filter, sort, and paginate persisted historical forecast runs with JDBC database audit logging
            </p>
          </div>
        </div>

        {/* Top Actions */}
        <div className="flex items-center space-x-2">
          <button
            onClick={() => setShowDbConsole(!showDbConsole)}
            className={`px-3 py-1.5 text-xs font-bold rounded-lg border flex items-center space-x-1.5 transition ${
              showDbConsole
                ? 'bg-[#17A2B8]/20 border-[#17A2B8] text-[#00D4FF]'
                : 'bg-[#101B2B] border-[#1E3A5F] text-[#9AA0A6] hover:text-white'
            }`}
          >
            <Database className="w-4 h-4" />
            <span>DB Console</span>
          </button>

          <button
            onClick={handleExportHistoryCsv}
            className="px-3 py-1.5 bg-[#101B2B] hover:bg-[#1C2D45] border border-[#1E3A5F] text-xs font-bold text-gray-200 hover:text-white rounded-lg flex items-center space-x-1.5 transition"
          >
            <Download className="w-4 h-4 text-emerald-400" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* Search, Filter & Sort Controls Card */}
      <div className="bg-[#162335] border border-[#1E3A5F] p-4 rounded-xl shadow-lg space-y-3">
        <div className="flex items-center justify-between border-b border-[#1E3A5F] pb-2.5">
          <div className="flex items-center space-x-2 text-xs font-bold text-white uppercase tracking-wider">
            <SlidersHorizontal className="w-4 h-4 text-[#17A2B8]" />
            <span>Search, Filter & Sorting Controls</span>
          </div>

          <button
            onClick={handleResetFilters}
            className="text-[11px] text-[#17A2B8] hover:underline font-semibold flex items-center space-x-1"
          >
            <X className="w-3.5 h-3.5" />
            <span>Reset Filters</span>
          </button>
        </div>

        {/* Inputs Grid */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 text-xs">
          {/* Search Box (4 cols) */}
          <div className="md:col-span-4 relative">
            <label className="block text-[11px] text-[#9AA0A6] mb-1 font-semibold">Search Log Entries:</label>
            <div className="relative">
              <Search className="w-4 h-4 text-[#9AA0A6] absolute left-2.5 top-2.5" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder="Search reservoir, user, algorithm, or month..."
                className="w-full bg-[#101B2B] border border-[#1E3A5F] text-white pl-8 pr-3 py-2 rounded-lg focus:outline-none focus:border-[#17A2B8]"
              />
              {searchTerm && (
                <button
                  onClick={() => setSearchTerm('')}
                  className="absolute right-2.5 top-2.5 text-[#9AA0A6] hover:text-white text-xs font-bold"
                >
                  ×
                </button>
              )}
            </div>
          </div>

          {/* Filter: Reservoir (3 cols) */}
          <div className="md:col-span-3">
            <label className="block text-[11px] text-[#9AA0A6] mb-1 font-semibold">Filter by Reservoir:</label>
            <select
              value={selectedReservoirFilter}
              onChange={(e) => {
                setSelectedReservoirFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full bg-[#101B2B] border border-[#1E3A5F] text-white p-2 rounded-lg focus:outline-none focus:border-[#17A2B8]"
            >
              <option value="ALL">All Reservoirs ({predictionHistory.length})</option>
              {reservoirs.map((r) => (
                <option key={r.id} value={r.name}>
                  {r.name}
                </option>
              ))}
            </select>
          </div>

          {/* Filter: Algorithm (2 cols) */}
          <div className="md:col-span-2">
            <label className="block text-[11px] text-[#9AA0A6] mb-1 font-semibold">Filter Algorithm:</label>
            <select
              value={selectedAlgorithmFilter}
              onChange={(e) => {
                setSelectedAlgorithmFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full bg-[#101B2B] border border-[#1E3A5F] text-white p-2 rounded-lg focus:outline-none focus:border-[#17A2B8]"
            >
              <option value="ALL">All Models</option>
              <option value="SMA">SMA (Simple)</option>
              <option value="WMA">WMA (Weighted)</option>
              <option value="EMA">EMA (Exponential)</option>
            </select>
          </div>

          {/* Filter: Depletion Risk Status (3 cols) */}
          <div className="md:col-span-3">
            <label className="block text-[11px] text-[#9AA0A6] mb-1 font-semibold">Risk Condition:</label>
            <select
              value={selectedRiskFilter}
              onChange={(e) => {
                setSelectedRiskFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full bg-[#101B2B] border border-[#1E3A5F] text-white p-2 rounded-lg focus:outline-none focus:border-[#17A2B8]"
            >
              <option value="ALL">All Statuses</option>
              <option value="DEPLETION_RISK">⚠️ Depletion Risk Detected</option>
              <option value="SAFE">✅ Safe Horizon</option>
            </select>
          </div>
        </div>

        {/* Sort Chips Bar */}
        <div className="pt-2 flex flex-wrap items-center justify-between gap-2 border-t border-[#1E3A5F]/60 text-xs">
          <div className="flex items-center space-x-2 text-[#9AA0A6]">
            <ArrowUpDown className="w-3.5 h-3.5 text-[#17A2B8]" />
            <span className="font-semibold">Sort By Column:</span>
            <div className="flex items-center space-x-1.5">
              <button
                onClick={() => handleSortChange('timestamp')}
                className={`px-2.5 py-1 rounded-md border font-semibold transition ${
                  sortBy === 'timestamp'
                    ? 'bg-[#17A2B8]/20 border-[#17A2B8] text-white'
                    : 'bg-[#101B2B] border-[#1E3A5F] text-[#9AA0A6] hover:text-white'
                }`}
              >
                Date {sortBy === 'timestamp' && (sortOrder === 'asc' ? '↑' : '↓')}
              </button>

              <button
                onClick={() => handleSortChange('maeScore')}
                className={`px-2.5 py-1 rounded-md border font-semibold transition ${
                  sortBy === 'maeScore'
                    ? 'bg-[#17A2B8]/20 border-[#17A2B8] text-white'
                    : 'bg-[#101B2B] border-[#1E3A5F] text-[#9AA0A6] hover:text-white'
                }`}
              >
                MAE Score {sortBy === 'maeScore' && (sortOrder === 'asc' ? '↑' : '↓')}
              </button>

              <button
                onClick={() => handleSortChange('reservoirName')}
                className={`px-2.5 py-1 rounded-md border font-semibold transition ${
                  sortBy === 'reservoirName'
                    ? 'bg-[#17A2B8]/20 border-[#17A2B8] text-white'
                    : 'bg-[#101B2B] border-[#1E3A5F] text-[#9AA0A6] hover:text-white'
                }`}
              >
                Reservoir {sortBy === 'reservoirName' && (sortOrder === 'asc' ? '↑' : '↓')}
              </button>

              <button
                onClick={() => handleSortChange('algorithm')}
                className={`px-2.5 py-1 rounded-md border font-semibold transition ${
                  sortBy === 'algorithm'
                    ? 'bg-[#17A2B8]/20 border-[#17A2B8] text-white'
                    : 'bg-[#101B2B] border-[#1E3A5F] text-[#9AA0A6] hover:text-white'
                }`}
              >
                Algorithm {sortBy === 'algorithm' && (sortOrder === 'asc' ? '↑' : '↓')}
              </button>
            </div>
          </div>

          <div className="text-[#9AA0A6] text-[11px]">
            Found <span className="text-white font-bold">{filteredHistory.length}</span> matching runs
          </div>
        </div>
      </div>

      {/* Main Table Card */}
      <div className="bg-[#162335] border border-[#1E3A5F] rounded-2xl overflow-hidden shadow-xl space-y-0">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-gray-300">
            <thead className="bg-[#0F1B2D] text-[#9AA0A6] uppercase text-[10px] font-bold tracking-wider border-b border-[#1E3A5F]">
              <tr>
                <th className="py-3 px-4"># ID</th>
                <th className="py-3 px-4 cursor-pointer hover:text-white" onClick={() => handleSortChange('timestamp')}>
                  Timestamp {sortBy === 'timestamp' && (sortOrder === 'asc' ? '↑' : '↓')}
                </th>
                <th className="py-3 px-4">Performer</th>
                <th className="py-3 px-4 cursor-pointer hover:text-white" onClick={() => handleSortChange('reservoirName')}>
                  Reservoir {sortBy === 'reservoirName' && (sortOrder === 'asc' ? '↑' : '↓')}
                </th>
                <th className="py-3 px-4 cursor-pointer hover:text-white" onClick={() => handleSortChange('algorithm')}>
                  Model / Config {sortBy === 'algorithm' && (sortOrder === 'asc' ? '↑' : '↓')}
                </th>
                <th className="py-3 px-4 text-right cursor-pointer hover:text-white" onClick={() => handleSortChange('maeScore')}>
                  MAE Score {sortBy === 'maeScore' && (sortOrder === 'asc' ? '↑' : '↓')}
                </th>
                <th className="py-3 px-4 text-center">Depletion Risk</th>
                <th className="py-3 px-4 text-center">Actions</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-[#1E3A5F]/60 font-mono">
              {paginatedHistory.length === 0 ? (
                <tr>
                  <td colSpan={8} className="text-center py-10 text-[#9AA0A6] font-sans">
                    <div className="flex flex-col items-center justify-center space-y-2">
                      <AlertTriangle className="w-8 h-8 text-amber-400/60" />
                      <p className="text-sm font-semibold text-gray-300">No prediction history records match current filters</p>
                      <button
                        onClick={handleResetFilters}
                        className="px-3 py-1 bg-[#17A2B8] text-white text-xs font-bold rounded hover:bg-[#1FC3DB]"
                      >
                        Clear All Search & Filters
                      </button>
                    </div>
                  </td>
                </tr>
              ) : (
                paginatedHistory.map((run) => {
                  const isRisk = run.depletionMonth && !run.depletionMonth.toLowerCase().includes('none');

                  return (
                    <tr key={run.id} className="hover:bg-[#1C2D45] transition group">
                      <td className="py-3 px-4 font-bold text-[#17A2B8]">PR-{run.id}</td>
                      <td className="py-3 px-4 text-gray-200">{run.timestamp}</td>
                      <td className="py-3 px-4 font-sans font-semibold text-white">
                        <span className="px-2 py-0.5 bg-[#101B2B] rounded border border-[#1E3A5F] text-xs">
                          {run.userName}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-sans text-cyan-400 font-semibold">{run.reservoirName}</td>
                      <td className="py-3 px-4 font-sans">
                        <div className="flex items-center space-x-1.5">
                          <span className="px-2 py-0.5 rounded bg-[#101B2B] border border-[#1E3A5F] text-[#17A2B8] font-bold text-[11px]">
                            {run.algorithm}
                          </span>
                          <span className="text-[10px] text-[#9AA0A6]">
                            {run.algorithm === 'EMA' ? `α=${run.smoothingFactor}` : `w=${run.windowSize}`}
                          </span>
                        </div>
                      </td>

                      <td className="py-3 px-4 text-right">
                        <span
                          className={`font-bold ${
                            run.maeScore < 20
                              ? 'text-emerald-400'
                              : run.maeScore < 30
                              ? 'text-amber-400'
                              : 'text-rose-400'
                          }`}
                        >
                          {run.maeScore.toFixed(1)} mm
                        </span>
                      </td>

                      <td className="py-3 px-4 text-center">
                        {isRisk ? (
                          <span className="px-2.5 py-0.5 bg-rose-500/20 text-rose-300 border border-rose-500/40 rounded-full font-sans font-bold text-[10px] flex items-center justify-center space-x-1 mx-auto w-fit">
                            <AlertTriangle className="w-3 h-3 text-rose-400" />
                            <span>{run.depletionMonth}</span>
                          </span>
                        ) : (
                          <span className="px-2.5 py-0.5 bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 rounded-full font-sans font-bold text-[10px] flex items-center justify-center space-x-1 mx-auto w-fit">
                            <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                            <span>Safe Horizon</span>
                          </span>
                        )}
                      </td>

                      <td className="py-3 px-4 text-center">
                        <div className="flex items-center justify-center space-x-1.5">
                          <button
                            onClick={() => setSelectedRunForModal(run)}
                            className="p-1.5 rounded bg-[#101B2B] hover:bg-[#17A2B8] text-[#9AA0A6] hover:text-white transition"
                            title="Inspect Details"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>

                          <button
                            onClick={() => onDeleteHistory(run.id)}
                            className="p-1.5 rounded bg-[#101B2B] hover:bg-rose-500 text-[#9AA0A6] hover:text-white transition"
                            title="Delete History Record"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Controls Bar */}
        <div className="bg-[#101B2B] p-3 border-t border-[#1E3A5F] flex flex-col sm:flex-row justify-between items-center gap-3 text-xs">
          {/* Page size dropdown and status info */}
          <div className="flex items-center space-x-3 text-[#9AA0A6]">
            <div className="flex items-center space-x-1.5">
              <span>Rows per page:</span>
              <select
                value={pageSize}
                onChange={(e) => {
                  setPageSize(Number(e.target.value));
                  setCurrentPage(1);
                }}
                className="bg-[#162335] border border-[#1E3A5F] text-white p-1 rounded font-bold focus:outline-none"
              >
                <option value={5}>5</option>
                <option value={10}>10</option>
                <option value={20}>20</option>
                <option value={50}>50</option>
              </select>
            </div>

            <span>|</span>

            <div>
              Showing{' '}
              <span className="text-white font-bold">
                {totalItems === 0 ? 0 : (safeCurrentPage - 1) * pageSize + 1}
              </span>{' '}
              to{' '}
              <span className="text-white font-bold">
                {Math.min(safeCurrentPage * pageSize, totalItems)}
              </span>{' '}
              of <span className="text-white font-bold">{totalItems}</span> prediction records
            </div>
          </div>

          {/* Page Navigation Buttons */}
          <div className="flex items-center space-x-1 font-bold">
            <button
              onClick={() => setCurrentPage(1)}
              disabled={safeCurrentPage === 1}
              className="p-1.5 rounded bg-[#162335] border border-[#1E3A5F] text-[#9AA0A6] hover:text-white disabled:opacity-40 disabled:hover:text-[#9AA0A6] transition"
              title="First Page"
            >
              <ChevronsLeft className="w-4 h-4" />
            </button>

            <button
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={safeCurrentPage === 1}
              className="p-1.5 rounded bg-[#162335] border border-[#1E3A5F] text-[#9AA0A6] hover:text-white disabled:opacity-40 disabled:hover:text-[#9AA0A6] transition"
              title="Previous Page"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            {/* Page number buttons */}
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => (
              <button
                key={pageNum}
                onClick={() => setCurrentPage(pageNum)}
                className={`px-3 py-1 rounded border text-xs transition ${
                  safeCurrentPage === pageNum
                    ? 'bg-[#17A2B8] border-[#17A2B8] text-white font-extrabold'
                    : 'bg-[#162335] border-[#1E3A5F] text-[#9AA0A6] hover:text-white'
                }`}
              >
                {pageNum}
              </button>
            ))}

            <button
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={safeCurrentPage === totalPages}
              className="p-1.5 rounded bg-[#162335] border border-[#1E3A5F] text-[#9AA0A6] hover:text-white disabled:opacity-40 disabled:hover:text-[#9AA0A6] transition"
              title="Next Page"
            >
              <ChevronRight className="w-4 h-4" />
            </button>

            <button
              onClick={() => setCurrentPage(totalPages)}
              disabled={safeCurrentPage === totalPages}
              className="p-1.5 rounded bg-[#162335] border border-[#1E3A5F] text-[#9AA0A6] hover:text-white disabled:opacity-40 disabled:hover:text-[#9AA0A6] transition"
              title="Last Page"
            >
              <ChevronsRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Database Console Simulation Panel (Toggleable) */}
      {showDbConsole && (
        <div className="bg-[#162335] border border-[#1E3A5F] rounded-2xl p-4 shadow-xl space-y-3 font-mono text-xs">
          <div className="flex items-center justify-between border-b border-[#1E3A5F] pb-2">
            <div className="flex items-center space-x-2">
              <Terminal className="w-4 h-4 text-[#17A2B8]" />
              <span className="font-bold text-white uppercase tracking-wider font-sans">
                PostgreSQL / JDBC DAO Persistence Inspector
              </span>
              <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-400 text-[10px] border border-emerald-500/30 font-bold">
                ● Connected (HikariCP)
              </span>
            </div>

            <div className="flex space-x-1 font-sans text-xs">
              <button
                onClick={() => setActiveDbTab('SQL_QUERY')}
                className={`px-3 py-1 rounded-md transition ${
                  activeDbTab === 'SQL_QUERY'
                    ? 'bg-[#101B2B] text-[#00D4FF] border border-[#17A2B8]/40 font-bold'
                    : 'text-gray-400 hover:text-white'
                }`}
              >
                SQL Query Log
              </button>
              <button
                onClick={() => setActiveDbTab('SCHEMA')}
                className={`px-3 py-1 rounded-md transition ${
                  activeDbTab === 'SCHEMA'
                    ? 'bg-[#101B2B] text-[#00D4FF] border border-[#17A2B8]/40 font-bold'
                    : 'text-gray-400 hover:text-white'
                }`}
              >
                DB Schema
              </button>
              <button
                onClick={() => setActiveDbTab('POOL_METRICS')}
                className={`px-3 py-1 rounded-md transition ${
                  activeDbTab === 'POOL_METRICS'
                    ? 'bg-[#101B2B] text-[#00D4FF] border border-[#17A2B8]/40 font-bold'
                    : 'text-gray-400 hover:text-white'
                }`}
              >
                Connection Pool
              </button>
            </div>
          </div>

          {/* Console Content */}
          {activeDbTab === 'SQL_QUERY' && (
            <div className="bg-[#0F1B2D] p-3 rounded-xl border border-[#1E3A5F] space-y-2">
              <div className="flex justify-between text-[11px] text-[#9AA0A6]">
                <span>Generated Parametrized JDBC Prepared Statement:</span>
                <span className="text-emerald-400 font-bold">Execution Latency: 3.8 ms</span>
              </div>
              <pre className="text-emerald-300 font-mono text-[11px] overflow-x-auto p-2 bg-[#0A121E] rounded border border-[#1E3A5F]/60">
                {generatedSqlQuery}
              </pre>
            </div>
          )}

          {activeDbTab === 'SCHEMA' && (
            <div className="bg-[#0F1B2D] p-3 rounded-xl border border-[#1E3A5F] space-y-2 text-gray-300">
              <div className="text-[11px] text-[#9AA0A6] font-bold">Table: prediction_history (PostgreSQL 16)</div>
              <table className="w-full text-left text-[11px] border border-[#1E3A5F]">
                <thead className="bg-[#101B2B] text-[#17A2B8]">
                  <tr>
                    <th className="p-1.5 border border-[#1E3A5F]">Column Name</th>
                    <th className="p-1.5 border border-[#1E3A5F]">Data Type</th>
                    <th className="p-1.5 border border-[#1E3A5F]">Constraint</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1E3A5F]">
                  <tr>
                    <td className="p-1.5 border border-[#1E3A5F] font-bold">id</td>
                    <td className="p-1.5 border border-[#1E3A5F]">BIGSERIAL</td>
                    <td className="p-1.5 border border-[#1E3A5F] text-amber-400">PRIMARY KEY</td>
                  </tr>
                  <tr>
                    <td className="p-1.5 border border-[#1E3A5F]">created_at</td>
                    <td className="p-1.5 border border-[#1E3A5F]">TIMESTAMP</td>
                    <td className="p-1.5 border border-[#1E3A5F]">NOT NULL, INDEX(idx_pred_date)</td>
                  </tr>
                  <tr>
                    <td className="p-1.5 border border-[#1E3A5F]">reservoir_id</td>
                    <td className="p-1.5 border border-[#1E3A5F]">BIGINT</td>
                    <td className="p-1.5 border border-[#1E3A5F] text-cyan-400">FOREIGN KEY (reservoir.id)</td>
                  </tr>
                  <tr>
                    <td className="p-1.5 border border-[#1E3A5F]">algorithm</td>
                    <td className="p-1.5 border border-[#1E3A5F]">VARCHAR(20)</td>
                    <td className="p-1.5 border border-[#1E3A5F]">CHECK (algorithm IN ('SMA','WMA','EMA'))</td>
                  </tr>
                  <tr>
                    <td className="p-1.5 border border-[#1E3A5F]">mae_score</td>
                    <td className="p-1.5 border border-[#1E3A5F]">NUMERIC(8,2)</td>
                    <td className="p-1.5 border border-[#1E3A5F]">NOT NULL</td>
                  </tr>
                </tbody>
              </table>
            </div>
          )}

          {activeDbTab === 'POOL_METRICS' && (
            <div className="bg-[#0F1B2D] p-3 rounded-xl border border-[#1E3A5F] grid grid-cols-2 md:grid-cols-4 gap-3 text-center">
              <div className="p-2.5 bg-[#101B2B] rounded-lg border border-[#1E3A5F]">
                <span className="text-[10px] text-[#9AA0A6] block font-sans">Active Connections</span>
                <span className="text-lg font-bold text-emerald-400">4 / 20</span>
              </div>
              <div className="p-2.5 bg-[#101B2B] rounded-lg border border-[#1E3A5F]">
                <span className="text-[10px] text-[#9AA0A6] block font-sans">Idle Pool Size</span>
                <span className="text-lg font-bold text-cyan-400">12</span>
              </div>
              <div className="p-2.5 bg-[#101B2B] rounded-lg border border-[#1E3A5F]">
                <span className="text-[10px] text-[#9AA0A6] block font-sans">Max Connection Lifetime</span>
                <span className="text-lg font-bold text-white">1800 sec</span>
              </div>
              <div className="p-2.5 bg-[#101B2B] rounded-lg border border-[#1E3A5F]">
                <span className="text-[10px] text-[#9AA0A6] block font-sans">Driver Class</span>
                <span className="text-xs font-bold text-gray-300 font-mono">org.postgresql.Driver</span>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Inspector Modal */}
      {selectedRunForModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#162335] border border-[#1E3A5F] rounded-2xl max-w-2xl w-full p-6 shadow-2xl space-y-4">
            <div className="flex justify-between items-start border-b border-[#1E3A5F] pb-3">
              <div className="flex items-center space-x-2">
                <ShieldCheck className="w-6 h-6 text-[#17A2B8]" />
                <div>
                  <h3 className="text-base font-bold text-white">
                    Prediction Audit Record PR-{selectedRunForModal.id}
                  </h3>
                  <p className="text-xs text-[#9AA0A6] font-mono">
                    Logged: {selectedRunForModal.timestamp} by {selectedRunForModal.userName}
                  </p>
                </div>
              </div>

              <button
                onClick={() => setSelectedRunForModal(null)}
                className="p-1 rounded bg-[#101B2B] text-gray-400 hover:text-white font-bold"
              >
                ✕
              </button>
            </div>

            {/* Run Detail Summary Grid */}
            <div className="grid grid-cols-2 gap-3 font-mono text-xs">
              <div className="p-3 bg-[#101B2B] rounded-xl border border-[#1E3A5F]">
                <span className="text-[10px] text-[#9AA0A6] block font-sans">Target Reservoir</span>
                <span className="font-bold text-cyan-400 text-sm">{selectedRunForModal.reservoirName}</span>
              </div>

              <div className="p-3 bg-[#101B2B] rounded-xl border border-[#1E3A5F]">
                <span className="text-[10px] text-[#9AA0A6] block font-sans">Forecast Model</span>
                <span className="font-bold text-[#17A2B8] text-sm">{selectedRunForModal.algorithm} Model</span>
              </div>

              <div className="p-3 bg-[#101B2B] rounded-xl border border-[#1E3A5F]">
                <span className="text-[10px] text-[#9AA0A6] block font-sans">Window Size / Alpha</span>
                <span className="font-bold text-white text-sm">
                  {selectedRunForModal.algorithm === 'EMA'
                    ? `α = ${selectedRunForModal.smoothingFactor}`
                    : `Window = ${selectedRunForModal.windowSize} months`}
                </span>
              </div>

              <div className="p-3 bg-[#101B2B] rounded-xl border border-[#1E3A5F]">
                <span className="text-[10px] text-[#9AA0A6] block font-sans">Mean Absolute Error (MAE)</span>
                <span className="font-bold text-emerald-400 text-sm">{selectedRunForModal.maeScore} mm</span>
              </div>
            </div>

            {/* Depletion Condition Banner */}
            <div className="p-3 bg-[#101B2B] rounded-xl border border-[#1E3A5F] flex items-center justify-between text-xs">
              <span className="text-[#9AA0A6] font-semibold">Predicted Depletion Month:</span>
              <span className="font-bold text-amber-400 text-sm">
                {selectedRunForModal.depletionMonth || 'No Depletion in Horizon'}
              </span>
            </div>

            {/* Footer Modal Buttons */}
            <div className="pt-2 flex justify-end space-x-2">
              <button
                onClick={() => setSelectedRunForModal(null)}
                className="px-4 py-2 bg-[#101B2B] hover:bg-[#1C2D45] text-xs font-bold text-gray-300 rounded-lg border border-[#1E3A5F]"
              >
                Close Inspector
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
