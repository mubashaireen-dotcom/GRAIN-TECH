import React, { useState } from 'react';
import { Plus, Search, X } from 'lucide-react';
import { GrainBatch, GrainType, RiskLevel, StorageZone } from '../types/grain';
import { assessSpoilageRisk } from '../utils/spoilageModel';

interface InventoryViewProps {
  inventory: GrainBatch[];
  zones: StorageZone[];
  onAddBatch: (batch: Omit<GrainBatch, 'id' | 'batchCode'>) => void;
}

export const InventoryView: React.FC<InventoryViewProps> = ({
  inventory,
  zones,
  onAddBatch,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [grainFilter, setGrainFilter] = useState<'All' | GrainType>('All');
  const [riskFilter, setRiskFilter] = useState<'All' | RiskLevel>('All');
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Add batch modal form state
  const [newGrainType, setNewGrainType] = useState<GrainType>(GrainType.Wheat);
  const [newVariety, setNewVariety] = useState('');
  const [newQty, setNewQty] = useState('120');
  const [newZoneId, setNewZoneId] = useState(zones[0]?.id ?? 'zone-a1');
  const [newMoisture, setNewMoisture] = useState('12.4');
  const [newRegion, setNewRegion] = useState('Pune, Maharashtra');

  const enrichedInventory = inventory.map((batch) => {
    const zone = zones.find((z) => z.id === batch.zoneId);
    const daysStored = Math.max(
      1,
      Math.round(
        (new Date('2026-11-26').getTime() - new Date(batch.storageDate).getTime()) /
          (1000 * 60 * 60 * 24)
      )
    );
    const assessment = assessSpoilageRisk({
      temperature: zone?.temperature ?? 24.0,
      humidity: zone?.humidity ?? 60.0,
      moisture: zone ? zone.moisture : batch.currentMoisture,
      storageDays: daysStored,
      grainType: batch.grainType,
      ventilationActive: zone?.ventilationActive ?? true,
    });
    return {
      batch,
      daysStored,
      liveMoisture: zone ? zone.moisture : batch.currentMoisture,
      assessment,
    };
  });

  const filtered = enrichedInventory.filter(({ batch, assessment }) => {
    const matchesSearch =
      batch.batchCode.toLowerCase().includes(searchQuery.toLowerCase()) ||
      batch.variety.toLowerCase().includes(searchQuery.toLowerCase()) ||
      batch.zoneName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      batch.supplierRegion.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesGrain = grainFilter === 'All' || batch.grainType === grainFilter;
    const matchesRisk = riskFilter === 'All' || assessment.level === riskFilter;
    return matchesSearch && matchesGrain && matchesRisk;
  });

  const totalTons = filtered.reduce((sum, item) => sum + item.batch.quantityTons, 0);

  const handleSubmitBatch = (e: React.FormEvent) => {
    e.preventDefault();
    const targetZone = zones.find((z) => z.id === newZoneId) ?? zones[0];
    const parsedQty = Math.max(10, Number(newQty) || 100);
    const parsedMoisture = Math.min(20, Math.max(8, Number(newMoisture) || 12.5));

    onAddBatch({
      grainType: newGrainType,
      variety: newVariety.trim() || `${newGrainType} Standard Grade`,
      quantityTons: parsedQty,
      zoneId: targetZone.id,
      zoneName: `${targetZone.code} · ${targetZone.name.split('·')[0].trim()}`,
      storageDate: '2026-11-26',
      moistureAtIntake: parsedMoisture,
      currentMoisture: parsedMoisture,
      supplierRegion: newRegion.trim() || 'Nagpur, Maharashtra',
    });

    setNewVariety('');
    setIsModalOpen(false);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-[#0D1628] border border-slate-800 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs text-slate-400 font-mono tabular-nums">
            {filtered.length} Batches Shown · {totalTons.toLocaleString()} MT Total Stock
          </p>
          <h2 className="text-xl font-bold text-white mt-0.5">
            Grain Inventory & Batch Spoilage Ledger
          </h2>
        </div>

        <button
          type="button"
          onClick={() => setIsModalOpen(true)}
          className="px-4 py-2 text-xs font-semibold rounded-lg bg-emerald-500 text-slate-950 hover:bg-emerald-400 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Log Grain Batch</span>
        </button>
      </div>

      {/* Search and Filters */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search batch ID, variety, zone, or origin..."
            className="w-full pl-9 pr-4 py-2 text-xs rounded-lg bg-[#0D1628] border border-slate-800 text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-500"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            aria-label="Filter by grain type"
            value={grainFilter}
            onChange={(e) => setGrainFilter(e.target.value as 'All' | GrainType)}
            className="px-3 py-2 text-xs rounded-lg bg-[#0D1628] border border-slate-800 text-slate-200 focus:outline-none focus:border-emerald-500"
          >
            <option value="All">All Grain Types</option>
            {Object.values(GrainType).map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by risk status"
            value={riskFilter}
            onChange={(e) => setRiskFilter(e.target.value as 'All' | RiskLevel)}
            className="px-3 py-2 text-xs rounded-lg bg-[#0D1628] border border-slate-800 text-slate-200 focus:outline-none focus:border-emerald-500"
          >
            <option value="All">All Risk Levels</option>
            <option value={RiskLevel.Low}>{RiskLevel.Low}</option>
            <option value={RiskLevel.Moderate}>{RiskLevel.Moderate}</option>
            <option value={RiskLevel.High}>{RiskLevel.High}</option>
          </select>
        </div>
      </div>

      {/* Inventory Table */}
      <div className="bg-[#0D1628] border border-slate-800 rounded-xl overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm font-semibold text-white">No matching grain batches</p>
            <p className="text-xs text-slate-400 mt-1">
              Clear your search filter or log a new grain batch to monitor it here.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-800 text-xs text-slate-400">
                  <th className="py-3 px-5 font-medium">Batch / Grain</th>
                  <th className="py-3 px-4 font-medium">Storage Zone</th>
                  <th className="py-3 px-4 font-medium text-right">Quantity</th>
                  <th className="py-3 px-4 font-medium">Storage Date</th>
                  <th className="py-3 px-4 font-medium text-right">Moisture</th>
                  <th className="py-3 px-5 font-medium text-right">Current Risk Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70 text-sm">
                {filtered.map(({ batch, daysStored, liveMoisture, assessment }) => {
                  const riskColor =
                    assessment.level === RiskLevel.High
                      ? 'text-rose-400'
                      : assessment.level === RiskLevel.Moderate
                      ? 'text-amber-400'
                      : 'text-emerald-400';

                  return (
                    <tr key={batch.id} className="hover:bg-slate-800/40 transition-colors">
                      <td className="py-3.5 px-5">
                        <div className="font-medium text-white">
                          {batch.grainType} · {batch.variety}
                        </div>
                        <div className="text-xs text-slate-400 font-mono">
                          {batch.batchCode} · Origin: {batch.supplierRegion}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-300">
                        {batch.zoneName}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums text-white">
                        {batch.quantityTons} MT
                      </td>
                      <td className="py-3.5 px-4 font-mono tabular-nums text-xs text-slate-300">
                        <div>{batch.storageDate}</div>
                        <div className="text-slate-500">{daysStored} days stored</div>
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums text-xs text-slate-200">
                        <div>{liveMoisture.toFixed(1)}%</div>
                        <div className="text-slate-500">
                          Intake: {batch.moistureAtIntake.toFixed(1)}%
                        </div>
                      </td>
                      <td
                        className={`py-3.5 px-5 text-right font-mono tabular-nums text-xs font-semibold ${riskColor}`}
                      >
                        {assessment.score}% · {assessment.level}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add Batch Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-[#0D1628] border border-slate-700 rounded-xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white">Log New Grain Batch</h3>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                aria-label="Close modal"
                className="p-1 text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitBatch} className="space-y-3.5">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Grain Type</label>
                  <select
                    value={newGrainType}
                    onChange={(e) => setNewGrainType(e.target.value as GrainType)}
                    className="w-full px-3 py-2 text-xs rounded-lg bg-[#070D19] border border-slate-700 text-white"
                  >
                    {Object.values(GrainType).map((type) => (
                      <option key={type} value={type}>
                        {type}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs text-slate-400 mb-1">Storage Zone</label>
                  <select
                    value={newZoneId}
                    onChange={(e) => setNewZoneId(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-lg bg-[#070D19] border border-slate-700 text-white"
                  >
                    {zones.map((z) => (
                      <option key={z.id} value={z.id}>
                        {z.code}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1">Grain Variety</label>
                <input
                  type="text"
                  value={newVariety}
                  onChange={(e) => setNewVariety(e.target.value)}
                  placeholder="e.g., Lokwan Wheat or Sona Masoori"
                  className="w-full px-3 py-2 text-xs rounded-lg bg-[#070D19] border border-slate-700 text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-400 mb-1">
                    Quantity (Metric Tons)
                  </label>
                  <input
                    type="number"
                    min={10}
                    max={1000}
                    value={newQty}
                    onChange={(e) => setNewQty(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-mono rounded-lg bg-[#070D19] border border-slate-700 text-white"
                  />
                </div>

                <div>
                  <label className="block text-xs text-slate-400 mb-1">
                    Intake Moisture (%)
                  </label>
                  <input
                    type="number"
                    step={0.1}
                    min={8}
                    max={20}
                    value={newMoisture}
                    onChange={(e) => setNewMoisture(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-mono rounded-lg bg-[#070D19] border border-slate-700 text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1">Origin / Region</label>
                <input
                  type="text"
                  value={newRegion}
                  onChange={(e) => setNewRegion(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-lg bg-[#070D19] border border-slate-700 text-white"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 text-xs font-medium rounded-lg border border-slate-700 text-slate-300 hover:bg-slate-800 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold rounded-lg bg-emerald-500 text-slate-950 hover:bg-emerald-400 cursor-pointer"
                >
                  Save Batch
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
