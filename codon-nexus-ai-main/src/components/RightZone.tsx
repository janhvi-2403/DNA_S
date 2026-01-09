import { useState, useEffect, useRef, useCallback } from "react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line, Tooltip, Legend } from "recharts";
import { RotateCcw, ZoomIn, ZoomOut, Eye, Expand, Minimize, Download, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DNAVisualization, DNAControlRef } from './DNAVisualization';
import { RestrictionSiteAnalysis } from "@/components/RestrictionSiteAnalysis";
// === TYPES ===
type VisualizationMode = 'overview' | 'rare-codons' | 'gc-content' | 'codon-usage' | 'restriction-sites';
interface OptimizationResults {
  cai: number | null;
  gcPercent: number | null;
  rareCodons: number | null;
  optimizedCodonUsage: { codon: string; count: number }[];
  restriction_analysis?: {
    sites_found: any[];
    sites_removed: number;
    total_checked: number;
    status: string;
  };
}
interface RightZoneProps {
    originalSequence?: string;
    optimizedSequence?: string;
    optimizationResults: OptimizationResults | null;
    hostOrganism?: string;
}

// === EXPANDED RARE CODON DATABASES ===
const RARE_CODON_TABLES = {
  E_COLI: {
    'AGG': 0.03, 'AGA': 0.04, 'CGA': 0.10, 'CGG': 0.11, 'CCC': 0.12, 
    'CUA': 0.05, 'AUA': 0.07, 'UCA': 0.08, 'ATA': 0.07, 'TAC': 0.12,
    'TAA': 0.08, 'TAG': 0.09, 'TGA': 0.07, 'AGT': 0.06, 'AGC': 0.08,
    'CGT': 0.11, 'GTA': 0.09, 'GTG': 0.13, 'GTT': 0.08
  },
  HUMAN: {
    'CTA': 0.07, 'ATA': 0.16, 'TCA': 0.15, 'TCG': 0.06, 'AGT': 0.12,
    'AGC': 0.18, 'CCT': 0.14, 'CCC': 0.11, 'CCA': 0.16, 'CCG': 0.08,
    'ACT': 0.13, 'ACG': 0.09, 'GCT': 0.17, 'GCG': 0.07, 'GGT': 0.12,
    'GGG': 0.15, 'GGA': 0.18, 'TAA': 0.08, 'TAG': 0.07
  },
  YEAST: {
    'CGC': 0.08, 'CGG': 0.09, 'AGA': 0.12, 'AGG': 0.07, 'CUA': 0.05,
    'UUA': 0.06, 'ACA': 0.11, 'GUA': 0.04, 'AUA': 0.08, 'UCA': 0.09,
    'CGA': 0.06, 'CGT': 0.10, 'GGA': 0.07, 'GGG': 0.08
  }
};

// === UTILITY FUNCTIONS ===
const codonToAminoAcid = (codon: string): string => {
  const codonMap: { [key: string]: string } = {
    'ATA':'I', 'ATC':'I', 'ATT':'I', 'ATG':'M', 'ACA':'T', 'ACC':'T', 'ACG':'T', 'ACT':'T',
    'AAC':'N', 'AAT':'N', 'AAA':'K', 'AAG':'K', 'AGC':'S', 'AGT':'S', 'AGA':'R', 'AGG':'R',
    'CTA':'L', 'CTC':'L', 'CTG':'L', 'CTT':'L', 'CCA':'P', 'CCC':'P', 'CCG':'P', 'CCT':'P',
    'CAC':'H', 'CAT':'H', 'CAA':'Q', 'CAG':'Q', 'CGA':'R', 'CGC':'R', 'CGG':'R', 'CGT':'R',
    'GTA':'V', 'GTC':'V', 'GTG':'V', 'GTT':'V', 'GCA':'A', 'GCC':'A', 'GCG':'A', 'GCT':'A',
    'GAC':'D', 'GAT':'D', 'GAA':'E', 'GAG':'E', 'GGA':'G', 'GGC':'G', 'GGG':'G', 'GGT':'G',
    'TCA':'S', 'TCC':'S', 'TCG':'S', 'TCT':'S', 'TTC':'F', 'TTT':'F', 'TTA':'L', 'TTG':'L',
    'TAC':'Y', 'TAT':'Y', 'TAA':'*', 'TAG':'*', 'TGC':'C', 'TGT':'C', 'TGA':'*', 'TGG':'W',
  };
  return codonMap[codon.toUpperCase()] || 'Unknown';
};

// FIXED: Proper rare codon detection
const findRareCodons = (sequence: string, host: string): any[] => {
  if (!sequence || sequence.length < 3) return [];
  
  const cleanSeq = sequence.replace(/\s/g, '').toUpperCase();
  const rareTable = RARE_CODON_TABLES[host as keyof typeof RARE_CODON_TABLES] || RARE_CODON_TABLES.E_COLI;
  const rareCodons: any[] = [];
  
  for (let i = 0; i < cleanSeq.length - 2; i += 3) {
    const codon = cleanSeq.substring(i, i + 3);
    // Check if codon exists in rare table and frequency is low
    if (rareTable[codon] !== undefined && rareTable[codon] < 0.15) {
      rareCodons.push({
        position: i + 1, // 1-based position for display
        codon: codon,
        frequency: rareTable[codon],
        aminoAcid: codonToAminoAcid(codon)
      });
    }
  }
  
  return rareCodons;
};

