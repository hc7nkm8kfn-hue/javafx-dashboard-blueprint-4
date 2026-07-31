import React, { useState } from 'react';
import { RainfallRecord, Reservoir, ElNinoClass } from '../types';
import { Plus, Search, Filter, Trash2, Edit2, X, Check } from 'lucide-react';

interface RainfallViewProps {
  rainfallRecords: RainfallRecord[];
  reservoirs: Reservoir[];
  onAddRecord: (r: Omit<RainfallRecord, 'id'>) => void;
  onDeleteRecord: (id: number) => void;
}

export const RainfallView: React.FC<RainfallViewProps> = ({
  rainfallRecords,
  reservoirs,
  onAddRecord,
  onDeleteRecord,
}) => {
  const [selectedReservoirId, setSelectedReservoirId] = useState<number>(0); // 0 = All
  const [selectedYear, setSelectedYear] = useState<number>(0); // 0 = All
  const [selectedElNino, setSelectedElNino] = useState<string>('ALL');
  const [searchTerm, setSearchTerm] = useState('');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    reservoirId: reservoirs[0]?.id || 1,
    year: 2026,
    month: 1,
    rainfallMm: 50,
    elNinoClass: 'NEUTRAL' as ElNinoClass,
  });

  const handleOpenAdd = () => {
    setIsModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = reservoirs.find((r) => r.id === Number(formData.reservoirId));
    onAddRecord({
      reservoirId: Number(formData.reservoirId),
      reservoirName: res?.name || 'Reservoir',
      year: Number(formData.year),
      month: Number(formData.month),
      rainfallMm: Number(formData.rainfallMm),
      elNinoClass: formData.elNinoClass,
    });
    setIsModalOpen(false);
  };

  // Filtered
  const filteredRecords = rainfallRecords.filter((r) => {
    const matchesRes = selectedReservoirId === 0 || r.reservoirId === selectedReservoirId;
    const matchesYear = selectedYear === 0 || r.year === selectedYear;
    const matchesElNino = selectedElNino === 'ALL' || r.elNinoClass === selectedElNino;
    const matchesSearch = r.reservoirName.toLowerCase().includes(searchTerm.toLowerCase());

    return matchesRes && matchesYear && matchesElNino && matchesSearch;
  });

  const getElNinoBadgeStyle = (eClass: ElNinoClass) => {
    switch (eClass) {
      case 'STRONG':
        return 'bg-rose-500/20 text-rose-400 border border-rose-500/30';
      case 'MODERATE':
        return 'bg-amber-500/20 text-amber-400 border border-amber-500/30';
      case 'WEAK':
        return 'bg-yellow-500/20 text-yellow-300 border border-yellow-500/30';
      case 'LA_NINA':
        return 'bg-blue-500/20 text-blue-400 border border-blue-500/30';
      default:
        return 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30';
    }
  };

  const MONTH_NAMES = [
    'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
    'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'
  ];

  return (
    <div className="p-4 max-w-7xl mx-auto space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 bg-[#162335] p-4 rounded-xl border border-[#1E3A5F]">
        <div>
          <h1 className="text-lg font-bold text-white flex items-center space-x-2">
            <span>Historical Rainfall Records</span>
          </h1>
          <p className="text-xs text-[#9AA0A6]">
            Monthly rainfall data with NOAA/IMD El Niño classification tags
          </p>
        </div>

        <button
          onClick={handleOpenAdd}
          className="px-4 py-2 bg-[#17A2B8] hover:bg-[#1FC3DB] text-white text-xs font-semibold rounded-lg shadow flex items-center space-x-1.5 transition"
        >
          <Plus className="w-4 h-4" />
          <span>Manual Entry</span>
        </button>
      </div>

      {/* Toolbar Filters */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 bg-[#162335] p-3 rounded-xl border border-[#1E3A5F]">
        {/* Search */}
        <div className="relative">
          <Search className="w-4 h-4 absolute left-3 top-2.5 text-[#9AA0A6]" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search reservoir..."
            className="w-full bg-[#1A2940] text-xs text-gray-200 rounded-lg pl-9 pr-3 py-2 border border-[#1E3A5F] focus:outline-none focus:border-[#17A2B8]"
          />
        </div>

        {/* Reservoir Filter */}
        <select
          value={selectedReservoirId}
          onChange={(e) => setSelectedReservoirId(Number(e.target.value))}
          className="bg-[#1A2940] text-xs text-gray-200 border border-[#1E3A5F] rounded-lg px-3 py-2 focus:outline-none focus:border-[#17A2B8]"
        >
          <option value={0}>All Reservoirs</option>
          {reservoirs.map((r) => (
            <option key={r.id} value={r.id}>
              {r.name}
            </option>
          ))}
        </select>

        {/* Year Filter */}
        <select
          value={selectedYear}
          onChange={(e) => setSelectedYear(Number(e.target.value))}
          className="bg-[#1A2940] text-xs text-gray-200 border border-[#1E3A5F] rounded-lg px-3 py-2 focus:outline-none focus:border-[#17A2B8]"
        >
          <option value={0}>All Years</option>
          <option value={2024}>2024</option>
          <option value={2025}>2025</option>
          <option value={2026}>2026</option>
        </select>

        {/* El Nino Filter */}
        <select
          value={selectedElNino}
          onChange={(e) => setSelectedElNino(e.target.value)}
          className="bg-[#1A2940] text-xs text-gray-200 border border-[#1E3A5F] rounded-lg px-3 py-2 focus:outline-none focus:border-[#17A2B8]"
        >
          <option value="ALL">All El Niño Classes</option>
          <option value="STRONG">Strong El Niño</option>
          <option value="MODERATE">Moderate El Niño</option>
          <option value="WEAK">Weak El Niño</option>
          <option value="NEUTRAL">Neutral</option>
          <option value="LA_NINA">La Niña</option>
        </select>
      </div>

      {/* Table */}
      <div className="bg-[#162335] border border-[#1E3A5F] rounded-xl overflow-hidden shadow">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-gray-300">
            <thead className="bg-[#0F1B2D] text-[#9AA0A6] uppercase text-[10px] font-bold tracking-wider border-b border-[#1E3A5F]">
              <tr>
                <th className="py-3 px-4">#</th>
                <th className="py-3 px-4">Reservoir Name</th>
                <th className="py-3 px-4">Year</th>
                <th className="py-3 px-4">Month</th>
                <th className="py-3 px-4 text-right">Rainfall (mm)</th>
                <th className="py-3 px-4 text-center">El Niño Class</th>
                <th className="py-3 px-4 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1E3A5F]/60 font-mono">
              {filteredRecords.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center py-8 text-[#9AA0A6] font-sans">
                    No rainfall records found matching the filters.
                  </td>
                </tr>
              ) : (
                filteredRecords.map((rec, index) => (
                  <tr key={rec.id} className="hover:bg-[#1C2D45] transition">
                    <td className="py-3 px-4 text-[#5F6B7A]">{index + 1}</td>
                    <td className="py-3 px-4 font-sans font-semibold text-white">
                      {rec.reservoirName}
                    </td>
                    <td className="py-3 px-4 text-gray-200">{rec.year}</td>
                    <td className="py-3 px-4 font-sans text-gray-200">
                      {MONTH_NAMES[rec.month - 1]} ({rec.month})
                    </td>
                    <td className="py-3 px-4 text-right font-bold text-[#17A2B8]">
                      {rec.rainfallMm} mm
                    </td>
                    <td className="py-3 px-4 text-center font-sans">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${getElNinoBadgeStyle(
                          rec.elNinoClass
                        )}`}
                      >
                        {rec.elNinoClass}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-center">
                      <button
                        onClick={() => onDeleteRecord(rec.id)}
                        className="p-1 rounded bg-[#1A2940] hover:bg-rose-500 text-[#9AA0A6] hover:text-white transition"
                        title="Delete Record"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Entry Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className="bg-[#0F1B2D] border border-[#1E3A5F] rounded-2xl w-full max-w-md p-6 shadow-2xl space-y-4">
            <div className="flex justify-between items-center pb-3 border-b border-[#1E3A5F]">
              <h2 className="text-sm font-bold text-white">New Rainfall Entry</h2>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-[#9AA0A6] hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3 text-xs">
              <div>
                <label className="block text-[#9AA0A6] mb-1">Target Reservoir</label>
                <select
                  value={formData.reservoirId}
                  onChange={(e) => setFormData({ ...formData, reservoirId: Number(e.target.value) })}
                  className="w-full bg-[#1A2940] border border-[#1E3A5F] rounded-lg p-2 text-white"
                >
                  {reservoirs.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[#9AA0A6] mb-1">Year</label>
                  <input
                    type="number"
                    value={formData.year}
                    onChange={(e) => setFormData({ ...formData, year: Number(e.target.value) })}
                    className="w-full bg-[#1A2940] border border-[#1E3A5F] rounded-lg p-2 text-white font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[#9AA0A6] mb-1">Month (1 - 12)</label>
                  <input
                    type="number"
                    min={1}
                    max={12}
                    value={formData.month}
                    onChange={(e) => setFormData({ ...formData, month: Number(e.target.value) })}
                    className="w-full bg-[#1A2940] border border-[#1E3A5F] rounded-lg p-2 text-white font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[#9AA0A6] mb-1">Rainfall Amount (mm)</label>
                <input
                  type="number"
                  required
                  min={0}
                  max={3000}
                  value={formData.rainfallMm}
                  onChange={(e) => setFormData({ ...formData, rainfallMm: Number(e.target.value) })}
                  className="w-full bg-[#1A2940] border border-[#1E3A5F] rounded-lg p-2 text-white font-mono"
                />
              </div>

              <div>
                <label className="block text-[#9AA0A6] mb-1">El Niño Classification</label>
                <select
                  value={formData.elNinoClass}
                  onChange={(e) => setFormData({ ...formData, elNinoClass: e.target.value as ElNinoClass })}
                  className="w-full bg-[#1A2940] border border-[#1E3A5F] rounded-lg p-2 text-white"
                >
                  <option value="STRONG">Strong El Niño</option>
                  <option value="MODERATE">Moderate El Niño</option>
                  <option value="WEAK">Weak El Niño</option>
                  <option value="NEUTRAL">Neutral</option>
                  <option value="LA_NINA">La Niña</option>
                </select>
              </div>

              <div className="pt-3 border-t border-[#1E3A5F] flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 bg-[#1A2940] hover:bg-[#1C2D45] text-gray-300 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-[#17A2B8] hover:bg-[#1FC3DB] text-white rounded-lg flex items-center space-x-1"
                >
                  <Check className="w-4 h-4" />
                  <span>Add Record</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
