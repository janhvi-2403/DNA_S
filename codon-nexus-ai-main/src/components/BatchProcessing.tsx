import React, { useState } from "react";
import { Upload, Play, Download, X, Check, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

interface BatchSequence {
  id: string;
  name: string;
  sequence: string;
  status: 'pending' | 'processing' | 'completed' | 'error';
  result?: any;
  error?: string;
}

interface BatchProcessingProps {
  hostOrganism: string;
  onBatchComplete?: (results: any) => void;
}

export const BatchProcessing: React.FC<BatchProcessingProps> = ({
  hostOrganism,
  onBatchComplete
}) => {
  const [sequences, setSequences] = useState<BatchSequence[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [batchResults, setBatchResults] = useState<any>(null);

  const parseSequences = (text: string) => {
    const newSequences: BatchSequence[] = [];
    const lines = text.split('\n');
    let currentName = '';
    let currentSequence = '';

    lines.forEach(line => {
      line = line.trim();
      
      if (line.startsWith('>')) {
        // Save previous sequence
        if (currentName && currentSequence) {
          newSequences.push({
            id: Date.now().toString() + Math.random(),
            name: currentName,
            sequence: currentSequence,
            status: 'pending'
          });
        }
        // Start new sequence
        currentName = line.substring(1).trim();
        currentSequence = '';
      } else if (line && !line.startsWith(';')) {
        // Add to current sequence (ignore comment lines)
        currentSequence += line.toUpperCase().replace(/\s/g, '');
      }
    });

    // Add the last sequence
    if (currentName && currentSequence) {
      newSequences.push({
        id: Date.now().toString() + Math.random(),
        name: currentName,
        sequence: currentSequence,
        status: 'pending'
      });
    }

    setSequences(prev => [...prev, ...newSequences]);
  };

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      const content = e.target?.result as string;
      parseSequences(content);
    };
    reader.readAsText(file);
  };

  const handleOptimizeBatch = async () => {
    if (sequences.length === 0) return;

    setIsProcessing(true);
    setBatchResults(null);

    try {
      const response = await fetch('http://127.0.0.1:5000/optimize/batch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sequences: sequences.map(seq => ({
            name: seq.name,
            sequence: seq.sequence
          })),
          hostOrganism: hostOrganism
        })
      });

      const data = await response.json();

      if (response.ok) {
        setBatchResults(data);
        onBatchComplete?.(data);
        
        // Update sequence statuses
        setSequences(prev => prev.map((seq, index) => ({
          ...seq,
          status: data.results[index]?.status === 'success' ? 'completed' : 'error',
          result: data.results[index],
          error: data.results[index]?.error
        })));
      } else {
        throw new Error(data.error || 'Batch optimization failed');
      }
    } catch (error) {
      console.error('Batch optimization error:', error);
      alert(`Batch optimization failed: ${error.message}`);
    } finally {
      setIsProcessing(false);
    }
  };

  const removeSequence = (id: string) => {
    setSequences(prev => prev.filter(seq => seq.id !== id));
  };

  const downloadBatchReport = async () => {
    if (!batchResults) return;

    try {
      const response = await fetch('http://127.0.0.1:5000/download/batch_report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ batchResults })
      });

      if (response.ok) {
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'batch_optimization_report.txt';
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
      }
    } catch (error) {
      console.error('Batch report download failed:', error);
    }
  };

  return (
    <div className="space-y-6">
      {/* Upload Section */}
      <div className="glass-panel p-6">
        <h3 className="font-heading text-lg font-semibold text-cyan-400 mb-4">
          📁 Batch Sequence Upload
        </h3>
        
        <div className="space-y-4">
          <div className="border-2 border-dashed border-cyan-500/30 rounded-lg p-6 text-center">
            <Upload className="w-8 h-8 mx-auto mb-2 text-cyan-400" />
            <p className="text-sm text-cyan-300 mb-1">Upload FASTA file with multiple sequences</p>
            <p className="text-xs text-muted-foreground mb-3">
              or paste FASTA format in the text area below
            </p>
            <input
              type="file"
              accept=".fasta,.fa,.txt"
              onChange={handleFileUpload}
              className="hidden"
              id="batch-upload"
            />
            <Button
              onClick={() => document.getElementById('batch-upload')?.click()}
              className="bg-cyan-500 hover:bg-cyan-600"
            >
              Choose File
            </Button>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-cyan-300">Or paste FASTA sequences:</label>
            <Textarea
              placeholder={">Gene_1\nATGGTGAGCAAGGGCGAGGAGCTGTTC...\n>Gene_2\nATGGTGAGCGAATTCGGATCC..."}
              className="min-h-32 font-mono text-sm"
              onChange={(e) => parseSequences(e.target.value)}
            />
          </div>
        </div>
      </div>

      {/* Sequence List */}
      {sequences.length > 0 && (
        <div className="glass-panel p-6">
          <div className="flex justify-between items-center mb-4">
            <h3 className="font-heading text-lg font-semibold text-green-400">
              Sequences ({sequences.length})
            </h3>
            <Button
              onClick={handleOptimizeBatch}
              disabled={isProcessing}
              className="bg-green-500 hover:bg-green-600"
            >
              {isProcessing ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                  Processing...
                </>
              ) : (
                <>
                  <Play className="w-4 h-4 mr-2" />
                  Optimize All
                </>
              )}
            </Button>
          </div>

          <div className="space-y-2 max-h-64 overflow-y-auto">
            {sequences.map(sequence => (
              <div key={sequence.id} className="flex items-center justify-between p-3 bg-gray-700/50 rounded-lg">
                <div className="flex items-center gap-3">
                  <div className={`
                    w-2 h-2 rounded-full
                    ${sequence.status === 'completed' ? 'bg-green-400 glow-green' :
                      sequence.status === 'processing' ? 'bg-yellow-400 animate-pulse' :
                      sequence.status === 'error' ? 'bg-red-400' : 'bg-gray-400'}
                  `} />
                  <div>
                    <p className="text-sm font-medium text-white">{sequence.name}</p>
                    <p className="text-xs text-gray-400">{sequence.sequence.length} bp</p>
                  </div>
                </div>
                
                <div className="flex items-center gap-2">
                  {sequence.status === 'completed' && (
                    <Check className="w-4 h-4 text-green-400" />
                  )}
                  {sequence.status === 'error' && (
                    <AlertCircle className="w-4 h-4 text-red-400" />
                  )}
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => removeSequence(sequence.id)}
                    className="text-red-400 hover:text-red-300"
                  >
                    <X className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Batch Results */}
      {batchResults && (
        <div className="glass-panel p-6">
          <div className="flex justify-between items-center mb-4">
            <h3 className="font-heading text-lg font-semibold text-yellow-400">
              📊 Batch Results
            </h3>
            <Button
              onClick={downloadBatchReport}
              className="bg-yellow-500 hover:bg-yellow-600"
            >
              <Download className="w-4 h-4 mr-2" />
              Download Report
            </Button>
          </div>

          <div className="grid grid-cols-3 gap-4 mb-4">
            <div className="text-center p-4 bg-green-500/20 rounded-lg">
              <div className="text-2xl font-bold text-green-400">{batchResults.summary.successful}</div>
              <div className="text-xs text-green-300">Successful</div>
            </div>
            <div className="text-center p-4 bg-red-500/20 rounded-lg">
              <div className="text-2xl font-bold text-red-400">{batchResults.summary.failed}</div>
              <div className="text-xs text-red-300">Failed</div>
            </div>
            <div className="text-center p-4 bg-blue-500/20 rounded-lg">
              <div className="text-2xl font-bold text-blue-400">{batchResults.summary.total}</div>
              <div className="text-xs text-blue-300">Total</div>
            </div>
          </div>

          {/* Detailed results can be expanded here */}
        </div>
      )}
    </div>
  );
};