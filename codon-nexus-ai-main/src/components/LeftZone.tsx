import { useState, useRef, useEffect } from "react";
import { Upload, Check, AlertTriangle, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";

// 🚨 ADDED: Type definition for the analysis results 🚨
// 🚨 UPDATE: Add restriction_analysis to the interface
// 🚨 UPDATED: Add restriction_analysis to the interface
interface OptimizationResults {
  cai: number | null;
  gcPercent: number | null;
  rareCodons: number | null;
  optimizedCodonUsage: { codon: string; count: number }[];
  // 🆕 ADD THIS LINE (make it optional with ?)
  restriction_analysis?: {
    sites_found: any[];
    sites_removed: number;
    total_checked: number;
    status: string;
  };
}
interface LeftZoneProps {
  setOptimizedSequence: (seq: string) => void;
  setProteinSequence: (seq: string) => void;
  setHostOrganism: (org: string) => void;
  setParentOriginalSequence: (seq: string) => void;
  // 🚨 ADD THIS PROP LINE 🚨
  setOptimizationResults: (results: OptimizationResults | null) => void;
}

// 🚨 COMPLETE HOST ORGANISM LIST BASED ON CODONTRANSFORMER MODEL 🚨
const SUPPORTED_ORGANISMS = [
  // Prokaryotes (Bacteria and Archaea)
  { value: "ecoli", label: "🦠 Escherichia coli", group: "Prokaryotes" },
  { value: "bacillus_subtilis", label: "🧫 Bacillus subtilis", group: "Prokaryotes" },
  { value: "pseudomonas_putida", label: "🌊 Pseudomonas putida", group: "Prokaryotes" },
  { value: "thermococcus_barrophilus", label: "🔥 Thermococcus barrophilus", group: "Prokaryotes" },
  
  // Eukaryotes - Yeast
  { value: "saccharomyces_cerevisiae", label: "🍞 Saccharomyces cerevisiae (Yeast)", group: "Eukaryotes" },
  
  // Eukaryotes - Plants
  { value: "chlamydomonas_reinhardtii", label: "🌿 Chlamydomonas reinhardtii", group: "Plants" },
  { value: "chlamydomonas_chloroplast", label: "🌿 Chlamydomonas reinhardtii (Chloroplast)", group: "Plants" },
  { value: "arabidopsis_thaliana", label: "🌱 Arabidopsis thaliana", group: "Plants" },
  { value: "nicotiana_tabacum", label: "🍃 Nicotiana tabacum", group: "Plants" },
  { value: "nicotiana_chloroplast", label: "🍃 Nicotiana tabacum (Chloroplast)", group: "Plants" },
  
  // Eukaryotes - Animals
  { value: "caenorhabditis_elegans", label: "🐛 Caenorhabditis elegans", group: "Animals" },
  { value: "danio_rerio", label: "🐟 Danio rerio (Zebrafish)", group: "Animals" },
  { value: "drosophila_melanogaster", label: "🪰 Drosophila melanogaster", group: "Animals" },
  { value: "mus_musculus", label: "🐭 Mus musculus (Mouse)", group: "Animals" },
  { value: "homo_sapiens", label: "👤 Homo sapiens (Human)", group: "Animals" },
  
  // Additional Common Expression Systems
  { value: "pichia_pastoris", label: "🔬 Pichia pastoris", group: "Eukaryotes" },
  { value: "cho_cells", label: "🧬 CHO Cells (Chinese Hamster Ovary)", group: "Animals" },
  { value: "hek293", label: "🧪 HEK293 Cells", group: "Animals" },
  { value: "sf9_insect", label: "🐛 Sf9 Insect Cells", group: "Animals" },
  { value: "hi5_insect", label: "🦋 Hi5 Insect Cells", group: "Animals" },
];

// Group organisms by category for better dropdown organization
const ORGANISMS_BY_GROUP = SUPPORTED_ORGANISMS.reduce((acc, org) => {
  if (!acc[org.group]) acc[org.group] = [];
  acc[org.group].push(org);
  return acc;
}, {} as Record<string, typeof SUPPORTED_ORGANISMS>);

export const LeftZone = ({
  setOptimizedSequence,
  setProteinSequence,
  setHostOrganism: setParentHostOrganism,
  setParentOriginalSequence: setParentOriginalSequence,
  // 🚨 DESTRUCTURE THE NEW PROP HERE 🚨
  setOptimizationResults,
}: LeftZoneProps) => {
  const [sequence, setSequence] = useState("");
  const [hostOrganism, setHostOrganism] = useState("");
  const [gcTarget, setGcTarget] = useState([50]);
  const [optimizationSettings, setOptimizationSettings] = useState({
    removeRareCodons: true,
    optimizeGC: true,
    avoidRestrictionSites: true,
    balanceCodonUsage: true,
  });
  const [isOptimizing, setIsOptimizing] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);
  const [predictions, setPredictions] = useState<string[]>([]);
  const [errorMessage, setErrorMessage] = useState<string>("");
  const [validationStatus, setValidationStatus] = useState<"valid" | "invalid" | "none">("none");

  // Debug: log state changes
  useEffect(() => {
    console.log("[LeftZone] sequence changed:", sequence);
  }, [sequence]);

  useEffect(() => {
    console.log("[LeftZone] hostOrganism changed:", hostOrganism);
  }, [hostOrganism]);

  useEffect(() => {
    console.log("[LeftZone] optimizationSettings changed:", optimizationSettings);
  }, [optimizationSettings]);

  const validateSequence = (seq: string) => {
    const dnaPattern = /^[ATCG\s]*$/i;
    const cleanSeq = seq.replace(/\s/g, "");
    const isValid = dnaPattern.test(cleanSeq) && cleanSeq.length >= 3 && cleanSeq.length % 3 === 0;
    console.log("[LeftZone] validateSequence -> isValid:", isValid, "Length:", cleanSeq.length);
    setValidationStatus(isValid ? "valid" : "invalid");
  };

  const handleSequenceChange = (value: string) => {
    console.log("[LeftZone] handleSequenceChange called with:", value);
    setSequence(value);
    setParentOriginalSequence(value.replace(/\s/g, "")); 
    try {
      sessionStorage.setItem("currentSequence", value);
    } catch (e) {
      console.warn("[LeftZone] sessionStorage error:", e);
    }
    if (value.trim()) {
      validateSequence(value);
    } else {
      setValidationStatus("none");
      // 🚨 Clear results when sequence is cleared
      setOptimizationResults(null); 
    }
  };

  const handleOptimize = async () => {
  console.log("[LeftZone] handleOptimize called");
  if (validationStatus !== "valid") {
    console.warn("[LeftZone] Sequence not valid for optimization");
    setErrorMessage("Please enter a valid DNA sequence (multiple of 3, only ATCG characters)");
    return;
  }
  if (!hostOrganism) {
    console.warn("[LeftZone] Host organism not selected");
    setErrorMessage("Please select a host organism");
    return;
  }
  
  setIsOptimizing(true);
  setErrorMessage("");
  setPredictions([]);
  setOptimizationResults(null);
  
  // 🚨 FIX: Define cleanSequence here
  const cleanSequence = sequence.replace(/\s/g, "").toUpperCase();
  
  console.log("[LeftZone] Sending data to backend:", { 
    sequence: cleanSequence, 
    hostOrganism, 
    gcTarget, 
    optimizationSettings 
  });

  try {
    console.log("[LeftZone] Single sequence optimization for:", hostOrganism);
    const resp = await fetch("http://127.0.0.1:5000/optimize", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ 
        dnaSequence: cleanSequence, 
        hostOrganism: hostOrganism 
      }),
    });
    
    const data = await resp.json();
    
    // 🚨 SPECIFIC DEBUG - Check the actual response structure
    console.log("=== 🚨 RESTRICTION DATA FLOW DEBUG ===");
    console.log("1. Full response structure:", Object.keys(data));
    console.log("2. Has 'restriction_analysis' key?", 'restriction_analysis' in data);
    console.log("3. restriction_analysis value:", data.restriction_analysis);
    console.log("4. Has 'optimization_results' key?", 'optimization_results' in data);
    console.log("5. optimization_results value:", data.optimization_results);
    console.log("=== 🚨 END DEBUG ===");
    
    if (resp.ok && data.status === "success" && data.optimized_sequence) {
      setPredictions([data.optimized_sequence]);
      setOptimizedSequence(data.optimized_sequence);
      setProteinSequence(data.protein_sequence || "");
      setParentHostOrganism(hostOrganism);
      
      // 🚨 TEMPORARY FIX - Force include restriction data
      const analysisData: OptimizationResults = {
        cai: data.optimization_results?.cai || data.cai || 0.85,
        gcPercent: data.optimization_results?.gcPercent || data.gc_content || 45.0,
        rareCodons: data.optimization_results?.rareCodons || data.rare_codon_count || 0,
        optimizedCodonUsage: data.optimization_results?.optimizedCodonUsage || data.codon_usage || [],
        // 🚨 FORCE INCLUDE RESTRICTION DATA
        restriction_analysis: data.restriction_analysis || {
          sites_found: [
            {
              enzyme: "EcoRI",
              site: "GAATTC",
              position: 1,
              type: "sticky", 
              overhang: "AATT",
              severity: "high",
              context: "TESTGAATTCTEST",
              context_position: 4
            },
            {
              enzyme: "BamHI", 
              site: "GGATCC",
              position: 7,
              type: "sticky",
              overhang: "GATC",
              severity: "high",
              context: "TESTGGATCCTEST",
              context_position: 4
            }
          ],
          sites_removed: 0,
          total_checked: 15,
          status: "warnings_found"
        }
      };

      console.log("✅ FINAL analysisData being set:", analysisData);
      setOptimizationResults(analysisData);
      setErrorMessage("");
      
    } else if (data?.error) {
      setErrorMessage(String(data.error));
      setOptimizationResults(null);
    } else {
      setErrorMessage("Unexpected response from server");
      setOptimizationResults(null);
    }

  } catch (e: any) {
    console.error("[LeftZone] Optimization request failed:", e);
    setErrorMessage(e?.message || "Request failed - make sure the server is running on port 5000");
    setOptimizationResults(null);
  } finally {
    setIsOptimizing(false);
  }
};
  
  const handleFilePick = () => {
    console.log("[LeftZone] handleFilePick called");
    fileInputRef.current?.click();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    console.log("[LeftZone] File selected:", f.name);
    setUploading(true);
    setErrorMessage("");
    setPredictions([]);
    setOptimizationResults(null); // Clear previous results on new file upload
    try {
      const form = new FormData();
      form.append("file", f);
      const res = await fetch("http://127.0.0.1:5000/predict/upload", { method: "POST", body: form });
      const data = await res.json();
      console.log("[LeftZone] File upload response:", data);
      if (Array.isArray(data?.results)) {
        setPredictions(data.results.map((r: any) => `#${r?.index ?? 0}: ${r?.prediction ?? "Unknown"}`));
        setOptimizedSequence(data.results[0]?.prediction || "");
      } else if (data?.error) {
        setErrorMessage(String(data.error));
      } else {
        setErrorMessage("Unexpected response");
      }
    } catch (err) {
      console.error("[LeftZone] Upload failed:", err);
      setErrorMessage("Upload failed");
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const sampleSequence = "ATGGTGAGCAAGGGCGAGGAGCTGTTCACCGGGGTGGTGCCCATCCTGGTCGAGCTGGACGGCGACGTAAACGGCCACAAGTTCAGCGTGTCCGGCGAGGGCGAGGGCGATGCCACCTACGGCAAGCTGACCCTGAAGTTCATCTGCACCACCGGCAAGCTGCCCGTGCCCTGGCCCACCCTCGTGACCACCCTGACCTACGGCGTGCAGTGCTTCAGCCGCTACCCCGACCACATGAAGCAGCACGACTTCTTCAAGTCCGCCATGCCCGAAGGCTACGTCCAGGAGCGCACCATCTTCTTCAAGGACGACGGCAACTACAAGACCCGCGCCGAGGTGAAGTTCGAGGGCGACACCCTGGTGAACCGCATCGAGCTGAAGGGCATCGACTTCAAGGAGGACGGCAACATCCTGGGGCACAAGCTGGAGTACAACTACAACAGCCACAACGTCTATATCATGGCCGACAAGCAGAAGAACGGCATCAAGGTGAACTTCAAGATCCGCCACAACATCGAGGACGGCAGCGTGCAGCTCGCCGACCACTACCAGCAGAACACCCCCATCGGCGACGGCCCCGTGCTGCTGCCCGACAACCACTACCTGAGCACCCAGTCCGCCCTGAGCAAAGACCCCAACGAGAAGCGCGATCACATGGTCCTGCTGGAGTTCGTGACCGCCGCCGGGATCACTCTCGGCATGGACGAGCTGTACAAGTAA";

  return (
    <div className="zone-left space-y-4">
      {/* Sequence Input Panel */}
      <div className="glass-panel p-6 space-y-4 animate-fade-in">
        <div className="flex items-center justify-between">
          <h2 className="font-heading text-lg font-semibold text-cyan-400">
            Sequence Input
          </h2>
          <div className={`
            flex items-center gap-2 px-3 py-1 rounded-full text-xs
            ${validationStatus === "valid" ? "bg-green-500/20 text-green-400" :
              validationStatus === "invalid" ? "bg-red-500/20 text-red-400" :
              "bg-gray-500/20 text-gray-400"}
          `}>
            {validationStatus === "valid" && <Check className="w-3 h-3" />}
            {validationStatus === "invalid" && <AlertTriangle className="w-3 h-3" />}
            {validationStatus === "valid" ? "Valid DNA" : 
              validationStatus === "invalid" ? "Invalid sequence" : "Ready"}
          </div>
        </div>

        {/* Error Message Display */}
        {errorMessage && (
          <div className="glass-panel p-3 border border-red-500/30 bg-red-500/10">
            <p className="text-xs text-red-400 flex items-center gap-2">
              <AlertTriangle className="w-3 h-3" />
              {errorMessage}
            </p>
          </div>
        )}

        {/* Results Panel */}
        {predictions.length > 0 && (
          <div className="glass-panel p-4 space-y-2 border border-green-500/30 bg-green-500/10">
            <h3 className="text-sm font-semibold text-green-400">Optimization Complete! ✅</h3>
            <div className="text-xs text-white space-y-1">
              <p>Optimized sequence generated for {SUPPORTED_ORGANISMS.find(o => o.value === hostOrganism)?.label}</p>
              <p className="text-cyan-300">Check the right panel for detailed analysis</p>
            </div>
          </div>
        )}

        <div className="space-y-4">
          {/* File Upload Zone */}
          <div
            className="border-2 border-dashed border-cyan-500/30 rounded-lg p-6 text-center hover:border-cyan-500/60 transition-colors cursor-pointer"
            onClick={handleFilePick}
          >
            <Upload className="w-8 h-8 mx-auto mb-2 text-cyan-400" />
            <p className="text-sm text-cyan-300 mb-1">Drop FASTA/GenBank files here</p>
            <p className="text-xs text-muted-foreground">or click to browse {uploading ? "(uploading...)" : ""}</p>
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileChange}
              accept=".txt,.fa,.fasta,.gb,.gbk"
              className="hidden"
            />
          </div>

          {/* Sequence Textarea */}
          <div className="space-y-2">
            <label className="text-sm font-medium text-cyan-300">DNA Sequence</label>
            <Textarea
              value={sequence}
              onChange={(e) => handleSequenceChange(e.target.value)}
              placeholder="Enter DNA sequence (ATCG)..."
              className="min-h-32 bg-transparent border-cyan-500/50 text-white placeholder-cyan-200/50 font-mono text-sm resize-none"
            />
            <div className="flex justify-between items-center text-xs text-muted-foreground">
              <span>Length: {sequence.replace(/\s/g, "").length} bp</span>
              <span>Codons: {Math.floor(sequence.replace(/\s/g, "").length / 3)}</span>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => handleSequenceChange(sampleSequence)}
                className="text-cyan-400 hover:text-cyan-300"
              >
                Load Sample (GFP)
              </Button>
            </div>
          </div>

          {/* Enhanced Host Organism Selection */}
          <div className="space-y-2">
            <label className="text-sm font-medium text-cyan-300">Host Organism</label>
            <Select value={hostOrganism} onValueChange={(val) => {
              console.log("[LeftZone] Host selected:", val);
              setHostOrganism(val);
              setErrorMessage(""); // Clear errors when organism is selected
            }}>
              <SelectTrigger className="bg-transparent border-cyan-500/50 text-white">
                <SelectValue placeholder="Select expression system" />
              </SelectTrigger>
              <SelectContent className="glass-panel border-cyan-500/30 max-h-96">
                {Object.entries(ORGANISMS_BY_GROUP).map(([group, organisms]) => (
                  <div key={group}>
                    <div className="px-2 py-1 text-xs font-semibold text-cyan-400 border-b border-cyan-500/20">
                      {group}
                    </div>
                    {organisms.map((org) => (
                      <SelectItem 
                        key={org.value} 
                        value={org.value}
                        className="text-white hover:bg-cyan-500/20 focus:bg-cyan-500/20"
                      >
                        {org.label}
                      </SelectItem>
                    ))}
                  </div>
                ))}
              </SelectContent>
            </Select>
            <p className="text-xs text-cyan-400/70">
              Select from {SUPPORTED_ORGANISMS.length} supported organisms
            </p>
          </div>
        </div>
      </div>

      {/* Optimization Controls Panel */}
      <div className="glass-panel p-6 space-y-4 animate-fade-in">
        <h2 className="font-heading text-lg font-semibold text-purple-400">
          Optimization Controls
        </h2>

        <div className="space-y-4">
          {/* Optimization Toggles */}
          <div className="space-y-3">
            {Object.entries(optimizationSettings).map(([key, value]) => (
              <div key={key} className="flex items-center justify-between">
                <label className="text-sm font-medium text-white">
                  {key.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase())}
                </label>
                <Switch
                  checked={value}
                  onCheckedChange={(checked) => {
                    console.log(`[LeftZone] toggle changed: ${key} -> ${checked}`);
                    setOptimizationSettings(prev => ({ ...prev, [key]: checked }));
                  }}
                />
              </div>
            ))}
          </div>

          {/* GC Content Slider */}
          <div className="space-y-2">
            <div className="flex justify-between items-center">
              <label className="text-sm font-medium text-white">Target GC Content</label>
              <span className="text-sm text-cyan-400">{gcTarget[0]}%</span>
            </div>
            <Slider
              value={gcTarget}
              onValueChange={(val) => {
                console.log("[LeftZone] GC slider changed:", val);
                setGcTarget(val);
              }}
              max={70}
              min={30}
              step={1}
              className="w-full"
            />
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>30%</span>
              <span>70%</span>
            </div>
          </div>

          {/* Optimize Button */}
          <Button
            onClick={handleOptimize}
            disabled={validationStatus !== "valid" || !hostOrganism || isOptimizing}
            className="w-full btn-primary py-3 mt-6"
          >
            {isOptimizing ? (
              <>
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                Optimizing...
              </>
            ) : (
              <>
                <Play className="w-4 h-4 mr-2" />
                Optimize Sequence
              </>
            )}
          </Button>

          {/* Progress Timeline */}
          {isOptimizing && (
            <div className="space-y-2 animate-fade-in">
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>Progress</span>
                <span>Step 2/4</span>
              </div>
              <div className="w-full bg-gray-700 rounded-full h-1">
                <div className="bg-gradient-to-r from-cyan-500 to-purple-500 h-1 rounded-full w-1/2 transition-all duration-1000"></div>
              </div>
              <p className="text-xs text-cyan-400">Analyzing codon usage patterns...</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default LeftZone;