// FIXED: Proper GC content calculation
const calculateGCContent = (sequence: string) => {
  if (!sequence || sequence.length === 0) return [];
  
  const cleanSeq = sequence.replace(/\s/g, '').toUpperCase();
  const gcData = [];
  const windowSize = Math.min(50, Math.floor(cleanSeq.length / 5)); // Dynamic window size
  const stepSize = Math.max(1, Math.floor(windowSize / 3));
  
  for (let i = 0; i <= cleanSeq.length - windowSize; i += stepSize) {
    const windowSeq = cleanSeq.substring(i, i + windowSize);
    const gcCount = (windowSeq.match(/[GC]/g) || []).length;
    const gcPercent = windowSeq.length > 0 ? (gcCount / windowSeq.length) * 100 : 0;
    
    gcData.push({
      position: i + 1,
      gcContent: parseFloat(gcPercent.toFixed(1))
    });
  }
  
  // Add final point if needed
  if (cleanSeq.length > 0 && gcData.length === 0) {
    const gcCount = (cleanSeq.match(/[GC]/g) || []).length;
    const gcPercent = (gcCount / cleanSeq.length) * 100;
    gcData.push({
      position: 1,
      gcContent: parseFloat(gcPercent.toFixed(1))
    });
  }
  
  return gcData;
};

// FIXED: Proper codon usage analysis
const analyzeCodonUsage = (sequence: string) => {
  if (!sequence || sequence.length < 3) return [];
  
  const cleanSeq = sequence.replace(/\s/g, '').toUpperCase();
  const codonCounts: { [key: string]: number } = {};
  let totalCodons = 0;
  
  // Count codons
  for (let i = 0; i < cleanSeq.length - 2; i += 3) {
    const codon = cleanSeq.substring(i, i + 3);
    if (codon.length === 3) {
      codonCounts[codon] = (codonCounts[codon] || 0) + 1;
      totalCodons++;
    }
  }
  
  // Convert to array and calculate frequencies
  const codonUsage = Object.entries(codonCounts)
    .map(([codon, count]) => ({
      codon,
      aminoAcid: codonToAminoAcid(codon),
      count,
      frequency: totalCodons > 0 ? parseFloat(((count / totalCodons) * 100).toFixed(2)) : 0,
      isRare: count / totalCodons < 0.05 // Consider rare if < 5% frequency
    }))
    .sort((a, b) => b.count - a.count);
  
  return codonUsage.slice(0, 15); // Return top 15
};

