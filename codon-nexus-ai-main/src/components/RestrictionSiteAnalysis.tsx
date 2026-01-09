// src/components/RestrictionSiteAnalysis.tsx
import { AlertTriangle, Check, Info } from "lucide-react";

interface RestrictionSite {
  enzyme: string;
  site: string;
  position: number;
  type: string;
  overhang: string;
  severity: string;
  context: string;
  context_position: number;
}

interface RestrictionAnalysis {
  sites_found: RestrictionSite[];
  sites_removed: number;
  total_checked: number;
  status: string;
}

interface RestrictionSiteAnalysisProps {
  restrictionAnalysis: RestrictionAnalysis | null;
  optimizedSequence: string;
}

export const RestrictionSiteAnalysis = ({ 
  restrictionAnalysis, 
  optimizedSequence 
}: RestrictionSiteAnalysisProps) => {
  if (!restrictionAnalysis) {
    return (
      <div className="glass-panel p-6 text-center">
        <div className="text-gray-400">
          <Info className="w-8 h-8 mx-auto mb-2" />
          <p>No restriction analysis available</p>
          <p className="text-xs">Optimize a sequence to see restriction site analysis</p>
        </div>
      </div>
    );
  }

  const { sites_found, sites_removed, total_checked, status } = restrictionAnalysis;

  return (
    <div className="space-y-4 animate-fade-in">
      {/* Header */}
      <div className="glass-panel p-4 border-l-4 border-orange-500">
        <h2 className="font-heading text-lg font-semibold text-orange-400">
          🧬 Restriction Site Analysis
        </h2>
        <p className="text-sm text-gray-400 mt-1">
          Scanned {total_checked} common restriction enzymes
        </p>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-3 gap-4">
        <div className="glass-panel p-4 text-center">
          <div className={`text-2xl font-bold ${
            sites_found.length === 0 ? 'text-green-400' : 'text-orange-400'
          }`}>
            {sites_found.length}
          </div>
          <div className="text-xs text-gray-400">Sites Found</div>
        </div>
        <div className="glass-panel p-4 text-center">
          <div className="text-2xl font-bold text-green-400">{sites_removed}</div>
          <div className="text-xs text-gray-400">Sites Removed</div>
        </div>
        <div className="glass-panel p-4 text-center">
          <div className={`text-2xl font-bold ${
            status === 'clean' ? 'text-green-400' : 'text-orange-400'
          }`}>
            {status === 'clean' ? 'Clean' : 'Review'}
          </div>
          <div className="text-xs text-gray-400">Status</div>
        </div>
      </div>

      {/* Results */}
      <div className="glass-panel p-4">
        <h3 className="font-heading text-sm font-semibold text-orange-400 mb-4">
          Restriction Site Details
        </h3>

        {sites_found.length === 0 ? (
          <div className="text-center py-8 text-green-400">
            <Check className="w-12 h-12 mx-auto mb-4" />
            <p className="text-lg font-semibold">No Restriction Sites Found! 🎉</p>
            <p className="text-sm text-gray-400 mt-2">
              Your sequence is clean and ready for most cloning experiments
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-orange-400">
              <AlertTriangle className="w-4 h-4" />
              <span className="text-sm font-semibold">
                {sites_found.length} restriction site{sites_found.length !== 1 ? 's' : ''} detected
              </span>
            </div>

            <div className="max-h-96 overflow-y-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-gray-700">
                    <th className="text-left pb-2">Enzyme</th>
                    <th className="text-left pb-2">Site</th>
                    <th className="text-left pb-2">Position</th>
                    <th className="text-left pb-2">Type</th>
                    <th className="text-left pb-2">Overhang</th>
                    <th className="text-left pb-2">Severity</th>
                  </tr>
                </thead>
                <tbody>
                  {sites_found.map((site, index) => (
                    <tr 
                      key={index} 
                      className={`border-b border-gray-800 hover:bg-orange-500/10 transition-colors ${
                        site.severity === 'high' ? 'bg-red-500/5' : ''
                      }`}
                    >
                      <td className="py-2 font-mono text-orange-400">{site.enzyme}</td>
                      <td className="py-2 font-mono">{site.site}</td>
                      <td className="py-2">{site.position}</td>
                      <td className="py-2">
                        <span className={`px-2 py-1 rounded text-xs ${
                          site.type === 'sticky' 
                            ? 'bg-blue-500/20 text-blue-400' 
                            : 'bg-gray-500/20 text-gray-400'
                        }`}>
                          {site.type}
                        </span>
                      </td>
                      <td className="py-2 font-mono">{site.overhang || 'None'}</td>
                      <td className="py-2">
                        <span className={`px-2 py-1 rounded text-xs ${
                          site.severity === 'high' 
                            ? 'bg-red-500/20 text-red-400' 
                            : 'bg-orange-500/20 text-orange-400'
                        }`}>
                          {site.severity}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Warning Message */}
            <div className="bg-orange-500/10 border border-orange-500/30 rounded-lg p-3">
              <p className="text-xs text-orange-400">
                ⚠️ <strong>Warning:</strong> These restriction sites may interfere with cloning experiments. 
                Consider avoiding these enzymes in your molecular biology workflows.
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Sequence Context Viewer */}
      {sites_found.length > 0 && (
        <div className="glass-panel p-4">
          <h3 className="font-heading text-sm font-semibold text-orange-400 mb-4">
            Sequence Context
          </h3>
          <div className="space-y-3 max-h-64 overflow-y-auto">
            {sites_found.map((site, index) => (
              <div key={index} className="border border-gray-700 rounded-lg p-3">
                <div className="flex justify-between items-center mb-2">
                  <span className="text-sm font-semibold text-orange-400">
                    {site.enzyme} at position {site.position}
                  </span>
                  <span className="text-xs text-gray-400">Site: {site.site}</span>
                </div>
                <div className="font-mono text-xs bg-gray-800 rounded p-2 overflow-x-auto">
                  <span className="text-gray-400">
                    {site.context.substring(0, site.context_position)}
                  </span>
                  <span className="text-red-400 font-bold">
                    {site.context.substring(site.context_position, site.context_position + site.site.length)}
                  </span>
                  <span className="text-gray-400">
                    {site.context.substring(site.context_position + site.site.length)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};