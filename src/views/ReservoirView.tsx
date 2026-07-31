import React, { useState } from 'react';
import { Reservoir, ReservoirStatus } from '../types';
import { getStatusFromPercentage } from '../utils/algorithms';
import { Plus, Search, Edit2, Trash2, Filter, Check, X } from 'lucide-react';

interface ReservoirViewProps {
  reservoirs: Reservoir[];
  onAddReservoir: (r: Omit<Reservoir, 'id'>) => void;
  onUpdateReservoir: (r: Reservoir) => void;
  onDeleteReservoir: (id: number) => void;
}

export const ReservoirView: React.FC<ReservoirViewProps> = ({
  reservoirs,
  onAddReservoir,
  onUpdateReservoir,
  onDeleteReservoir,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingReservoir, setEditingReservoir] = useState<Reservoir | null>(null);

  // Form fields
  const [formData, setFormData] = useState({
    name: '',
    district: '',
    state: 'Maharashtra',
    maxCapacityMcm: 2000,
    currentLevelMcm: 1200,
    deadStorageMcm: 150,
    dangerLevelMcm: 1800,
    catchmentFactor: 0.4,
    avgMonthlyOutflowMcm: 100,
    damType: 'Masonry Gravity',
    yearCommissioned: 1985,
    isActive: true,
  });

  const handleOpenAdd = () => {
    setEditingReservoir(null);
    setFormData({
      name: '',
      district: '',
      state: 'Maharashtra',
      maxCapacityMcm: 2000,
      currentLevelMcm: 1200,
      deadStorageMcm: 150,
      dangerLevelMcm: 1800,
      catchmentFactor: 0.4,
      avgMonthlyOutflowMcm: 100,
      damType: 'Masonry Gravity',
      yearCommissioned: 1985,
      isActive: true,
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (res: Reservoir) => {
    setEditingReservoir(res);
    setFormData({
      name: res.name,
      district: res.district,
      state: res.state,
      maxCapacityMcm: res.maxCapacityMcm,
      currentLevelMcm: res.currentLevelMcm,
      deadStorageMcm: res.deadStorageMcm,
      dangerLevelMcm: res.dangerLevelMcm,
      catchmentFactor: res.catchmentFactor,
      avgMonthlyOutflowMcm: res.avgMonthlyOutflowMcm,
      damType: res.damType,
      yearCommissioned: res.yearCommissioned,
      isActive: res.isActive,
    });
    setIsModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingReservoir) {
      onUpdateReservoir({
        ...editingReservoir,
        ...formData,
      });
    } else {
      onAddReservoir(formData);
    }
    setIsModalOpen(false);
  };

  // Filtered List
  const filteredReservoirs = reservoirs.filter((r) => {
    const matchesSearch =
      r.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      r.district.toLowerCase().includes(searchTerm.toLowerCase()) ||
      r.state.toLowerCase().includes(searchTerm.toLowerCase());

    const pct = (r.currentLevelMcm / r.maxCapacityMcm) * 100;
    const status = getStatusFromPercentage(pct);

    const matchesStatus = statusFilter === 'ALL' || status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  return (
    <div className="p-4 max-w-7xl mx-auto space-y-4">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 bg-[#162335] p-4 rounded-xl border border-[#1E3A5F]">
        <div>
          <h1 className="text-lg font-bold text-white flex items-center space-x-2">
            <span>Reservoir Master Directory</span>
          </h1>
          <p className="text-xs text-[#9AA0A6]">
            Manage physical capacity, dead storage, and catchment parameters
          </p>
        </div>

        <button
          onClick={handleOpenAdd}
          className="px-4 py-2 bg-[#17A2B8] hover:bg-[#1FC3DB] text-white text-xs font-semibold rounded-lg shadow flex items-center space-x-1.5 transition"
        >
          <Plus className="w-4 h-4" />
          <span>Add New Reservoir</span>
        </button>
      </div>

      {/* Filter and Search Toolbar */}
      <div className="flex flex-col sm:flex-row justify-between items-center gap-3 bg-[#162335] p-3 rounded-xl border border-[#1E3A5F]">
        {/* Search */}
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 absolute left-3 top-2.5 text-[#9AA0A6]" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search reservoir name, district..."
            className="w-full bg-[#1A2940] text-xs text-gray-200 rounded-lg pl-9 pr-3 py-2 border border-[#1E3A5F] focus:outline-none focus:border-[#17A2B8]"
          />
        </div>

        {/* Filter Dropdown */}
        <div className="flex items-center space-x-2 w-full sm:w-auto">
          <Filter className="w-4 h-4 text-[#9AA0A6]" />
          <span className="text-xs text-[#9AA0A6]">Status Filter:</span>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="bg-[#1A2940] text-xs text-gray-200 border border-[#1E3A5F] rounded-lg px-3 py-1.5 focus:outline-none focus:border-[#17A2B8]"
          >
            <option value="ALL">All Statuses ({reservoirs.length})</option>
            <option value="NORMAL">Normal (≥50%)</option>
            <option value="WARNING">Warning (25-49%)</option>
            <option value="CRITICAL">Critical (&lt;25%)</option>
            <option value="OVERFLOW">Overflow (&gt;100%)</option>
          </select>
        </div>
      </div>

      {/* Data Table */}
      <div className="bg-[#162335] border border-[#1E3A5F] rounded-xl overflow-hidden shadow">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-gray-300">
            <thead className="bg-[#0F1B2D] text-[#9AA0A6] uppercase text-[10px] font-bold tracking-wider border-b border-[#1E3A5F]">
              <tr>
                <th className="py-3 px-4">#</th>
                <th className="py-3 px-4">Reservoir Name</th>
                <th className="py-3 px-4">District / State</th>
                <th className="py-3 px-4 text-right">Max Cap (MCM)</th>
                <th className="py-3 px-4 text-right">Current (MCM)</th>
                <th className="py-3 px-4 text-right">Live Storage</th>
                <th className="py-3 px-4 text-center">% Full</th>
                <th className="py-3 px-4 text-center">Status</th>
                <th className="py-3 px-4 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1E3A5F]/60">
              {filteredReservoirs.length === 0 ? (
                <tr>
                  <td colSpan={9} className="text-center py-8 text-[#9AA0A6]">
                    No reservoir records match the filter criteria.
                  </td>
                </tr>
              ) : (
                filteredReservoirs.map((res, index) => {
                  const liveStorage = Math.max(0, res.currentLevelMcm - res.deadStorageMcm);
                  const pct = Math.round((res.currentLevelMcm / res.maxCapacityMcm) * 1000) / 10;
                  const status = getStatusFromPercentage(pct);

                  return (
                    <tr key={res.id} className="hover:bg-[#1C2D45] transition">
                      <td className="py-3 px-4 font-mono text-[#5F6B7A]">{index + 1}</td>
                      <td className="py-3 px-4 font-semibold text-white">
                        {res.name}
                        <div className="text-[10px] text-[#5F6B7A] font-normal">{res.damType}</div>
                      </td>
                      <td className="py-3 px-4">
                        {res.district}, <span className="text-[#9AA0A6]">{res.state}</span>
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-gray-200">
                        {res.maxCapacityMcm.toLocaleString()}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-white font-bold">
                        {res.currentLevelMcm.toLocaleString()}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-[#17A2B8] font-bold">
                        {liveStorage.toLocaleString()} MCM
                      </td>
                      <td className="py-3 px-4 text-center font-mono font-bold">{pct}%</td>
                      <td className="py-3 px-4 text-center">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                            status === 'NORMAL'
                              ? 'bg-green-500/20 text-green-400 border border-green-500/30'
                              : status === 'WARNING'
                              ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                              : status === 'CRITICAL'
                              ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                              : 'bg-blue-500/20 text-blue-400 border border-blue-500/30'
                          }`}
                        >
                          ● {status}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-center space-x-2">
                        <button
                          onClick={() => handleOpenEdit(res)}
                          title="Edit Reservoir"
                          className="p-1 rounded bg-[#1A2940] hover:bg-[#17A2B8] hover:text-white text-[#9AA0A6] transition"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => onDeleteReservoir(res.id)}
                          title="Delete Reservoir"
                          className="p-1 rounded bg-[#1A2940] hover:bg-rose-500 hover:text-white text-[#9AA0A6] transition"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className="bg-[#0F1B2D] border border-[#1E3A5F] rounded-2xl w-full max-w-xl p-6 shadow-2xl space-y-4">
            <div className="flex justify-between items-center pb-3 border-b border-[#1E3A5F]">
              <h2 className="text-sm font-bold text-white">
                {editingReservoir ? 'Edit Reservoir Record' : 'Add New Reservoir'}
              </h2>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-[#9AA0A6] hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="grid grid-cols-2 gap-3 text-xs">
              <div className="col-span-2">
                <label className="block text-[#9AA0A6] mb-1">Reservoir Name</label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g. Koyna Dam"
                  className="w-full bg-[#1A2940] border border-[#1E3A5F] rounded-lg p-2 text-white focus:outline-none focus:border-[#17A2B8]"
                />
              </div>

              <div>
                <label className="block text-[#9AA0A6] mb-1">District</label>
                <input
                  type="text"
                  required
                  value={formData.district}
                  onChange={(e) => setFormData({ ...formData, district: e.target.value })}
                  className="w-full bg-[#1A2940] border border-[#1E3A5F] rounded-lg p-2 text-white"
                />
              </div>

              <div>
                <label className="block text-[#9AA0A6] mb-1">State</label>
                <input
                  type="text"
                  required
                  value={formData.state}
                  onChange={(e) => setFormData({ ...formData, state: e.target.value })}
                  className="w-full bg-[#1A2940] border border-[#1E3A5F] rounded-lg p-2 text-white"
                />
              </div>

              <div>
                <label className="block text-[#9AA0A6] mb-1">Max Capacity (MCM)</label>
                <input
                  type="number"
                  required
                  value={formData.maxCapacityMcm}
                  onChange={(e) =>
                    setFormData({ ...formData, maxCapacityMcm: Number(e.target.value) })
                  }
                  className="w-full bg-[#1A2940] border border-[#1E3A5F] rounded-lg p-2 text-white font-mono"
                />
              </div>

              <div>
                <label className="block text-[#9AA0A6] mb-1">Current Level (MCM)</label>
                <input
                  type="number"
                  required
                  value={formData.currentLevelMcm}
                  onChange={(e) =>
                    setFormData({ ...formData, currentLevelMcm: Number(e.target.value) })
                  }
                  className="w-full bg-[#1A2940] border border-[#1E3A5F] rounded-lg p-2 text-white font-mono"
                />
              </div>

              <div>
                <label className="block text-[#9AA0A6] mb-1">Dead Storage Level (MCM)</label>
                <input
                  type="number"
                  required
                  value={formData.deadStorageMcm}
                  onChange={(e) =>
                    setFormData({ ...formData, deadStorageMcm: Number(e.target.value) })
                  }
                  className="w-full bg-[#1A2940] border border-[#1E3A5F] rounded-lg p-2 text-white font-mono"
                />
              </div>

              <div>
                <label className="block text-[#9AA0A6] mb-1">Avg Outflow (MCM/month)</label>
                <input
                  type="number"
                  required
                  value={formData.avgMonthlyOutflowMcm}
                  onChange={(e) =>
                    setFormData({ ...formData, avgMonthlyOutflowMcm: Number(e.target.value) })
                  }
                  className="w-full bg-[#1A2940] border border-[#1E3A5F] rounded-lg p-2 text-white font-mono"
                />
              </div>

              <div>
                <label className="block text-[#9AA0A6] mb-1">Catchment Factor (0.1 - 1.0)</label>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={formData.catchmentFactor}
                  onChange={(e) =>
                    setFormData({ ...formData, catchmentFactor: Number(e.target.value) })
                  }
                  className="w-full bg-[#1A2940] border border-[#1E3A5F] rounded-lg p-2 text-white font-mono"
                />
              </div>

              <div>
                <label className="block text-[#9AA0A6] mb-1">Dam Type</label>
                <input
                  type="text"
                  required
                  value={formData.damType}
                  onChange={(e) => setFormData({ ...formData, damType: e.target.value })}
                  className="w-full bg-[#1A2940] border border-[#1E3A5F] rounded-lg p-2 text-white"
                />
              </div>

              <div className="col-span-2 pt-3 border-t border-[#1E3A5F] flex justify-end space-x-2">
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
                  <span>Save Reservoir</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
