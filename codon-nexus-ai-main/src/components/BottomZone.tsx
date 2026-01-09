import React, { useState, useEffect } from "react";
import { Download, FileText, Database, Code, Presentation, Check, Clock, AlertCircle, Scissors, Dna } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";

// --- Props Interface ---
interface BottomZoneProps {
  optimizedSequence: string;
  proteinSequence: string;
  hostOrganism: string;
  originalSequence?: string;
  optimizationData?: any;
  restrictionAnalysis?: any;
}

interface ExportJob {
  id: string;
  format: string;
  status: "pending" | "processing" | "completed" | "error";
  filename: string;
  progress: number;
}

export const BottomZone: React.FC<BottomZoneProps> = ({
  optimizedSequence,
  proteinSequence,
  hostOrganism,
  originalSequence = "",
  optimizationData = null,
  restrictionAnalysis = null
}) => {
  // Debug: log props whenever they change
  useEffect(() => {
    console.log("[BottomZone] Props updated:");
    console.log("optimizedSequence:", optimizedSequence?.substring(0, 50) + "...");
    console.log("proteinSequence:", proteinSequence);
    console.log("hostOrganism:", hostOrganism);
    console.log("optimizationData:", optimizationData);
    console.log("restrictionAnalysis:", restrictionAnalysis);
  }, [optimizedSequence, proteinSequence, hostOrganism, optimizationData, restrictionAnalysis]);

  const [exportJobs, setExportJobs] = useState<ExportJob[]>([]);
  const [notifications] = useState([
    { id: 1, type: "success", message: "Sequence optimization completed successfully", time: "2 min ago" },
    { id: 2, type: "info", message: "New codon usage table loaded for E. coli", time: "5 min ago" },
  ]);

  const exportFormats = [
    { id: "fasta", label: "FASTA File", icon: Dna, description: "Optimized DNA sequence" },
    { id: "restriction", label: "Restriction Report", icon: Scissors, description: "Restriction site analysis" },
    { id: "csv", label: "CSV", icon: Database, description: "Metrics and comparison data" },
    { id: "json", label: "JSON", icon: Code, description: "Complete data export" },
  ];

  // Handle Export Button Click
  const handleExport = (format: string) => {
    console.log(`[BottomZone] Export requested: ${format}`);
    if (!optimizedSequence) {
      console.warn("[BottomZone] Cannot start export: Optimization results are empty.");
      return;
    }

    const newJob: ExportJob = {
      id: Date.now().toString(),
      format: format.toUpperCase(),
      status: "processing",
      filename: `sequence_${format}_${Date.now()}.${getFileExtension(format)}`,
      progress: 0,
    };

    setExportJobs(prev => [...prev, newJob]);
    console.log("[BottomZone] New export job added:", newJob);

    // For FASTA and Restriction reports, download immediately
    if (format === 'fasta' || format === 'restriction') {
      // Download immediately without simulation
      setTimeout(() => {
        downloadFileDirect(format, newJob.id);
      }, 500);
    } else {
      // For other formats, use simulation
      simulateExportProgress(newJob.id);
    }
  };

  // Get file extension based on format
  const getFileExtension = (format: string): string => {
    switch (format) {
      case 'fasta': return 'fasta';
      case 'restriction': return 'txt';
      case 'csv': return 'csv';
      case 'json': return 'json';
      default: return 'txt';
    }
  };

  // Direct file download for FASTA and Restriction reports
  const downloadFileDirect = (format: string, jobId: string) => {
    console.log(`[BottomZone] Direct download for: ${format}`);
    
    const content = getFileContent(format);
    if (!content || optimizedSequence.length === 0) return;

    const element = document.createElement("a");
    const file = new Blob([content], { 
      type: format === 'csv' ? 'text/csv' : 
            format === 'json' ? 'application/json' : 'text/plain' 
    });
    element.href = URL.createObjectURL(file);
    element.download = `sequence_${format}_${Date.now()}.${getFileExtension(format)}`;
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
    
    // Update job status to completed
    setExportJobs(prev => prev.map(job =>
      job.id === jobId ? { ...job, status: "completed", progress: 100 } : job
    ));
    
    console.log(`[BottomZone] Direct download completed for: ${format}`);
  };

  // Simulate Export Progress for other formats
  const simulateExportProgress = (jobId: string) => {
    const interval = setInterval(() => {
      setExportJobs(prev => prev.map(job => {
        if (job.id === jobId) {
          const newProgress = Math.min(job.progress + Math.random() * 30, 100);
          const status = newProgress >= 100 ? "completed" : "processing";
          return { ...job, progress: newProgress, status };
        }
        return job;
      }));
    }, 500);

    setTimeout(() => {
      clearInterval(interval);
      setExportJobs(prev => prev.map(job =>
        job.id === jobId ? { ...job, status: "completed", progress: 100 } : job
      ));
      console.log(`[BottomZone] Export job completed: ${jobId}`);
    }, 3000);
  };

  // Generate File Content Based on Format
  const getFileContent = (format: string): string => {
    console.log(`[BottomZone] Generating file content for format: ${format}`);
    switch (format.toLowerCase()) {
      case 'fasta':
        return `>Codon_Optimized_Sequence | Host:${hostOrganism} | Length:${optimizedSequence.length}bp\n${optimizedSequence}`;
      
      case 'restriction':
        return generateRestrictionReport();
      
      case 'csv':
        return `Parameter,Value\nHost Organism,${hostOrganism}\nOptimized DNA,${optimizedSequence}\nProtein Sequence,${proteinSequence}\nLength,${optimizedSequence.length}bp`;
      
      case 'json':
        return JSON.stringify({
          hostOrganism,
          proteinSequence,
          optimizedDNA: optimizedSequence,
          originalDNA: originalSequence,
          optimizationData: optimizationData,
          restrictionAnalysis: restrictionAnalysis,
          timestamp: new Date().toISOString()
        }, null, 2);
      
      default:
        return `# Sequence Data\n# Format: ${format}\n# Generated by Codon Context AI\n\n${optimizedSequence}`;
    }
  };

  // Generate comprehensive restriction site analysis report
  const generateRestrictionReport = (): string => {
    if (!restrictionAnalysis) {
      return "No restriction analysis data available. Please run optimization first.";
    }

    const { sites_found, sites_removed, total_checked, status } = restrictionAnalysis;
    
    let report = "🧬 RESTRICTION SITE ANALYSIS REPORT\n";
    
    
    // Header information
    report += "📋 BASIC INFORMATION\n";
    
    report += `Host Organism: ${hostOrganism}\n`;
    report += `Sequence Length: ${optimizedSequence.length} bp\n`;
    report += `Enzymes Checked: ${total_checked}\n`;
    report += `Analysis Status: ${status.toUpperCase()}\n\n`;
    
    // Summary statistics
    report += "📊 SUMMARY STATISTICS\n";
    
    report += `Restriction Sites Found: ${sites_found.length}\n`;
    report += `Sites Removed During Optimization: ${sites_removed}\n\n`;
    
    // Detailed site analysis
    if (sites_found.length > 0) {
      // Group by severity
      const highSeverity = sites_found.filter(site => site.severity === 'high');
      const mediumSeverity = sites_found.filter(site => site.severity === 'medium');
      
      if (highSeverity.length > 0) {
        report += "🚨 HIGH SEVERITY SITES\n";
      
        highSeverity.forEach((site, index) => {
          report += `${index + 1}. ${site.enzyme}\n`;
          report += `   Site: ${site.site} at position ${site.position}\n`;
          report += `   Type: ${site.type} | Overhang: ${site.overhang || 'None'}\n`;
          report += `   Context: ${site.context}\n\n`;
        });
      }
      
      if (mediumSeverity.length > 0) {
        report += "⚠️ MEDIUM SEVERITY SITES\n";
       
        mediumSeverity.forEach((site, index) => {
          report += `${index + 1}. ${site.enzyme}\n`;
          report += `   Site: ${site.site} at position ${site.position}\n`;
          report += `   Type: ${site.type} | Overhang: ${site.overhang || 'None'}\n\n`;
        });
      }
    } else {
      report += "✅ NO RESTRICTION SITES FOUND\n";
      report += "Your sequence is clean and ready for most cloning experiments.\n\n";
    }
    
    // Recommendations
    report += "💡 RECOMMENDATIONS\n";
    
    if (sites_found.length > 0) {
      report += `• Avoid using ${sites_found.length} restriction enzymes found in your sequence\n`;
      report += "• Consider alternative restriction enzymes for cloning\n";
      report += "• Verify your cloning strategy with these findings\n";
    } else {
      report += "• Sequence is optimal for most cloning applications\n";
      report += "• No restriction enzyme conflicts detected\n";
      report += "• Ready for synthesis and expression\n";
    }
    
    report += `\nReport generated: ${new Date().toLocaleString()}\n`;
    report += "Generated by Codon Context AI\n";
    
    return report;
  };

  // Download File Function for completed jobs
  const downloadFile = (job: ExportJob) => {
    console.log(`[BottomZone] Download requested for job: ${job.filename}`);
    const content = getFileContent(job.format.toLowerCase());
    if (!content || optimizedSequence.length === 0) return;

    const element = document.createElement("a");
    const file = new Blob([content], { 
      type: job.format === 'CSV' ? 'text/csv' : 
            job.format === 'JSON' ? 'application/json' : 'text/plain' 
    });
    element.href = URL.createObjectURL(file);
    element.download = job.filename;
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
    console.log(`[BottomZone] Download completed for job: ${job.filename}`);
  };

  return (
    <div className="zone-bottom p-4">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* Export Hub Panel */}
        <div className="lg:col-span-2">
          <div className="glass-panel p-6 space-y-4 animate-fade-in bg-gray-800/60 rounded-xl shadow-2xl border border-gray-700">
            <h2 className="font-heading text-lg font-semibold text-yellow-400">
              <Download className="inline w-5 h-5 mr-2" />
              Export Hub
            </h2>

            {!optimizedSequence && (
              <div className="text-sm text-center py-4 bg-red-800/20 border border-red-500/50 rounded text-red-300">
                No optimized sequence available. Run optimization first.
              </div>
            )}

            {/* Export Buttons */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              {exportFormats.map(({ id, label, icon: Icon, description }) => (
                <div key={id} className="group cursor-pointer" onClick={() => handleExport(id)}>
                  <div className={`glass-panel p-4 text-center hover:glow-cyan transition-all duration-300 group-hover:scale-105 rounded-lg ${optimizedSequence ? 'opacity-100' : 'opacity-50 cursor-not-allowed'}`}>
                    <Icon className={`w-8 h-8 mx-auto mb-2 ${
                      id === 'fasta' ? 'text-green-400' : 
                      id === 'restriction' ? 'text-orange-400' : 
                      'text-cyan-400'
                    }`} />
                    <h3 className="font-semibold text-sm mb-1">{label}</h3>
                    <p className="text-xs text-muted-foreground">{description}</p>
                  </div>
                </div>
              ))}
            </div>

            {/* Export Jobs */}
            {exportJobs.length > 0 && optimizedSequence && (
              <div className="space-y-3 pt-4">
                <h3 className="text-sm font-semibold text-cyan-400">Export Queue</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {exportJobs.map(job => (
                    <div key={job.id} className="glass-panel p-3 space-y-2 bg-gray-700/50 rounded-lg">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <div className={`
                            w-2 h-2 rounded-full
                            ${job.status === "completed" ? "bg-green-400 glow-green" :
                              job.status === "processing" ? "bg-yellow-400 animate-pulse" :
                              job.status === "error" ? "bg-red-400" : "bg-gray-400"}
                          `} />
                          <span className="text-xs font-medium text-white">{job.format}</span>
                        </div>
                        <div className="flex items-center gap-1 text-xs text-muted-foreground">
                          {job.status === "completed" && (
                            <Button onClick={() => downloadFile(job)} className="h-6 px-2 text-green-400 bg-transparent hover:bg-gray-600/50 transition">
                              <Download className="w-3 h-3" />
                            </Button>
                          )}
                          {job.status === "processing" && <Clock className="w-3 h-3 text-yellow-400" />}
                          {job.status === "error" && <AlertCircle className="w-3 h-3 text-red-400" />}
                        </div>
                      </div>

                      <div className="space-y-1">
                        <p className="text-xs text-gray-400 truncate">{job.filename}</p>
                        {job.status === "processing" && (
                          <Progress value={job.progress} className="h-1 bg-gray-600 data-[state=complete]:bg-cyan-400" />
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Status & Notifications Panel */}
        <div className="space-y-4">
          {/* System Status */}
          <div className="glass-panel p-4 space-y-3 animate-fade-in bg-gray-800/60 rounded-xl shadow-2xl border border-gray-700">
            <h3 className="font-heading text-sm font-semibold text-green-400">System Status</h3>
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span>AI Engine</span>
                <div className="flex items-center gap-1">
                  <div className="w-2 h-2 bg-green-400 rounded-full glow-green" />
                  <span className="text-green-400">Online</span>
                </div>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span>Database</span>
                <div className="flex items-center gap-1">
                  <div className="w-2 h-2 bg-green-400 rounded-full glow-green" />
                  <span className="text-green-400">Connected</span>
                </div>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span>Export Service</span>
                <div className="flex items-center gap-1">
                  <div className="w-2 h-2 bg-green-400 rounded-full glow-green" />
                  <span className="text-green-400">Ready</span>
                </div>
              </div>
            </div>
          </div>

          {/* Notifications */}
          <div className="glass-panel p-4 space-y-3 animate-fade-in bg-gray-800/60 rounded-xl shadow-2xl border border-gray-700">
            <h3 className="font-heading text-sm font-semibold text-blue-400">Notifications</h3>
            <div className="space-y-2 max-h-32 overflow-y-auto">
              {notifications.map(notification => (
                <div
                  key={notification.id}
                  className={`
                    p-2 rounded border-l-2 text-xs
                    ${notification.type === "success" ? "border-green-400 bg-green-400/10" :
                      notification.type === "info" ? "border-blue-400 bg-blue-400/10" :
                      "border-yellow-400 bg-yellow-400/10"}
                  `}
                >
                  <p className="mb-1">{notification.message}</p>
                  <span className="text-xs text-gray-400">{notification.time}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

      </div>
    </div>
  );
};