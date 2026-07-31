import React, { useState } from 'react';
import { Upload, FileText, CheckCircle2, AlertCircle, RefreshCw, Check, ArrowRight } from 'lucide-react';
import { RainfallRecord, ElNinoClass, Reservoir } from '../types';

interface CSVImportViewProps {
  reservoirs: Reservoir[];
  onImportRecords: (records: Omit<RainfallRecord, 'id'>[]) => void;
}

interface ParsedCSVRow {
  rowNum: number;
  reservoirName: string;
  year: number;
  month: number;
  rainfallMm: number;
  elNinoClass: string;
  isValid: boolean;
  validationError?: string;
  selected: boolean;
}

export const CSVImportView: React.FC<CSVImportViewProps> = ({ reservoirs, onImportRecords }) => {
  const [parsedRows, setParsedRows] = useState<ParsedCSVRow[]>([]);
  const [isImporting, setIsImporting] = useState(false);
  const [progress, setProgress] = useState(0);
  const [summary, setSummary] = useState<{
    total: number;
    validCount: number;
    imported: number;
    skipped: number;
  } | null>(null);

  // Sample CSV Raw Text generator for quick testing
  const sampleCSVText = `reservoir_name,year,month,rainfall_mm,el_nino_class
Koyna Dam,2026,1,10,NEUTRAL
Koyna Dam,2026,2,6,NEUTRAL
Jayakwadi Dam (Nath Sagar),2026,1,4,STRONG
Jayakwadi Dam (Nath Sagar),2026,2,0,STRONG
Ujani Dam (Bhima),2026,1,8,NEUTRAL
Bhakra Dam,2026,1,25,LA_NINA
Invalid Dam Name,2026,1,9999,INVALID_CLASS`;

  const parseCSVContent = (content: string) => {
    const lines = content.trim().split('\n');
    if (lines.length <= 1) return;

    const rows: ParsedCSVRow[] = [];
    const validElNino = ['STRONG', 'MODERATE', 'WEAK', 'NEUTRAL', 'LA_NINA'];

    for (let i = 1; i < lines.length; i++) {
      const parts = lines[i].split(',').map((p) => p.trim());
      if (parts.length < 5) continue;

      const [resName, yearStr, monthStr, rainStr, elNino] = parts;
      const year = parseInt(yearStr, 10);
      const month = parseInt(monthStr, 10);
      const rainfallMm = parseFloat(rainStr);

      const matchedRes = reservoirs.find(
        (r) => r.name.toLowerCase() === resName.toLowerCase()
      );

      let isValid = true;
      let errorMsg = '';

      if (!matchedRes) {
        isValid = false;
        errorMsg = `Reservoir "${resName}" not found in database.`;
      } else if (isNaN(year) || year < 1950 || year > 2030) {
        isValid = false;
        errorMsg = `Invalid year value: ${yearStr}`;
      } else if (isNaN(month) || month < 1 || month > 12) {
        isValid = false;
        errorMsg = `Invalid month value (1-12): ${monthStr}`;
      } else if (isNaN(rainfallMm) || rainfallMm < 0 || rainfallMm > 3000) {
        isValid = false;
        errorMsg = `Rainfall out of range (0-3000mm): ${rainStr}`;
      } else if (!validElNino.includes(elNino.toUpperCase())) {
        isValid = false;
        errorMsg = `Invalid El Niño class: ${elNino}`;
      }

      rows.push({
        rowNum: i,
        reservoirName: matchedRes ? matchedRes.name : resName,
        year: isNaN(year) ? 2026 : year,
        month: isNaN(month) ? 1 : month,
        rainfallMm: isNaN(rainfallMm) ? 0 : rainfallMm,
        elNinoClass: elNino.toUpperCase(),
        isValid,
        validationError: errorMsg,
        selected: isValid,
      });
    }

    setParsedRows(rows);
    setSummary(null);
  };

  const handleLoadSample = () => {
    parseCSVContent(sampleCSVText);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
      const text = evt.target?.result as string;
      if (text) parseCSVContent(text);
    };
    reader.readAsText(file);
  };

  const handleToggleRow = (index: number) => {
    const updated = [...parsedRows];
    updated[index].selected = !updated[index].selected;
    setParsedRows(updated);
  };

  const handleExecuteImport = () => {
    const selectedRows = parsedRows.filter((r) => r.selected && r.isValid);
    if (selectedRows.length === 0) return;

    setIsImporting(true);
    setProgress(0);

    let step = 0;
    const interval = setInterval(() => {
      step += 25;
      setProgress(step);

      if (step >= 100) {
        clearInterval(interval);
        setIsImporting(false);

        const newRecords = selectedRows.map((r) => {
          const res = reservoirs.find((res) => res.name === r.reservoirName);
          return {
            reservoirId: res?.id || 1,
            reservoirName: r.reservoirName,
            year: r.year,
            month: r.month,
            rainfallMm: r.rainfallMm,
            elNinoClass: r.elNinoClass as ElNinoClass,
          };
        });

        onImportRecords(newRecords);

        setSummary({
          total: parsedRows.length,
          validCount: parsedRows.filter((r) => r.isValid).length,
          imported: selectedRows.length,
          skipped: parsedRows.length - selectedRows.length,
        });

        setParsedRows([]);
      }
    }, 200);
  };

  return (
    <div className="p-4 max-w-7xl mx-auto space-y-4">
      {/* Header */}
      <div className="bg-[#162335] p-4 rounded-xl border border-[#1E3A5F] flex justify-between items-center">
        <div>
          <h1 className="text-lg font-bold text-white flex items-center space-x-2">
            <span>CSV Data Ingestion Engine</span>
          </h1>
          <p className="text-xs text-[#9AA0A6]">
            Bulk import El Niño rainfall datasets with row-by-row validation checks
          </p>
        </div>

        <button
          onClick={handleLoadSample}
          className="px-3 py-1.5 bg-[#1A2940] hover:bg-[#1C2D45] text-[#17A2B8] border border-[#1E3A5F] text-xs rounded-lg font-medium transition"
        >
          Load Demo CSV Dataset
        </button>
      </div>

      {/* Upload Zone */}
      <div className="border-2 border-dashed border-[#1E3A5F] hover:border-[#17A2B8] bg-[#162335]/50 p-8 rounded-2xl text-center flex flex-col items-center justify-center transition cursor-pointer relative">
        <input
          type="file"
          accept=".csv"
          onChange={handleFileUpload}
          className="absolute inset-0 opacity-0 cursor-pointer"
        />
        <div className="w-12 h-12 rounded-xl bg-[#0A2647] border border-[#1E3A5F] flex items-center justify-center text-[#17A2B8] mb-3">
          <Upload className="w-6 h-6" />
        </div>
        <p className="text-sm font-bold text-white">
          Drop CSV file here or click to browse
        </p>
        <p className="text-xs text-[#9AA0A6] mt-1">
          Format: <code className="font-mono text-cyan-400">reservoir_name, year, month, rainfall_mm, el_nino_class</code>
        </p>
      </div>

      {/* Import Progress Bar */}
      {isImporting && (
        <div className="bg-[#162335] p-4 rounded-xl border border-[#17A2B8] space-y-2">
          <div className="flex justify-between text-xs text-white">
            <span>Batch inserting records into MySQL...</span>
            <span className="font-mono">{progress}%</span>
          </div>
          <div className="w-full bg-[#1A2940] h-2 rounded-full overflow-hidden">
            <div
              className="bg-[#17A2B8] h-full transition-all duration-200"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      )}

      {/* Import Summary Report Banner */}
      {summary && (
        <div className="bg-emerald-500/10 border border-emerald-500/30 p-4 rounded-xl text-xs space-y-2">
          <div className="flex items-center space-x-2 text-emerald-400 font-bold">
            <CheckCircle2 className="w-5 h-5" />
            <span>CSV Import Completed Successfully!</span>
          </div>
          <div className="grid grid-cols-4 gap-2 font-mono text-gray-200">
            <div>Total Parsed: <span className="font-bold text-white">{summary.total}</span></div>
            <div>Valid Rows: <span className="font-bold text-emerald-400">{summary.validCount}</span></div>
            <div>Imported: <span className="font-bold text-[#17A2B8]">{summary.imported}</span></div>
            <div>Skipped: <span className="font-bold text-rose-400">{summary.skipped}</span></div>
          </div>
        </div>
      )}

      {/* Pre-Import Validation Preview Table */}
      {parsedRows.length > 0 && (
        <div className="bg-[#162335] border border-[#1E3A5F] rounded-xl overflow-hidden shadow space-y-3 p-4">
          <div className="flex justify-between items-center border-b border-[#1E3A5F] pb-3">
            <div>
              <h3 className="text-xs font-bold text-white uppercase tracking-wider">
                Pre-Import Validation Preview ({parsedRows.length} rows)
              </h3>
              <p className="text-[11px] text-[#9AA0A6]">
                Review data validity and toggle rows before confirming DB commit
              </p>
            </div>

            <button
              onClick={handleExecuteImport}
              disabled={parsedRows.filter((r) => r.selected && r.isValid).length === 0}
              className="px-4 py-2 bg-[#17A2B8] hover:bg-[#1FC3DB] disabled:opacity-50 text-white text-xs font-bold rounded-lg shadow flex items-center space-x-1.5 transition"
            >
              <span>Confirm & Commit ({parsedRows.filter((r) => r.selected && r.isValid).length} Rows)</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="overflow-x-auto max-h-96">
            <table className="w-full text-left text-xs text-gray-300">
              <thead className="bg-[#0F1B2D] text-[#9AA0A6] uppercase text-[10px] font-bold tracking-wider border-b border-[#1E3A5F]">
                <tr>
                  <th className="py-2.5 px-3 text-center">Include</th>
                  <th className="py-2.5 px-3">Row</th>
                  <th className="py-2.5 px-3">Reservoir</th>
                  <th className="py-2.5 px-3">Year / Month</th>
                  <th className="py-2.5 px-3 text-right">Rainfall</th>
                  <th className="py-2.5 px-3 text-center">El Niño</th>
                  <th className="py-2.5 px-3">Validation Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1E3A5F]/60 font-mono">
                {parsedRows.map((r, idx) => (
                  <tr
                    key={idx}
                    className={`hover:bg-[#1C2D45] transition ${
                      !r.isValid ? 'bg-rose-500/5' : ''
                    }`}
                  >
                    <td className="py-2.5 px-3 text-center">
                      <input
                        type="checkbox"
                        disabled={!r.isValid}
                        checked={r.selected}
                        onChange={() => handleToggleRow(idx)}
                        className="rounded border-[#1E3A5F] bg-[#1A2940] text-[#17A2B8] focus:ring-0"
                      />
                    </td>
                    <td className="py-2.5 px-3 text-[#5F6B7A]">{r.rowNum}</td>
                    <td className="py-2.5 px-3 font-sans font-semibold text-white">
                      {r.reservoirName}
                    </td>
                    <td className="py-2.5 px-3 text-gray-200">
                      {r.year} / M{r.month}
                    </td>
                    <td className="py-2.5 px-3 text-right font-bold text-[#17A2B8]">
                      {r.rainfallMm} mm
                    </td>
                    <td className="py-2.5 px-3 text-center font-sans text-[11px]">
                      {r.elNinoClass}
                    </td>
                    <td className="py-2.5 px-3 font-sans">
                      {r.isValid ? (
                        <span className="text-emerald-400 flex items-center space-x-1 font-semibold text-[11px]">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Valid</span>
                        </span>
                      ) : (
                        <span className="text-rose-400 flex items-center space-x-1 font-semibold text-[11px]">
                          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                          <span>{r.validationError}</span>
                        </span>
                      )}
                    </td>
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
