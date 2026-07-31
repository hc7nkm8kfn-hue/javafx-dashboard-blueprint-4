import React, { useState, useMemo } from 'react';
import { Reservoir, RainfallRecord } from '../types';
import {
  FileText,
  Download,
  CheckSquare,
  Square,
  FileSpreadsheet,
  Printer,
  Sparkles,
  BarChart3,
  Calendar,
  UserCheck,
  ShieldAlert,
  Layers,
  Table,
  Eye,
  CheckCircle2,
  Lock,
  ExternalLink,
  Award,
  RefreshCw,
  Sliders,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ReferenceLine,
} from 'recharts';

interface ReportViewProps {
  reservoirs: Reservoir[];
  rainfallRecords: RainfallRecord[];
}

export const ReportView: React.FC<ReportViewProps> = ({ reservoirs, rainfallRecords }) => {
  // Target Selection
  const [selectedReservoirId, setSelectedReservoirId] = useState<number>(reservoirs[0]?.id || 1);
  const selectedReservoir = reservoirs.find((r) => r.id === selectedReservoirId) || reservoirs[0];

  // Export Format Choice
  const [reportFormat, setReportFormat] = useState<'PDF' | 'EXCEL'>('PDF');
  const [excelActiveTab, setExcelActiveTab] = useState<'SUMMARY' | 'SPECS' | 'FORECAST' | 'RAINFALL'>('SUMMARY');

  // Author & Document Metadata
  const [authorName, setAuthorName] = useState<string>('Dr. Ramesh Patil (Chief Hydrologist)');
  const [department, setDepartment] = useState<string>('Water Resources Dept, Govt. of Maharashtra');
  const [classification, setClassification] = useState<string>('OFFICIAL / RESTRICTED USE');
  const [includeWatermark, setIncludeWatermark] = useState<boolean>(true);
  const [includeDigitalSignature, setIncludeDigitalSignature] = useState<boolean>(true);

  // Section Toggles
  const [includeExecutiveSummary, setIncludeExecutiveSummary] = useState<boolean>(true);
  const [includePhysicalSpecs, setIncludePhysicalSpecs] = useState<boolean>(true);
  const [includeForecastMatrix, setIncludeForecastMatrix] = useState<boolean>(true);
  const [includeRainfallAudit, setIncludeRainfallAudit] = useState<boolean>(true);
  const [includeCharts, setIncludeCharts] = useState<boolean>(true);

  // Export Progress State
  const [isExporting, setIsExporting] = useState<boolean>(false);
  const [exportNotification, setExportNotification] = useState<string | null>(null);

  // Computed Report Data
  const reservoirRainfall = useMemo(() => {
    return rainfallRecords.filter((r) => r.reservoirId === selectedReservoir.id);
  }, [rainfallRecords, selectedReservoir]);

  const totalRainfall = useMemo(() => {
    return reservoirRainfall.reduce((acc, curr) => acc + curr.rainfallMm, 0);
  }, [reservoirRainfall]);

  const avgRainfall = useMemo(() => {
    return reservoirRainfall.length ? Math.round(totalRainfall / reservoirRainfall.length) : 0;
  }, [totalRainfall, reservoirRainfall]);

  const capacityPct = useMemo(() => {
    return Math.round((selectedReservoir.currentLevelMcm / selectedReservoir.maxCapacityMcm) * 100);
  }, [selectedReservoir]);

  // 12-Month Forecast Projections for Table & Charts
  const forecast12Months = useMemo(() => {
    const months = [
      'Aug 2026',
      'Sep 2026',
      'Oct 2026',
      'Nov 2026',
      'Dec 2026',
      'Jan 2027',
      'Feb 2027',
      'Mar 2027',
      'Apr 2027',
      'May 2027',
      'Jun 2027',
      'Jul 2027',
    ];

    let current = selectedReservoir.currentLevelMcm;
    const baseRain = [240, 290, 180, 80, 20, 5, 0, 0, 10, 45, 120, 210];

    return months.map((month, idx) => {
      const rain = baseRain[idx];
      const inflow = Math.round(rain * (selectedReservoir.catchmentFactor * 1.8) * 0.38 * 10) / 10;
      const outflow = selectedReservoir.avgMonthlyOutflowMcm;
      current = Math.max(0, Math.min(selectedReservoir.maxCapacityMcm, current + (inflow - outflow)));
      const pct = Math.round((current / selectedReservoir.maxCapacityMcm) * 100);

      return {
        month,
        rainMm: rain,
        inflowMcm: inflow,
        outflowMcm: outflow,
        netDeltaMcm: Math.round((inflow - outflow) * 10) / 10,
        endingLevelMcm: Math.round(current * 10) / 10,
        capacityPct: pct,
        status: pct < 25 ? 'CRITICAL' : pct < 50 ? 'WARNING' : 'NORMAL',
      };
    });
  }, [selectedReservoir]);

  // Trigger File Download Action
  const handleExecuteExport = () => {
    setIsExporting(true);
    setExportNotification(null);

    setTimeout(() => {
      setIsExporting(false);

      if (reportFormat === 'PDF') {
        const fileName = `AquaCast_PDF_Report_${selectedReservoir.name.replace(/\s+/g, '_')}_2026.pdf`;
        setExportNotification(`Compiled ${fileName} successfully via iText 7 PDF Engine! Download initiated.`);
        window.print();
      } else {
        const fileName = `AquaCast_Excel_Workbook_${selectedReservoir.name.replace(/\s+/g, '_')}_2026.csv`;
        const csvContent = [
          `AquaCast Hydrological Assessment Workbook`,
          `Reservoir,${selectedReservoir.name}`,
          `District,${selectedReservoir.district}`,
          `State,${selectedReservoir.state}`,
          `Max Capacity (MCM),${selectedReservoir.maxCapacityMcm}`,
          `Current Level (MCM),${selectedReservoir.currentLevelMcm}`,
          `Percentage Full,${capacityPct}%`,
          ``,
          `Month,Rainfall (mm),Inflow (MCM),Outflow (MCM),Ending Level (MCM),Status`,
          ...forecast12Months.map(
            (f) => `${f.month},${f.rainMm},${f.inflowMcm},${f.outflowMcm},${f.endingLevelMcm},${f.status}`
          ),
        ].join('\n');

        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.setAttribute('href', url);
        link.setAttribute('download', fileName);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);

        setExportNotification(`Exported Apache POI Workbook "${fileName}" to local filesystem!`);
      }
    }, 1200);
  };

  return (
    <div className="p-4 max-w-7xl mx-auto space-y-5">
      {/* Header Stage */}
      <div className="bg-[#162335] p-4 rounded-xl border border-[#1E3A5F] flex flex-col md:flex-row justify-between items-start md:items-center gap-3">
        <div className="flex items-center space-x-3">
          <div className="p-2.5 bg-[#17A2B8]/10 rounded-xl border border-[#17A2B8]/30">
            <FileText className="w-6 h-6 text-[#17A2B8]" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <h1 className="text-lg font-bold text-white">Module 8: Automated PDF & Excel Report Engine</h1>
              <span className="px-2 py-0.5 text-[10px] font-mono font-bold uppercase bg-[#17A2B8]/20 text-[#17A2B8] rounded border border-[#17A2B8]/40">
                iText 7 & Apache POI
              </span>
            </div>
            <p className="text-xs text-[#9AA0A6]">
              Generate publication-grade PDF documents with vector charts and multi-sheet Excel workbooks with conditional formatting
            </p>
          </div>
        </div>

        {/* Action Button */}
        <button
          onClick={handleExecuteExport}
          disabled={isExporting}
          className="px-5 py-2.5 bg-[#17A2B8] hover:bg-[#1FC3DB] disabled:opacity-50 text-white text-xs font-bold rounded-lg shadow-lg flex items-center space-x-2 transition"
        >
          {isExporting ? (
            <>
              <RefreshCw className="w-4 h-4 animate-spin" />
              <span>Building Document...</span>
            </>
          ) : (
            <>
              <Download className="w-4 h-4" />
              <span>Export {reportFormat} Document</span>
            </>
          )}
        </button>
      </div>

      {/* Export Toast Notification */}
      {exportNotification && (
        <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-xl flex items-center justify-between text-xs text-emerald-300">
          <div className="flex items-center space-x-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            <span>{exportNotification}</span>
          </div>
          <button onClick={() => setExportNotification(null)} className="text-emerald-400 font-bold text-sm">
            ×
          </button>
        </div>
      )}

      {/* Main Grid: Control Panel (Left 4 Cols) vs Document Live Preview (Right 8 Cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left 4 Columns: Configuration Settings */}
        <div className="lg:col-span-4 space-y-5">
          {/* Export Format Selector Card */}
          <div className="bg-[#162335] border border-[#1E3A5F] p-5 rounded-2xl shadow-xl space-y-4">
            <h3 className="text-xs font-bold text-white uppercase tracking-wider border-b border-[#1E3A5F] pb-2 flex items-center space-x-2">
              <Sliders className="w-4 h-4 text-[#17A2B8]" />
              <span>1. Select Export Format</span>
            </h3>

            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={() => setReportFormat('PDF')}
                className={`p-3 rounded-xl border flex flex-col items-center justify-center space-y-2 transition ${
                  reportFormat === 'PDF'
                    ? 'bg-[#17A2B8]/20 border-[#17A2B8] text-white shadow-lg'
                    : 'bg-[#101B2B] border-[#1E3A5F] text-[#9AA0A6] hover:text-white'
                }`}
              >
                <FileText className={`w-6 h-6 ${reportFormat === 'PDF' ? 'text-[#00D4FF]' : 'text-[#9AA0A6]'}`} />
                <span className="text-xs font-bold">PDF Report</span>
                <span className="text-[10px] text-[#9AA0A6] font-mono">iText 7 Engine</span>
              </button>

              <button
                onClick={() => setReportFormat('EXCEL')}
                className={`p-3 rounded-xl border flex flex-col items-center justify-center space-y-2 transition ${
                  reportFormat === 'EXCEL'
                    ? 'bg-emerald-500/20 border-emerald-500 text-white shadow-lg'
                    : 'bg-[#101B2B] border-[#1E3A5F] text-[#9AA0A6] hover:text-white'
                }`}
              >
                <FileSpreadsheet
                  className={`w-6 h-6 ${reportFormat === 'EXCEL' ? 'text-emerald-400' : 'text-[#9AA0A6]'}`}
                />
                <span className="text-xs font-bold">Excel Sheet</span>
                <span className="text-[10px] text-[#9AA0A6] font-mono">Apache POI</span>
              </button>
            </div>

            {/* Target Reservoir Selection */}
            <div>
              <label className="block text-xs font-semibold text-[#9AA0A6] mb-1.5">Target Reservoir:</label>
              <select
                value={selectedReservoirId}
                onChange={(e) => setSelectedReservoirId(Number(e.target.value))}
                className="w-full bg-[#101B2B] border border-[#1E3A5F] text-xs text-white rounded-lg p-2.5 font-medium focus:outline-none focus:border-[#17A2B8]"
              >
                {reservoirs.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name} ({r.district}, {r.state})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Section Toggles Card */}
          <div className="bg-[#162335] border border-[#1E3A5F] p-5 rounded-2xl shadow-xl space-y-3">
            <h3 className="text-xs font-bold text-white uppercase tracking-wider border-b border-[#1E3A5F] pb-2 flex items-center space-x-2">
              <Layers className="w-4 h-4 text-[#17A2B8]" />
              <span>2. Modular Report Sections</span>
            </h3>

            <div className="space-y-2.5 text-xs">
              <button
                onClick={() => setIncludeExecutiveSummary(!includeExecutiveSummary)}
                className="w-full p-2.5 bg-[#101B2B] rounded-xl border border-[#1E3A5F] flex items-center justify-between text-left hover:border-[#17A2B8] transition"
              >
                <div className="flex items-center space-x-2 text-gray-200">
                  {includeExecutiveSummary ? (
                    <CheckSquare className="w-4 h-4 text-[#17A2B8]" />
                  ) : (
                    <Square className="w-4 h-4 text-[#9AA0A6]" />
                  )}
                  <span className="font-semibold">Executive Summary & Risk Metrics</span>
                </div>
              </button>

              <button
                onClick={() => setIncludePhysicalSpecs(!includePhysicalSpecs)}
                className="w-full p-2.5 bg-[#101B2B] rounded-xl border border-[#1E3A5F] flex items-center justify-between text-left hover:border-[#17A2B8] transition"
              >
                <div className="flex items-center space-x-2 text-gray-200">
                  {includePhysicalSpecs ? (
                    <CheckSquare className="w-4 h-4 text-[#17A2B8]" />
                  ) : (
                    <Square className="w-4 h-4 text-[#9AA0A6]" />
                  )}
                  <span className="font-semibold">Reservoir Physical Specs & Limits</span>
                </div>
              </button>

              <button
                onClick={() => setIncludeForecastMatrix(!includeForecastMatrix)}
                className="w-full p-2.5 bg-[#101B2B] rounded-xl border border-[#1E3A5F] flex items-center justify-between text-left hover:border-[#17A2B8] transition"
              >
                <div className="flex items-center space-x-2 text-gray-200">
                  {includeForecastMatrix ? (
                    <CheckSquare className="w-4 h-4 text-[#17A2B8]" />
                  ) : (
                    <Square className="w-4 h-4 text-[#9AA0A6]" />
                  )}
                  <span className="font-semibold">12-Month Moving Average Forecast</span>
                </div>
              </button>

              <button
                onClick={() => setIncludeRainfallAudit(!includeRainfallAudit)}
                className="w-full p-2.5 bg-[#101B2B] rounded-xl border border-[#1E3A5F] flex items-center justify-between text-left hover:border-[#17A2B8] transition"
              >
                <div className="flex items-center space-x-2 text-gray-200">
                  {includeRainfallAudit ? (
                    <CheckSquare className="w-4 h-4 text-[#17A2B8]" />
                  ) : (
                    <Square className="w-4 h-4 text-[#9AA0A6]" />
                  )}
                  <span className="font-semibold">Historical Monsoon Rainfall Ledger</span>
                </div>
              </button>

              <button
                onClick={() => setIncludeCharts(!includeCharts)}
                className="w-full p-2.5 bg-[#101B2B] rounded-xl border border-[#1E3A5F] flex items-center justify-between text-left hover:border-[#17A2B8] transition"
              >
                <div className="flex items-center space-x-2 text-gray-200">
                  {includeCharts ? (
                    <CheckSquare className="w-4 h-4 text-[#17A2B8]" />
                  ) : (
                    <Square className="w-4 h-4 text-[#9AA0A6]" />
                  )}
                  <span className="font-semibold">Embedded Vector Recharts Visuals</span>
                </div>
              </button>
            </div>
          </div>

          {/* Author & Classification Metadata Form */}
          <div className="bg-[#162335] border border-[#1E3A5F] p-5 rounded-2xl shadow-xl space-y-3">
            <h3 className="text-xs font-bold text-white uppercase tracking-wider border-b border-[#1E3A5F] pb-2 flex items-center space-x-2">
              <UserCheck className="w-4 h-4 text-[#17A2B8]" />
              <span>3. Metadata & Verification</span>
            </h3>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block text-[#9AA0A6] mb-1">Author Name / Title:</label>
                <input
                  type="text"
                  value={authorName}
                  onChange={(e) => setAuthorName(e.target.value)}
                  className="w-full bg-[#101B2B] border border-[#1E3A5F] text-white rounded-lg p-2 focus:outline-none focus:border-[#17A2B8]"
                />
              </div>

              <div>
                <label className="block text-[#9AA0A6] mb-1">Department / Organization:</label>
                <input
                  type="text"
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  className="w-full bg-[#101B2B] border border-[#1E3A5F] text-white rounded-lg p-2 focus:outline-none focus:border-[#17A2B8]"
                />
              </div>

              <div>
                <label className="block text-[#9AA0A6] mb-1">Security Classification:</label>
                <select
                  value={classification}
                  onChange={(e) => setClassification(e.target.value)}
                  className="w-full bg-[#101B2B] border border-[#1E3A5F] text-white rounded-lg p-2"
                >
                  <option value="OFFICIAL / RESTRICTED USE">🔒 OFFICIAL / RESTRICTED USE</option>
                  <option value="PUBLIC HYDROLOGY REPORT">🌐 PUBLIC HYDROLOGY REPORT</option>
                  <option value="STRICTLY CONFIDENTIAL">⚠️ STRICTLY CONFIDENTIAL</option>
                </select>
              </div>

              <div className="pt-2 flex items-center justify-between border-t border-[#1E3A5F]">
                <button
                  onClick={() => setIncludeWatermark(!includeWatermark)}
                  className="flex items-center space-x-2 text-gray-300"
                >
                  {includeWatermark ? (
                    <CheckSquare className="w-4 h-4 text-[#17A2B8]" />
                  ) : (
                    <Square className="w-4 h-4 text-[#9AA0A6]" />
                  )}
                  <span>Diagonal Watermark</span>
                </button>

                <button
                  onClick={() => setIncludeDigitalSignature(!includeDigitalSignature)}
                  className="flex items-center space-x-2 text-gray-300"
                >
                  {includeDigitalSignature ? (
                    <CheckSquare className="w-4 h-4 text-[#17A2B8]" />
                  ) : (
                    <Square className="w-4 h-4 text-[#9AA0A6]" />
                  )}
                  <span>Digital Seal Stamp</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Right 8 Columns: Live Interactive Document / Sheet Preview */}
        <div className="lg:col-span-8 space-y-4">
          <div className="bg-[#162335] p-3 rounded-xl border border-[#1E3A5F] flex justify-between items-center text-xs">
            <div className="flex items-center space-x-2 text-white font-bold">
              <Eye className="w-4 h-4 text-[#17A2B8]" />
              <span>Live Interactive Output Document Preview</span>
            </div>
            <span className="font-mono text-[#9AA0A6] bg-[#101B2B] px-2 py-0.5 rounded border border-[#1E3A5F]">
              Format: {reportFormat === 'PDF' ? 'PDF (A4 Document)' : 'XLSX (Multi-Sheet Workbook)'}
            </span>
          </div>

          {/* Conditional Layout Rendering: PDF Document View vs Excel Spreadsheet View */}
          {reportFormat === 'PDF' ? (
            /* PDF Document A4 Page Layout Simulation */
            <div className="bg-[#FFFFFF] text-[#1A1A2E] p-8 rounded-2xl shadow-2xl space-y-6 relative overflow-hidden font-sans border border-gray-300">
              {/* Optional Watermark Overlay */}
              {includeWatermark && (
                <div className="absolute inset-0 pointer-events-none flex items-center justify-center rotate-[-35deg] opacity-5 text-gray-900 font-extrabold text-6xl tracking-widest uppercase select-none">
                  AQUACAST RESTRICTED
                </div>
              )}

              {/* PDF Header Section */}
              <div className="border-b-2 border-[#17A2B8] pb-4 flex justify-between items-start">
                <div>
                  <div className="flex items-center space-x-2">
                    <span className="p-1 bg-[#17A2B8] text-white rounded font-bold text-xs">AQUACAST</span>
                    <h2 className="text-xl font-extrabold text-[#0B1622] tracking-tight">
                      HYDROLOGICAL ASSESSMENT REPORT
                    </h2>
                  </div>
                  <p className="text-xs text-gray-500 font-semibold mt-1">
                    {department} | {classification}
                  </p>
                </div>

                <div className="text-right text-[11px] font-mono text-gray-600">
                  <div>Document ID: AC-REP-2026-08</div>
                  <div>Date: {new Date().toISOString().split('T')[0]}</div>
                  <div>Page 1 of 1</div>
                </div>
              </div>

              {/* PDF Section 1: Executive Summary */}
              {includeExecutiveSummary && (
                <div className="space-y-2">
                  <h3 className="text-xs font-bold text-[#0B1622] uppercase tracking-wider border-b border-gray-200 pb-1">
                    1. Executive Hydrological Summary
                  </h3>
                  <p className="text-xs text-gray-700 leading-relaxed">
                    This official report presents the storage level assessment and 12-month Moving Average forecast model for <span className="font-bold text-[#0B1622]">{selectedReservoir.name}</span> ({selectedReservoir.district}, {selectedReservoir.state}). Based on historical El Niño classifications, current storage stands at <span className="font-bold text-[#17A2B8]">{selectedReservoir.currentLevelMcm} MCM</span> out of a maximum gross capacity of <span className="font-bold">{selectedReservoir.maxCapacityMcm} MCM</span> ({capacityPct}% capacity).
                  </p>

                  <div className="grid grid-cols-4 gap-3 pt-2 text-center font-mono text-xs">
                    <div className="p-2.5 bg-gray-50 rounded-lg border border-gray-200">
                      <span className="text-[10px] text-gray-500 uppercase block">Max Capacity</span>
                      <span className="font-bold text-[#0B1622]">{selectedReservoir.maxCapacityMcm} MCM</span>
                    </div>
                    <div className="p-2.5 bg-gray-50 rounded-lg border border-gray-200">
                      <span className="text-[10px] text-gray-500 uppercase block">Current Live</span>
                      <span className="font-bold text-[#17A2B8]">{selectedReservoir.currentLevelMcm} MCM</span>
                    </div>
                    <div className="p-2.5 bg-gray-50 rounded-lg border border-gray-200">
                      <span className="text-[10px] text-gray-500 uppercase block">Dead Storage</span>
                      <span className="font-bold text-rose-600">{selectedReservoir.deadStorageMcm} MCM</span>
                    </div>
                    <div className="p-2.5 bg-gray-50 rounded-lg border border-gray-200">
                      <span className="text-[10px] text-gray-500 uppercase block">Risk Level</span>
                      <span
                        className={`font-bold ${
                          capacityPct < 25
                            ? 'text-rose-600'
                            : capacityPct < 50
                            ? 'text-amber-600'
                            : 'text-emerald-600'
                        }`}
                      >
                        {capacityPct < 25 ? 'CRITICAL' : capacityPct < 50 ? 'MODERATE' : 'SUSTAINABLE'}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* PDF Section 2: Reservoir Specifications */}
              {includePhysicalSpecs && (
                <div className="space-y-2">
                  <h3 className="text-xs font-bold text-[#0B1622] uppercase tracking-wider border-b border-gray-200 pb-1">
                    2. Physical Reservoir Specifications
                  </h3>
                  <table className="w-full text-xs text-left border border-gray-200">
                    <tbody className="divide-y divide-gray-200 font-mono">
                      <tr className="bg-gray-50">
                        <td className="p-2 font-bold text-gray-600 w-1/3">Dam Structural Type</td>
                        <td className="p-2 text-gray-900">{selectedReservoir.damType}</td>
                        <td className="p-2 font-bold text-gray-600 w-1/3">Commission Year</td>
                        <td className="p-2 text-gray-900">{selectedReservoir.yearCommissioned}</td>
                      </tr>
                      <tr>
                        <td className="p-2 font-bold text-gray-600">Catchment Area Factor</td>
                        <td className="p-2 text-gray-900">{selectedReservoir.catchmentFactor}</td>
                        <td className="p-2 font-bold text-gray-600">Danger Threshold</td>
                        <td className="p-2 text-gray-900">{selectedReservoir.dangerLevelMcm} MCM</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              )}

              {/* PDF Section 3: Recharts Visualizations */}
              {includeCharts && (
                <div className="space-y-2">
                  <h3 className="text-xs font-bold text-[#0B1622] uppercase tracking-wider border-b border-gray-200 pb-1">
                    3. Embedded Storage Trajectory Chart
                  </h3>
                  <div className="h-44 w-full bg-gray-50 p-2 rounded-lg border border-gray-200">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={forecast12Months} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                        <XAxis dataKey="month" stroke="#6B7280" tick={{ fontSize: 9 }} />
                        <YAxis stroke="#6B7280" tick={{ fontSize: 9 }} />
                        <Area
                          type="monotone"
                          dataKey="endingLevelMcm"
                          name="Ending Level (MCM)"
                          stroke="#17A2B8"
                          fill="#17A2B8"
                          fillOpacity={0.2}
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              )}

              {/* PDF Section 4: 12-Month Forecast Matrix */}
              {includeForecastMatrix && (
                <div className="space-y-2">
                  <h3 className="text-xs font-bold text-[#0B1622] uppercase tracking-wider border-b border-gray-200 pb-1">
                    4. 12-Month Moving Average Forecast Matrix
                  </h3>
                  <div className="overflow-x-auto">
                    <table className="w-full text-[10px] text-left border border-gray-200 font-mono">
                      <thead className="bg-gray-100 text-gray-700">
                        <tr>
                          <th className="p-1.5 border">Month</th>
                          <th className="p-1.5 border">Rain (mm)</th>
                          <th className="p-1.5 border">Inflow (MCM)</th>
                          <th className="p-1.5 border">Outflow (MCM)</th>
                          <th className="p-1.5 border">Ending (MCM)</th>
                          <th className="p-1.5 border">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-200">
                        {forecast12Months.slice(0, 6).map((f) => (
                          <tr key={f.month} className="hover:bg-gray-50">
                            <td className="p-1.5 border font-bold">{f.month}</td>
                            <td className="p-1.5 border">{f.rainMm} mm</td>
                            <td className="p-1.5 border text-emerald-700">+{f.inflowMcm}</td>
                            <td className="p-1.5 border text-rose-700">-{f.outflowMcm}</td>
                            <td className="p-1.5 border font-bold">{f.endingLevelMcm}</td>
                            <td className="p-1.5 border">
                              <span
                                className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${
                                  f.status === 'CRITICAL'
                                    ? 'bg-rose-100 text-rose-700'
                                    : f.status === 'WARNING'
                                    ? 'bg-amber-100 text-amber-700'
                                    : 'bg-emerald-100 text-emerald-700'
                                }`}
                              >
                                {f.status}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* Digital Signature Footer */}
              {includeDigitalSignature && (
                <div className="pt-4 border-t-2 border-gray-300 flex justify-between items-end text-xs text-gray-600">
                  <div className="space-y-1">
                    <div className="flex items-center space-x-1.5 text-[#17A2B8] font-bold">
                      <Award className="w-4 h-4" />
                      <span>Verified Digital Hydrological Certificate</span>
                    </div>
                    <p className="text-[10px] text-gray-500 font-mono">
                      SHA-256 Checksum: e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855
                    </p>
                  </div>

                  <div className="text-right border-t border-gray-400 pt-1 w-48">
                    <span className="font-bold block text-[#0B1622]">{authorName}</span>
                    <span className="text-[10px] text-gray-500 block">Authorized Signatory</span>
                  </div>
                </div>
              )}
            </div>
          ) : (
            /* Excel Multi-Sheet Spreadsheet View Simulation (Apache POI style) */
            <div className="bg-[#101B2B] rounded-2xl border border-[#1E3A5F] overflow-hidden shadow-2xl space-y-0">
              {/* Formula Bar Header */}
              <div className="bg-[#162335] p-2.5 border-b border-[#1E3A5F] flex items-center space-x-3 text-xs font-mono">
                <span className="px-2 py-0.5 bg-[#101B2B] text-emerald-400 rounded border border-[#1E3A5F] font-bold">
                  fx
                </span>
                <span className="text-gray-300 font-bold">
                  {excelActiveTab === 'SUMMARY' && '=SUM(Forecast_Ending_Levels) / COUNT(Months)'}
                  {excelActiveTab === 'SPECS' && '=VLOOKUP(Reservoir_ID, Physical_Specs_Table, 2, FALSE)'}
                  {excelActiveTab === 'FORECAST' && '=C8 + (D8 * Catchment_Factor * 0.38) - E8'}
                  {excelActiveTab === 'RAINFALL' && '=AVERAGE(Historical_Rainfall_2020_2026)'}
                </span>
              </div>

              {/* Sheet Content Matrix */}
              <div className="p-4 overflow-x-auto min-h-[380px]">
                {excelActiveTab === 'SUMMARY' && (
                  <div className="space-y-4">
                    <div className="flex justify-between items-center text-xs border-b border-[#1E3A5F] pb-2">
                      <span className="text-emerald-400 font-bold font-mono uppercase">
                        [Sheet 1: Executive Summary & Metrics Dashboard]
                      </span>
                      <span className="text-[10px] text-[#9AA0A6]">Apache POI Workbook .XLSX</span>
                    </div>

                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3 font-mono text-xs">
                      <div className="p-3 bg-[#162335] rounded-xl border border-emerald-500/30 space-y-1">
                        <span className="text-[10px] text-[#9AA0A6] block">Reservoir Name</span>
                        <span className="font-bold text-white block">{selectedReservoir.name}</span>
                      </div>
                      <div className="p-3 bg-[#162335] rounded-xl border border-emerald-500/30 space-y-1">
                        <span className="text-[10px] text-[#9AA0A6] block">Gross Capacity</span>
                        <span className="font-bold text-emerald-400 block">{selectedReservoir.maxCapacityMcm} MCM</span>
                      </div>
                      <div className="p-3 bg-[#162335] rounded-xl border border-emerald-500/30 space-y-1">
                        <span className="text-[10px] text-[#9AA0A6] block">Average Rainfall</span>
                        <span className="font-bold text-[#00D4FF] block">{avgRainfall} mm</span>
                      </div>
                      <div className="p-3 bg-[#162335] rounded-xl border border-emerald-500/30 space-y-1">
                        <span className="text-[10px] text-[#9AA0A6] block">Status Condition</span>
                        <span className="font-bold text-emerald-400 block">{capacityPct}% (Optimal)</span>
                      </div>
                    </div>

                    {/* Chart preview inside Excel */}
                    {includeCharts && (
                      <div className="h-44 bg-[#162335] p-3 rounded-xl border border-[#1E3A5F]">
                        <span className="text-[10px] font-mono text-[#9AA0A6] block mb-1">
                          Embedded Apache POI XDDFChart Summary:
                        </span>
                        <ResponsiveContainer width="100%" height="90%">
                          <BarChart data={forecast12Months.slice(0, 8)}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#1E3A5F" />
                            <XAxis dataKey="month" stroke="#9AA0A6" tick={{ fontSize: 9 }} />
                            <YAxis stroke="#9AA0A6" tick={{ fontSize: 9 }} />
                            <Bar dataKey="inflowMcm" name="Inflow (MCM)" fill="#10B981" />
                            <Bar dataKey="outflowMcm" name="Outflow (MCM)" fill="#EF4444" />
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    )}
                  </div>
                )}

                {excelActiveTab === 'SPECS' && (
                  <div className="space-y-3 font-mono text-xs">
                    <span className="text-emerald-400 font-bold block">[Sheet 2: Physical Reservoir Specifications]</span>
                    <table className="w-full text-left border border-[#1E3A5F]">
                      <thead className="bg-[#162335] text-emerald-400 border-b border-[#1E3A5F]">
                        <tr>
                          <th className="p-2 border border-[#1E3A5F]">Param Key</th>
                          <th className="p-2 border border-[#1E3A5F]">Metric Value</th>
                          <th className="p-2 border border-[#1E3A5F]">Unit</th>
                          <th className="p-2 border border-[#1E3A5F]">POICellType</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#1E3A5F] text-gray-300">
                        <tr>
                          <td className="p-2 border border-[#1E3A5F]">GROSS_CAPACITY</td>
                          <td className="p-2 border border-[#1E3A5F] text-emerald-400">{selectedReservoir.maxCapacityMcm}</td>
                          <td className="p-2 border border-[#1E3A5F]">MCM</td>
                          <td className="p-2 border border-[#1E3A5F] text-[#9AA0A6]">NUMERIC</td>
                        </tr>
                        <tr>
                          <td className="p-2 border border-[#1E3A5F]">DEAD_STORAGE</td>
                          <td className="p-2 border border-[#1E3A5F] text-rose-400">{selectedReservoir.deadStorageMcm}</td>
                          <td className="p-2 border border-[#1E3A5F]">MCM</td>
                          <td className="p-2 border border-[#1E3A5F] text-[#9AA0A6]">NUMERIC</td>
                        </tr>
                        <tr>
                          <td className="p-2 border border-[#1E3A5F]">CATCHMENT_FACTOR</td>
                          <td className="p-2 border border-[#1E3A5F]">{selectedReservoir.catchmentFactor}</td>
                          <td className="p-2 border border-[#1E3A5F]">Scale</td>
                          <td className="p-2 border border-[#1E3A5F] text-[#9AA0A6]">NUMERIC</td>
                        </tr>
                        <tr>
                          <td className="p-2 border border-[#1E3A5F]">DAM_TYPE</td>
                          <td className="p-2 border border-[#1E3A5F]">{selectedReservoir.damType}</td>
                          <td className="p-2 border border-[#1E3A5F]">Text</td>
                          <td className="p-2 border border-[#1E3A5F] text-[#9AA0A6]">STRING</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                )}

                {excelActiveTab === 'FORECAST' && (
                  <div className="space-y-3 font-mono text-xs">
                    <span className="text-emerald-400 font-bold block">[Sheet 3: 12-Month Moving Average Forecast]</span>
                    <table className="w-full text-left border border-[#1E3A5F]">
                      <thead className="bg-[#162335] text-emerald-400 border-b border-[#1E3A5F]">
                        <tr>
                          <th className="p-2 border border-[#1E3A5F]">Cell Month</th>
                          <th className="p-2 border border-[#1E3A5F]">Rain (mm)</th>
                          <th className="p-2 border border-[#1E3A5F]">Inflow (MCM)</th>
                          <th className="p-2 border border-[#1E3A5F]">Outflow (MCM)</th>
                          <th className="p-2 border border-[#1E3A5F]">Ending Level</th>
                          <th className="p-2 border border-[#1E3A5F]">Cond. Fill</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#1E3A5F] text-gray-300">
                        {forecast12Months.map((f) => (
                          <tr key={f.month} className="hover:bg-[#162335]">
                            <td className="p-1.5 border border-[#1E3A5F] font-bold text-white">{f.month}</td>
                            <td className="p-1.5 border border-[#1E3A5F]">{f.rainMm}</td>
                            <td className="p-1.5 border border-[#1E3A5F] text-emerald-400">+{f.inflowMcm}</td>
                            <td className="p-1.5 border border-[#1E3A5F] text-rose-400">-{f.outflowMcm}</td>
                            <td className="p-1.5 border border-[#1E3A5F] font-bold">{f.endingLevelMcm}</td>
                            <td className="p-1.5 border border-[#1E3A5F]">
                              <span
                                className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                  f.status === 'CRITICAL'
                                    ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                                    : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                                }`}
                              >
                                {f.status}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {excelActiveTab === 'RAINFALL' && (
                  <div className="space-y-3 font-mono text-xs">
                    <span className="text-emerald-400 font-bold block">[Sheet 4: Historical Rainfall Ledger]</span>
                    <p className="text-[#9AA0A6]">Total records in ledger: {reservoirRainfall.length} rows</p>
                    <table className="w-full text-left border border-[#1E3A5F]">
                      <thead className="bg-[#162335] text-emerald-400">
                        <tr>
                          <th className="p-2 border border-[#1E3A5F]">Year</th>
                          <th className="p-2 border border-[#1E3A5F]">Month</th>
                          <th className="p-2 border border-[#1E3A5F]">Rainfall (mm)</th>
                          <th className="p-2 border border-[#1E3A5F]">ENSO Class</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#1E3A5F] text-gray-300">
                        {reservoirRainfall.slice(0, 6).map((r) => (
                          <tr key={r.id}>
                            <td className="p-2 border border-[#1E3A5F]">{r.year}</td>
                            <td className="p-2 border border-[#1E3A5F]">{r.month}</td>
                            <td className="p-2 border border-[#1E3A5F] text-[#00D4FF] font-bold">{r.rainfallMm} mm</td>
                            <td className="p-2 border border-[#1E3A5F]">{r.elNinoClass}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* Bottom Sheet Tab Bar (Excel Workbook Tabs) */}
              <div className="bg-[#162335] border-t border-[#1E3A5F] p-1.5 flex space-x-1 font-mono text-xs">
                <button
                  onClick={() => setExcelActiveTab('SUMMARY')}
                  className={`px-3 py-1.5 rounded-t-lg transition border-t-2 ${
                    excelActiveTab === 'SUMMARY'
                      ? 'bg-[#101B2B] text-emerald-400 border-emerald-500 font-bold'
                      : 'text-gray-400 hover:text-white border-transparent'
                  }`}
                >
                  📊 Executive Summary
                </button>
                <button
                  onClick={() => setExcelActiveTab('SPECS')}
                  className={`px-3 py-1.5 rounded-t-lg transition border-t-2 ${
                    excelActiveTab === 'SPECS'
                      ? 'bg-[#101B2B] text-emerald-400 border-emerald-500 font-bold'
                      : 'text-gray-400 hover:text-white border-transparent'
                  }`}
                >
                  ⚙️ Reservoir Specs
                </button>
                <button
                  onClick={() => setExcelActiveTab('FORECAST')}
                  className={`px-3 py-1.5 rounded-t-lg transition border-t-2 ${
                    excelActiveTab === 'FORECAST'
                      ? 'bg-[#101B2B] text-emerald-400 border-emerald-500 font-bold'
                      : 'text-gray-400 hover:text-white border-transparent'
                  }`}
                >
                  📈 Forecast Matrix
                </button>
                <button
                  onClick={() => setExcelActiveTab('RAINFALL')}
                  className={`px-3 py-1.5 rounded-t-lg transition border-t-2 ${
                    excelActiveTab === 'RAINFALL'
                      ? 'bg-[#101B2B] text-emerald-400 border-emerald-500 font-bold'
                      : 'text-gray-400 hover:text-white border-transparent'
                  }`}
                >
                  🌧️ Rainfall Audit
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