// === DROPDOWN MODE SELECTOR ===
const ModeSelector = ({ currentMode, onModeChange }: { 
  currentMode: VisualizationMode; 
  onModeChange: (mode: VisualizationMode) => void 
}) => {
  const [isOpen, setIsOpen] = useState(false);
  
  const modeOptions = [
    { value: 'overview' as VisualizationMode, label: '📊 Overview Dashboard', color: 'green' },
    { value: 'rare-codons' as VisualizationMode, label: '🔍 Rare Codon Analysis', color: 'red' },
    { value: 'gc-content' as VisualizationMode, label: '🧬 GC Content Analysis', color: 'blue' },
    { value: 'codon-usage' as VisualizationMode, label: '📈 Codon Usage Statistics', color: 'purple' },
    { value: 'restriction-sites' as VisualizationMode, label: '⚡ Restriction Site Analysis', color: 'orange' }
  ];

  const currentModeOption = modeOptions.find(option => option.value === currentMode);

  return (
    <div className="relative mb-4">
      <Button
        onClick={() => setIsOpen(!isOpen)}
        className={`w-full justify-between text-sm py-2 h-10 transition-all duration-300 ${
          currentMode === 'overview' ? 'bg-green-500 hover:bg-green-600 text-white' :
          currentMode === 'rare-codons' ? 'bg-red-500 hover:bg-red-600 text-white' :
          currentMode === 'gc-content' ? 'bg-blue-500 hover:bg-blue-600 text-white' :
          currentMode === 'codon-usage' ? 'bg-purple-500 hover:bg-purple-600 text-white' :
          'bg-orange-500 hover:bg-orange-600 text-white'
        }`}
      >
        <span>{currentModeOption?.label}</span>
        <ChevronDown className={`w-4 h-4 transition-transform duration-300 ${isOpen ? 'rotate-180' : ''}`} />
      </Button>
      
      {isOpen && (
        <div className="absolute top-full left-0 right-0 mt-1 glass-panel rounded-lg border border-gray-700 shadow-lg z-10 max-h-60 overflow-y-auto">
          {modeOptions.map((option) => (
            <button
              key={option.value}
              onClick={() => {
                onModeChange(option.value);
                setIsOpen(false);
              }}
              className={`w-full text-left px-4 py-2 text-sm transition-colors duration-200 hover:bg-gray-700/50 ${
                currentMode === option.value 
                  ? option.value === 'overview' ? 'bg-green-500/20 text-green-400' :
                    option.value === 'rare-codons' ? 'bg-red-500/20 text-red-400' :
                    option.value === 'gc-content' ? 'bg-blue-500/20 text-blue-400' :
                    option.value === 'codon-usage' ? 'bg-purple-500/20 text-purple-400' :
                    'bg-orange-500/20 text-orange-400'
                  : 'text-gray-300'
              }`}
            >
              {option.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

// === RARE CODON COMPONENT - FIXED ===
const RareCodonAnalysis = ({ 
  originalSequence, 
  optimizedSequence, 
  hostOrganism = "E_COLI"
}: {
  originalSequence: string;
  optimizedSequence: string;
  hostOrganism: string;
}) => {
  const [rareCodons, setRareCodons] = useState<any[]>([]);
  const [originalRareCodons, setOriginalRareCodons] = useState<any[]>([]);
  
  useEffect(() => {
    if (optimizedSequence) {
      const optimizedRare = findRareCodons(optimizedSequence, hostOrganism);
      const originalRare = originalSequence ? findRareCodons(originalSequence, hostOrganism) : [];
      setRareCodons(optimizedRare);
      setOriginalRareCodons(originalRare);
    } else {
      setRareCodons([]);
      setOriginalRareCodons([]);
    }
  }, [optimizedSequence, originalSequence, hostOrganism]);

  const totalOptimizedCodons = optimizedSequence ? Math.floor(optimizedSequence.replace(/\s/g, '').length / 3) : 0;
  const totalOriginalCodons = originalSequence ? Math.floor(originalSequence.replace(/\s/g, '').length / 3) : 0;
  
  const rareCodonPercent = totalOptimizedCodons > 0 ? (rareCodons.length / totalOptimizedCodons) * 100 : 0;
  const originalRarePercent = totalOriginalCodons > 0 ? (originalRareCodons.length / totalOriginalCodons) * 100 : 0;
  const improvement = originalRarePercent - rareCodonPercent;

  return (
    <div className="space-y-4 animate-fade-in">
      {/* Header */}
      <div className="glass-panel p-4 border-l-4 border-red-500">
        <h2 className="font-heading text-lg font-semibold text-red-400">
          🔍 Rare Codon Analysis
        </h2>
        <p className="text-sm text-gray-400 mt-1">Analysis for {hostOrganism}</p>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-3 gap-4">
        <div className="glass-panel p-4 text-center">
          <div className="text-2xl font-bold text-red-400">{rareCodons.length}</div>
          <div className="text-xs text-gray-400">Rare Codons</div>
        </div>
        <div className="glass-panel p-4 text-center">
          <div className="text-2xl font-bold text-yellow-400">{rareCodonPercent.toFixed(1)}%</div>
          <div className="text-xs text-gray-400">Rare %</div>
        </div>
        <div className="glass-panel p-4 text-center">
          <div className="text-2xl font-bold text-green-400">
            {improvement > 0 ? `+${improvement.toFixed(1)}%` : `${improvement.toFixed(1)}%`}
          </div>
          <div className="text-xs text-gray-400">Improvement</div>
        </div>
      </div>

      {/* Chart */}
      <div className="glass-panel p-4">
        <h3 className="font-heading text-sm font-semibold text-red-400 mb-4">
          Rare Codon Distribution
        </h3>
        <div className="h-48">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart 
              data={[
                { name: 'Original', rare: originalRareCodons.length },
                { name: 'Optimized', rare: rareCodons.length }
              ]}
              margin={{ top: 10, right: 10, left: 0, bottom: 20 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
              <XAxis dataKey="name" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} />
              <Bar dataKey="rare" fill="#ef4444" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Rare Codon List */}
      <div className="glass-panel p-4">
        <h3 className="font-heading text-sm font-semibold text-red-400 mb-3">
          Rare Codons Found ({rareCodons.length})
        </h3>
        <div className="max-h-48 overflow-y-auto">
          {rareCodons.length > 0 ? (
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-gray-700">
                  <th className="text-left pb-2">Position</th>
                  <th className="text-left pb-2">Codon</th>
                  <th className="text-left pb-2">Amino Acid</th>
                  <th className="text-left pb-2">Frequency</th>
                </tr>
              </thead>
              <tbody>
                {rareCodons.slice(0, 10).map((rc, index) => (
                  <tr key={index} className="border-b border-gray-800 hover:bg-gray-800/50">
                    <td className="py-2">{rc.position}</td>
                    <td className="py-2 font-mono text-red-400">{rc.codon}</td>
                    <td className="py-2">{rc.aminoAcid}</td>
                    <td className="py-2">{(rc.frequency * 100).toFixed(1)}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <div className="text-center py-8 text-gray-500">
              <div className="text-4xl mb-2">🎉</div>
              <p>No rare codons found!</p>
              <p className="text-xs mt-1">All codons are optimized for {hostOrganism}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// === GC ANALYSIS COMPONENT - FIXED ===
const GCAnalysis = ({ 
  originalSequence, 
  optimizedSequence 
}: {
  originalSequence: string;
  optimizedSequence: string;
}) => {
  const [gcData, setGcData] = useState<any[]>([]);
  const [overallGC, setOverallGC] = useState<number>(0);

  useEffect(() => {
    if (optimizedSequence) {
      const gcProfile = calculateGCContent(optimizedSequence);
      setGcData(gcProfile);
      
      // Calculate overall GC content
      const cleanSeq = optimizedSequence.replace(/\s/g, '').toUpperCase();
      const gcCount = (cleanSeq.match(/[GC]/g) || []).length;
      const totalLength = cleanSeq.length;
      const gcPercent = totalLength > 0 ? (gcCount / totalLength) * 100 : 0;
      setOverallGC(parseFloat(gcPercent.toFixed(1)));
    } else {
      setGcData([]);
      setOverallGC(0);
    }
  }, [optimizedSequence]);

  const gcStatus = overallGC >= 40 && overallGC <= 60 ? 'Optimal' : 
                  overallGC < 30 ? 'Too Low' : 'Too High';
  const statusColor = overallGC >= 40 && overallGC <= 60 ? 'text-green-400' : 
                     overallGC < 30 ? 'text-yellow-400' : 'text-red-400';

  return (
    <div className="space-y-4 animate-fade-in">
      {/* Header */}
      <div className="glass-panel p-4 border-l-4 border-blue-500">
        <h2 className="font-heading text-lg font-semibold text-blue-400">
          🧬 GC Content Analysis
        </h2>
        <p className="text-sm text-gray-400 mt-1">GC distribution along sequence</p>
      </div>

      {/* GC Summary */}
      <div className="grid grid-cols-2 gap-4">
        <div className="glass-panel p-4 text-center">
          <div className="text-2xl font-bold text-blue-400">{overallGC}%</div>
          <div className="text-xs text-gray-400">Overall GC%</div>
        </div>
        <div className="glass-panel p-4 text-center">
          <div className={`text-2xl font-bold ${statusColor}`}>
            {gcStatus}
          </div>
          <div className="text-xs text-gray-400">Status</div>
        </div>
      </div>

      {/* GC Content Chart */}
      <div className="glass-panel p-4">
        <h3 className="font-heading text-sm font-semibold text-blue-400 mb-4">
          GC Content Profile
        </h3>
        <div className="h-64">
          {gcData.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={gcData} margin={{ top: 10, right: 10, left: 0, bottom: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                <XAxis 
                  dataKey="position" 
                  label={{ value: 'Position', position: 'insideBottom', offset: -5 }}
                  tick={{ fontSize: 10 }}
                />
                <YAxis 
                  label={{ value: 'GC %', angle: -90, position: 'insideLeft' }}
                  domain={[0, 100]}
                  tick={{ fontSize: 10 }}
                />
                <Tooltip 
                  formatter={(value) => [`${value}%`, 'GC Content']}
                  labelFormatter={(label) => `Position: ${label}`}
                />
                <Line 
                  type="monotone" 
                  dataKey="gcContent" 
                  stroke="#3b82f6" 
                  strokeWidth={2} 
                  dot={false}
                  activeDot={{ r: 4, fill: "#3b82f6" }}
                />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-full flex items-center justify-center text-gray-500">
              <div className="text-center">
                <div className="text-4xl mb-2">🧬</div>
                <p>No sequence data available</p>
                <p className="text-xs">Enter a sequence to see GC analysis</p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* GC Guidelines */}
      <div className="glass-panel p-4">
        <h3 className="font-heading text-sm font-semibold text-blue-400 mb-3">
          GC Content Guidelines
        </h3>
        <div className="text-xs space-y-2 text-gray-400">
          <div className="flex justify-between">
            <span>Optimal Range:</span>
            <span className="text-green-400">40% - 60%</span>
          </div>
          <div className="flex justify-between">
            <span>Too Low (&lt;30%):</span>
            <span className="text-yellow-400">May affect stability</span>
          </div>
          <div className="flex justify-between">
            <span>Too High (&gt;60%):</span>
            <span className="text-red-400">May form secondary structures</span>
          </div>
        </div>
      </div>
    </div>
  );
};

// === CODON USAGE COMPONENT - FIXED ===
const CodonUsageAnalysis = ({ 
  optimizedSequence 
}: {
  optimizedSequence: string;
}) => {
  const [codonUsage, setCodonUsage] = useState<any[]>([]);

  useEffect(() => {
    if (optimizedSequence) {
      const usage = analyzeCodonUsage(optimizedSequence);
      setCodonUsage(usage);
    } else {
      setCodonUsage([]);
    }
  }, [optimizedSequence]);

  const rareCodonsCount = codonUsage.filter(c => c.isRare).length;
  const totalCodons = codonUsage.reduce((sum, codon) => sum + codon.count, 0);

  return (
    <div className="space-y-4 animate-fade-in">
      {/* Header */}
      <div className="glass-panel p-4 border-l-4 border-purple-500">
        <h2 className="font-heading text-lg font-semibold text-purple-400">
          📈 Codon Usage Analysis
        </h2>
        <p className="text-sm text-gray-400 mt-1">Codon frequency distribution</p>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-2 gap-4">
        <div className="glass-panel p-4 text-center">
          <div className="text-2xl font-bold text-purple-400">{codonUsage.length}</div>
          <div className="text-xs text-gray-400">Unique Codons</div>
        </div>
        <div className="glass-panel p-4 text-center">
          <div className="text-2xl font-bold text-red-400">{rareCodonsCount}</div>
          <div className="text-xs text-gray-400">Rare Codons</div>
        </div>
      </div>

      {/* Codon Usage Chart */}
      <div className="glass-panel p-4">
        <h3 className="font-heading text-sm font-semibold text-purple-400 mb-4">
          Top Codon Usage
        </h3>
        <div className="h-64">
          {codonUsage.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart 
                data={codonUsage.slice(0, 10)} 
                margin={{ top: 10, right: 10, left: 0, bottom: 20 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                <XAxis 
                  dataKey="codon" 
                  angle={-45}
                  textAnchor="end"
                  height={50}
                  tick={{ fontSize: 10 }}
                />
                <YAxis 
                  label={{ value: 'Frequency %', angle: -90, position: 'insideLeft' }}
                  tick={{ fontSize: 10 }}
                />
                <Tooltip 
                  formatter={(value) => [`${value}%`, 'Frequency']}
                />
                <Bar 
                  dataKey="frequency" 
                  fill="#8b5cf6" 
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-full flex items-center justify-center text-gray-500">
              <div className="text-center">
                <div className="text-4xl mb-2">📊</div>
                <p>No codon data available</p>
                <p className="text-xs">Enter a sequence to see codon usage</p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Codon Table */}
      <div className="glass-panel p-4">
        <h3 className="font-heading text-sm font-semibold text-purple-400 mb-3">
          Codon Usage (Top {Math.min(15, codonUsage.length)})
        </h3>
        <div className="max-h-64 overflow-y-auto">
          {codonUsage.length > 0 ? (
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-gray-700">
                  <th className="text-left pb-2">Codon</th>
                  <th className="text-left pb-2">Amino Acid</th>
                  <th className="text-left pb-2">Count</th>
                  <th className="text-left pb-2">Frequency</th>
                  <th className="text-left pb-2">Status</th>
                </tr>
              </thead>
              <tbody>
                {codonUsage.map((codon, index) => (
                  <tr key={index} className="border-b border-gray-800 hover:bg-gray-800/50">
                    <td className="py-2 font-mono">{codon.codon}</td>
                    <td className="py-2">{codon.aminoAcid}</td>
                    <td className="py-2">{codon.count}</td>
                    <td className="py-2">{codon.frequency}%</td>
                    <td className="py-2">
                      {codon.isRare ? (
                        <span className="text-red-400 text-xs">Rare</span>
                      ) : (
                        <span className="text-green-400 text-xs">Common</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <div className="text-center py-8 text-gray-500">
              <div className="text-4xl mb-2">🧬</div>
              <p>No codon usage data</p>
              <p className="text-xs">Analyze a sequence first</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// === MAIN RIGHTZONE COMPONENT - UPDATED ===
export const RightZone = ({
    originalSequence = "",
    optimizedSequence = "",
    optimizationResults = null,
    hostOrganism = "E_COLI"
}: RightZoneProps) => {
    const [view3D, setView3D] = useState(true);
    const dnaRef = useRef<HTMLDivElement & Partial<DNAControlRef>>(null);
    const [expanded, setExpanded] = useState(false);
    const [currentMode, setCurrentMode] = useState<VisualizationMode>('overview');

    // Initialize with a neutral, zeroed state
    const [metrics, setMetrics] = useState({
        original: { cai: 0, gc: 0, gcSkew: 0, rareCodons: 0 },
        optimized: { cai: 0, gc: 0, gcSkew: 0, rareCodons: 0 }
    });

    const [optimizationStats, setOptimizationStats] = useState({
        optimizedCodons: 0,
        expressionOriginal: 0,
        expressionOptimized: 0
    });

    // Calculate metrics from sequence - IMPROVED
    const calculateMetricsFromSequence = useCallback((seq: string) => {
        if (!seq || seq.length < 3) {
            return { cai: 0, gc: 0, gcSkew: 0, rareCodons: 0 };
        }

        const cleanSeq = seq.replace(/\s/g, "").toUpperCase();
        const len = cleanSeq.length;

        // Calculate GC content
        const gcCount = (cleanSeq.match(/[GC]/g) || []).length;
        const gcPercent = len > 0 ? parseFloat(((gcCount / len) * 100).toFixed(1)) : 0;

        // Calculate rare codons using actual detection
        const rareCodonsList = findRareCodons(cleanSeq, hostOrganism);
        const rareCodonsCount = rareCodonsList.length;

        // Calculate CAI based on actual sequence properties
        const totalCodons = Math.floor(len / 3);
        const caiBase = totalCodons > 0 ? 0.5 + (gcPercent / 100) * 0.3 : 0;
        const rarePenalty = totalCodons > 0 ? (rareCodonsCount / totalCodons) * 0.3 : 0;
        const cai = Math.max(0.1, Math.min(0.99, caiBase - rarePenalty));

        return {
            cai: parseFloat(cai.toFixed(2)),
            gc: gcPercent,
            gcSkew: 0.1,
            rareCodons: rareCodonsCount
        };
    }, [hostOrganism]);

    // Calculate sequence changes - IMPROVED
    const calculateSequenceChanges = useCallback((original: string, optimized: string) => {
        if (!original || !optimized) return { optimizedCount: 0 };
        
        let optimizedCount = 0;
        const cleanOriginal = original.replace(/\s/g, "").toUpperCase();
        const cleanOptimized = optimized.replace(/\s/g, "").toUpperCase();
        const minLength = Math.min(cleanOriginal.length, cleanOptimized.length);

        for (let i = 0; i < minLength - 2; i += 3) {
            const origCodon = cleanOriginal.substring(i, i + 3);
            const optCodon = cleanOptimized.substring(i, i + 3);
            if (origCodon.length === 3 && optCodon.length === 3 && origCodon !== optCodon) {
                optimizedCount++;
            }
        }

        return { optimizedCount };
    }, []);

    // Update optimization stats - IMPROVED
    const updateOptimizationStats = useCallback((originalSeq: string, optimizedSeq: string, currentMetrics: any) => {
        const changes = (originalSeq && optimizedSeq)
            ? calculateSequenceChanges(originalSeq, optimizedSeq)
            : { optimizedCount: 0 };

        const originalCAI = currentMetrics.original.cai;
        const optimizedCAI = currentMetrics.optimized.cai;

        const expressionScaleFactor = 10;
        const improvementRatio = originalCAI > 0 ? optimizedCAI / originalCAI : 1;
       
        const expressionOriginal = Math.max(1, originalCAI * expressionScaleFactor);
        const expressionOptimized = Math.max(1, Math.min(10, optimizedCAI * expressionScaleFactor * improvementRatio));

        setOptimizationStats({
            optimizedCodons: changes.optimizedCount,
            expressionOriginal: expressionOriginal,
            expressionOptimized: expressionOptimized
        });
    }, [calculateSequenceChanges]);

    // Main effect hook - IMPROVED
    useEffect(() => {
        const cleanOriginalSequence = originalSequence.replace(/\s/g, "").toUpperCase();
        const cleanOptimizedSequence = optimizedSequence.replace(/\s/g, "").toUpperCase();

        if (!cleanOriginalSequence && !cleanOptimizedSequence) {
            setMetrics({ 
                original: { cai: 0, gc: 0, gcSkew: 0, rareCodons: 0 }, 
                optimized: { cai: 0, gc: 0, gcSkew: 0, rareCodons: 0 } 
            });
            setOptimizationStats({ optimizedCodons: 0, expressionOriginal: 0, expressionOptimized: 0 });
            return;
        }

        const originalData = calculateMetricsFromSequence(originalSequence);
        let optimizedData = originalData;

        if (cleanOptimizedSequence && cleanOptimizedSequence.length >= 3) {
            optimizedData = calculateMetricsFromSequence(optimizedSequence);
        }

        if (optimizationResults) {
            optimizedData = {
                cai: optimizationResults.cai ?? optimizedData.cai,
                gc: optimizationResults.gcPercent ?? optimizedData.gc,
                gcSkew: 0.08,
                rareCodons: optimizationResults.rareCodons ?? optimizedData.rareCodons
            };
        }

        const newMetrics = {
            original: originalData,
            optimized: optimizedData
        };
       
        setMetrics(newMetrics);
        updateOptimizationStats(originalSequence, optimizedSequence, newMetrics);

    }, [optimizationResults, originalSequence, optimizedSequence, calculateMetricsFromSequence, updateOptimizationStats]);

    // Handlers
    const handleZoomIn = () => {
        if (dnaRef.current && dnaRef.current.zoomIn) {
            dnaRef.current.zoomIn();
        }
    };

    const handleZoomOut = () => {
        if (dnaRef.current && dnaRef.current.zoomOut) {
            dnaRef.current.zoomOut();
        }
    };

    const handleToggleRotation = () => {
        if (dnaRef.current && dnaRef.current.toggleRotation) {
            dnaRef.current.toggleRotation();
        }
    };

    const toggleExpanded = () => {
        setExpanded(!expanded);
    };

    return (
        <>
            {/* Fullscreen Overlay */}
            {expanded && (
                <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
                    <div className="glass-panel p-6 w-full max-w-4xl h-[80vh] animate-scale-in">
                        <div className="flex items-center justify-between mb-4">
                            <h2 className="font-heading text-xl font-semibold text-blue-400">
                                Visualization Chamber 🔬 - Fullscreen View
                            </h2>
                            <div className="flex gap-2">
                                <Button size="sm" className="btn-secondary p-2" onClick={handleToggleRotation}>
                                    <RotateCcw className="w-4 h-4" />
                                </Button>
                                <Button size="sm" className="btn-secondary p-2" onClick={handleZoomIn}>
                                    <ZoomIn className="w-4 h-4" />
                                </Button>
                                <Button size="sm" className="btn-secondary p-2" onClick={handleZoomOut}>
                                    <ZoomOut className="w-4 h-4" />
                                </Button>
                                <Button size="sm" className="btn-secondary p-2" onClick={() => setView3D(!view3D)}>
                                    <Eye className="w-4 h-4" />
                                </Button>
                                <Button size="sm" className="btn-secondary p-2" onClick={toggleExpanded}>
                                    <Minimize className="w-4 h-4" />
                                </Button>
                            </div>
                        </div>

                        <div className="relative h-[calc(100%-80px)] bg-gradient-to-br from-blue-900/20 to-purple-900/20 rounded-lg overflow-hidden">
                            <div className="absolute inset-0 flex items-center justify-center">
                                {view3D ? (
                                    <DNAVisualization
                                        ref={dnaRef}
                                        optimizedSequence={optimizedSequence}
                                    />
                                ) : (
                                    <div className="w-full h-full flex items-center justify-center">
                                        <div className="text-center">
                                            <div className="w-32 h-32 bg-gradient-to-br from-green-400/20 to-blue-400/20 rounded-full flex items-center justify-center mb-4 glow-green">
                                                <span className="text-4xl">🧬</span>
                                            </div>
                                            <p className="text-lg text-green-400">mRNA Secondary Structure</p>
                                            <p className="text-sm text-muted-foreground">Folding prediction</p>
                                        </div>
                                    </div>
                                )}
                            </div>

                            <div className="absolute top-4 left-4">
                                <div className="bg-cyan-500/20 backdrop-blur-sm rounded px-3 py-2">
                                    <span className="text-sm text-cyan-400">
                                        {optimizationStats.optimizedCodons} codons optimized
                                    </span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Main RightZone Content */}
            <div className="flex flex-col space-y-4 p-4 w-[450px] max-w-[450px] flex-shrink-0 flex-grow-0 bg-transparent">
                
                {/* Dropdown Mode Selector */}
                <ModeSelector currentMode={currentMode} onModeChange={setCurrentMode} />

                {/* Dynamic Content */}
                {currentMode === 'overview' && (
                    <>
                        {/* Metrics Panel */}
                        <div className="glass-panel p-4 space-y-3 animate-fade-in">
                            <h2 className="font-heading text-lg font-semibold text-green-400">
                                Analysis Metrics 📊
                            </h2>

                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-3">
                                    <h3 className="text-sm font-semibold text-gray-400">Original</h3>
                                    <div className="space-y-2">
                                        <div className="flex justify-between">
                                            <span className="text-xs">CAI</span>
                                            <span className="text-xs font-mono">{metrics.original.cai.toFixed(2)}</span>
                                        </div>
                                        <div className="flex justify-between">
                                            <span className="text-xs">GC%</span>
                                            <span className="text-xs font-mono">{metrics.original.gc.toFixed(1)}%</span>
                                        </div>
                                        <div className="flex justify-between">
                                            <span className="text-xs">Rare Codons</span>
                                            <span className="text-xs font-mono text-red-400">{metrics.original.rareCodons}</span>
                                        </div>
                                    </div>
                                </div>

                                <div className="space-y-3">
                                    <h3 className="text-sm font-semibold text-cyan-400">Optimized</h3>
                                    <div className="space-y-2">
                                        <div className="flex justify-between">
                                            <span className="text-xs">CAI</span>
                                            <span className="text-xs font-mono text-green-400">{metrics.optimized.cai.toFixed(2)}</span>
                                        </div>
                                        <div className="flex justify-between">
                                            <span className="text-xs">GC%</span>
                                            <span className="text-xs font-mono text-green-400">{metrics.optimized.gc.toFixed(1)}%</span>
                                        </div>
                                        <div className="flex justify-between">
                                            <span className="text-xs">Rare Codons</span>
                                            <span className="text-xs font-mono text-green-400">{metrics.optimized.rareCodons}</span>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-4 mt-4">
                                <div className="flex flex-col items-center">
                                    <div className="relative w-16 h-16 mb-2">
                                        <div className="w-16 h-16 rounded-full border-4 border-gray-700"></div>
                                        <div
                                            className="absolute top-0 left-0 w-16 h-16 rounded-full border-4 border-cyan-400 border-t-transparent"
                                            style={{
                                                transform: `rotate(${Math.min(1, metrics.optimized.cai) * 360}deg)`,
                                                transition: 'transform 1s ease-out'
                                            }}
                                        ></div>
                                        <span className="absolute inset-0 flex items-center justify-center text-xs font-bold">
                                            {Math.round(metrics.optimized.cai * 100)}%
                                        </span>
                                    </div>
                                    <span className="text-xs text-cyan-400">CAI Score</span>
                                </div>

                                <div className="flex flex-col items-center">
                                    <div className="relative w-16 h-16 mb-2">
                                        <div className="w-16 h-16 rounded-full border-4 border-gray-700"></div>
                                        <div
                                            className="absolute top-0 left-0 w-16 h-16 rounded-full border-4 border-green-400 border-t-transparent"
                                            style={{
                                                transform: `rotate(${(metrics.optimized.gc / 100) * 360}deg)`,
                                                transition: 'transform 1s ease-out'
                                            }}
                                        ></div>
                                        <span className="absolute inset-0 flex items-center justify-center text-xs font-bold">
                                            {metrics.optimized.gc.toFixed(0)}%
                                        </span>
                                    </div>
                                    <span className="text-xs text-green-400">GC Content</span>
                                </div>
                            </div>
                        </div>

                        {/* 3D Visualization Chamber */}
                        <div className="glass-panel p-4 space-y-3 animate-fade-in">
                            <div className="flex items-center justify-between">
                                <h2 className="font-heading text-lg font-semibold text-blue-400">
                                    Visualization Chamber 🔬
                                </h2>
                                <div className="flex gap-2">
                                    <Button size="sm" className="btn-secondary p-2" onClick={handleToggleRotation}>
                                        <RotateCcw className="w-3 h-3" />
                                    </Button>
                                    <Button size="sm" className="btn-secondary p-2" onClick={handleZoomIn}>
                                        <ZoomIn className="w-3 h-3" />
                                    </Button>
                                    <Button size="sm" className="btn-secondary p-2" onClick={handleZoomOut}>
                                        <ZoomOut className="w-3 h-3" />
                                    </Button>
                                    <Button size="sm" className="btn-secondary p-2" onClick={() => setView3D(!view3D)}>
                                        <Eye className="w-3 h-3" />
                                    </Button>
                                    <Button size="sm" className="btn-secondary p-2" onClick={toggleExpanded}>
                                        <Expand className="w-3 h-3" />
                                    </Button>
                                </div>
                            </div>

                            <div className="relative h-48 bg-gradient-to-br from-blue-900/20 to-purple-900/20 rounded-lg overflow-hidden">
                                <div className="absolute inset-0 flex items-center justify-center">
                                    {view3D ? (
                                        <DNAVisualization
                                            ref={dnaRef}
                                            optimizedSequence={optimizedSequence}
                                        />
                                    ) : (
                                        <div className="w-full h-full flex items-center justify-center">
                                            <div className="text-center">
                                                <div className="w-24 h-24 bg-gradient-to-br from-green-400/20 to-blue-400/20 rounded-full flex items-center justify-center mb-4 glow-green">
                                                    <span className="text-2xl">🧬</span>
                                                </div>
                                                <p className="text-xs text-green-400">mRNA Secondary Structure</p>
                                                <p className="text-xs text-muted-foreground">Folding prediction</p>
                                            </div>
                                        </div>
                                    )}
                                </div>

                                <div className="absolute top-2 left-2">
                                    <div className="bg-cyan-500/20 backdrop-blur-sm rounded px-2 py-1">
                                        <span className="text-xs text-cyan-400">
                                            {optimizationStats.optimizedCodons} codons optimized
                                        </span>
                                    </div>
                                </div>
                            </div>
                            
                            <div className="space-y-3">
                                <h3 className="text-sm font-semibold text-green-400">Expression Prediction</h3>
                                <div className="flex gap-4">
                                    <div className="flex-1">
                                        <div className="flex justify-between text-xs mb-1">
                                            <span>Original</span>
                                            <span>{optimizationStats.expressionOriginal.toFixed(1)}x</span>
                                        </div>
                                        <div className="w-full bg-gray-700 rounded-full h-2">
                                            <div
                                                className="bg-red-500 h-2 rounded-full transition-all duration-1000 ease-out"
                                                style={{ width: `${Math.min(100, (optimizationStats.expressionOriginal / 10) * 100)}%` }}
                                            ></div>
                                        </div>
                                    </div>
                                    <div className="flex-1">
                                        <div className="flex justify-between text-xs mb-1">
                                            <span>Optimized</span>
                                            <span>{optimizationStats.expressionOptimized.toFixed(1)}x</span>
                                        </div>
                                        <div className="w-full bg-gray-700 rounded-full h-2">
                                            <div
                                                className="bg-gradient-to-r from-green-400 to-cyan-400 h-2 rounded-full transition-all duration-1000 ease-out"
                                                style={{ width: `${Math.min(100, (optimizationStats.expressionOptimized / 10) * 100)}%` }}
                                            ></div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </>
                )}

                {currentMode === 'rare-codons' && (
                    <RareCodonAnalysis 
                        originalSequence={originalSequence}
                        optimizedSequence={optimizedSequence}
                        hostOrganism={hostOrganism}
                    />
                )}

                {currentMode === 'gc-content' && (
                    <GCAnalysis 
                        originalSequence={originalSequence}
                        optimizedSequence={optimizedSequence}
                    />
                )}

                {currentMode === 'codon-usage' && (
                    <CodonUsageAnalysis 
                        optimizedSequence={optimizedSequence}
                    />
                )}

                {currentMode === 'restriction-sites' && (
                    <RestrictionSiteAnalysis 
                        restrictionAnalysis={optimizationResults?.restriction_analysis || null}
                        optimizedSequence={optimizedSequence}
                    />
                )}
            </div>
        </>
    );
};