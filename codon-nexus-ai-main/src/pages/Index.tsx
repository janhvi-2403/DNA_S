import { useState } from "react";
import { ParticleBackground } from "@/components/ParticleBackground";
import { TopZone } from "@/components/TopZone";
import { LeftZone } from "@/components/LeftZone";
import { AIOrb } from "@/components/AIOrb";
import { RightZone } from "@/components/RightZone";
import { BottomZone } from "@/components/BottomZone";

// 🚨 UPDATED: Enhanced interface to include restriction analysis
interface OptimizationResults {
  cai: number | null;
  gcPercent: number | null;
  rareCodons: number | null;
  optimizedCodonUsage: { codon: string; count: number }[];
  // 🆕 ADD RESTRICTION ANALYSIS (make it optional with ?)
  restriction_analysis?: {
    sites_found: any[];
    sites_removed: number;
    total_checked: number;
    status: string;
  };
}

const Index = () => {
  // State to store optimized data from LeftZone
  const [optimizedSequence, setOptimizedSequence] = useState("");
  const [proteinSequence, setProteinSequence] = useState("");
  const [hostOrganism, setHostOrganism] = useState("");
  const [originalSequence, setOriginalSequence] = useState(""); 
  
  // 🚨 NEW STATE FOR ALL ANALYSIS METRICS INCLUDING CHART DATA 🚨
  const [optimizationResults, setOptimizationResults] = useState<
    OptimizationResults | null
  >(null);

  console.log("[Index] Current state:");
  console.log("optimizedSequence:", optimizedSequence);
  console.log("proteinSequence:", proteinSequence);
  console.log("hostOrganism:", hostOrganism);
  console.log("optimizationResults:", optimizationResults);

  return (
    <div className="min-h-screen relative">
      <ParticleBackground />

      <div className="zone-container">
        <TopZone />

        {/* Pass setter functions to LeftZone so it can update parent state */}
        <LeftZone
          setOptimizedSequence={(seq) => {
            console.log("[Index] LeftZone updated optimizedSequence:", seq);
            setOptimizedSequence(seq);
          }}
          setProteinSequence={(seq) => {
            console.log("[Index] LeftZone updated proteinSequence:", seq);
            setProteinSequence(seq);
          }}
          setHostOrganism={(org) => {
            console.log("[Index] LeftZone updated hostOrganism:", org);
            setHostOrganism(org);
          }}
          setParentOriginalSequence={(seq) => { 
            console.log("[Index] LeftZone updated originalSequence:", seq);
            setOriginalSequence(seq);
          }}
          // 🚨 NEW PROP: Pass the setter for the full analysis results 🚨
          setOptimizationResults={(results: OptimizationResults) => {
            console.log("[Index] LeftZone updated optimizationResults:", results);
            setOptimizationResults(results);
          }}
        />

        <AIOrb />
          
        {/* Pass the sequences AND the new results state to RightZone */}
        <RightZone 
          originalSequence={originalSequence}
          optimizedSequence={optimizedSequence}
          // 🚨 PASS THE FULL RESULTS OBJECT TO RIGHTZONE 🚨
          optimizationResults={optimizationResults}
        />

        {/* 🆕 UPDATED: Pass ALL data to BottomZone for comprehensive reports */}
        <BottomZone
          optimizedSequence={optimizedSequence}
          proteinSequence={proteinSequence}
          hostOrganism={hostOrganism}
          originalSequence={originalSequence}
          optimizationData={optimizationResults}
          restrictionAnalysis={optimizationResults?.restriction_analysis}
        />
      </div>
    </div>
  );
};
export default Index;