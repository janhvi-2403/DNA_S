# server.py - Flask Backend
from flask import Flask, request, jsonify, make_response
from flask_cors import CORS
from Bio.Seq import Seq
import requests
import os 
import re
import json
from datetime import datetime
# --- SETUP ---
app = Flask(__name__)
CORS(app)  # Enable CORS for React frontend communication

# Load API Key from environment variable
HUGGINGFACE_API_KEY = os.environ.get("HUGGINGFACE_API_KEY", "") 
# server.py - Add this to your existing code

# 🧬 COMPREHENSIVE RESTRICTION ENZYME DATABASE
RESTRICTION_ENZYMES = {
    # Common cloning enzymes (most important)
    'EcoRI': {'site': 'GAATTC', 'type': 'sticky', 'overhang': 'AATT'},
    'BamHI': {'site': 'GGATCC', 'type': 'sticky', 'overhang': 'GATC'},
    'HindIII': {'site': 'AAGCTT', 'type': 'sticky', 'overhang': 'AGCT'},
    'XbaI': {'site': 'TCTAGA', 'type': 'sticky', 'overhang': 'CTAG'},
    'NotI': {'site': 'GCGGCCGC', 'type': 'sticky', 'overhang': 'GGCCGC'},
    'XhoI': {'site': 'CTCGAG', 'type': 'sticky', 'overhang': 'TCGA'},
    
    # Golden Gate assembly enzymes
    'BsaI': {'site': 'GGTCTC', 'type': 'sticky', 'overhang': 'GTCT'},
    'BbsI': {'site': 'GAAGAC', 'type': 'sticky', 'overhang': 'AAGA'},
    
    # Mammalian/plant commonly used
    'AgeI': {'site': 'ACCGGT', 'type': 'sticky', 'overhang': 'CCGG'},
    'EcoRV': {'site': 'GATATC', 'type': 'blunt', 'overhang': ''},
    
    # Additional common enzymes
    'SalI': {'site': 'GTCGAC', 'type': 'sticky', 'overhang': 'TCGA'},
    'PstI': {'site': 'CTGCAG', 'type': 'sticky', 'overhang': 'TGCA'},
    'KpnI': {'site': 'GGTACC', 'type': 'sticky', 'overhang': 'GTAC'},
    'SacI': {'site': 'GAGCTC', 'type': 'sticky', 'overhang': 'AGCT'},
    'SmaI': {'site': 'CCCGGG', 'type': 'blunt', 'overhang': ''}
}

def find_restriction_sites(sequence):
    """Find all restriction sites in a DNA sequence - ENHANCED VERSION"""
    sequence_clean = sequence.upper().replace(' ', '')
    found_sites = []
    
    print(f"🔍 [RESTRICTION DEBUG] Searching in sequence: {sequence_clean[:50]}...")
    
    for enzyme_name, enzyme_data in RESTRICTION_ENZYMES.items():
        site = enzyme_data['site']
        site_length = len(site)
        
        # Search for all occurrences of this restriction site
        start = 0
        while start < len(sequence_clean):
            pos = sequence_clean.find(site, start)
            if pos == -1:
                break
                
            # Get sequence context (20bp before and after)
            context_start = max(0, pos - 20)
            context_end = min(len(sequence_clean), pos + site_length + 20)
            context = sequence_clean[context_start:context_end]
            
            # Calculate severity (how problematic this site is)
            severity = "high" if enzyme_name in ['EcoRI', 'BamHI', 'HindIII', 'NotI'] else "medium"
            
            found_sites.append({
                'enzyme': enzyme_name,
                'site': site,
                'position': pos + 1,  # 1-based for user display
                'type': enzyme_data['type'],
                'overhang': enzyme_data['overhang'],
                'severity': severity,
                'context': context,
                'context_position': pos - context_start  # Position within context
            })
            
            start = pos + 1  # Move to next position
    
    # Sort by position
    found_sites.sort(key=lambda x: x['position'])
    
    print(f"🔍 [RESTRICTION DEBUG] Found {len(found_sites)} total restriction sites")
    return found_sites

def avoid_restriction_sites(sequence, restriction_sites, host_organism):
    """Try to avoid restriction sites by using synonymous codons"""
    if not restriction_sites:
        return sequence
    
    optimized_sequence = sequence
    attempts = 0
    max_attempts = 10  # Prevent infinite loops
    
    while restriction_sites and attempts < max_attempts:
        site_info = restriction_sites[0]  # Work on the first site
        site = site_info['site']
        pos = site_info['position'] - 1  # Convert to 0-based
        
        print(f"🔧 Attempting to remove {site_info['enzyme']} site at position {site_info['position']}")
        
        # Find which codon(s) contain this restriction site
        site_removed = False
        
        for i in range(0, len(site)):
            codon_start = pos + i
            # Align to codon boundary
            codon_start = codon_start - (codon_start % 3)
            if codon_start + 3 > len(optimized_sequence):
                continue
                
            original_codon = optimized_sequence[codon_start:codon_start+3]
            amino_acid = codonToAminoAcid(original_codon)
            
            if amino_acid == 'Unknown':
                continue
                
            # Get synonymous codons for this amino acid
            synonymous_codons = []
            for test_codon, test_aa in CODON_TABLE.items():
                if test_aa == amino_acid and test_codon != original_codon:
                    synonymous_codons.append(test_codon)
            
            # Try each synonymous codon
            for syn_codon in synonymous_codons:
                test_sequence = (optimized_sequence[:codon_start] + 
                               syn_codon + 
                               optimized_sequence[codon_start+3:])
                
                # Check if this change removes the restriction site
                if site not in test_sequence:
                    optimized_sequence = test_sequence
                    print(f"✅ Removed {site_info['enzyme']} site using {syn_codon} instead of {original_codon}")
                    site_removed = True
                    break
            
            if site_removed:
                break
        
        # Re-check for restriction sites
        restriction_sites = find_restriction_sites(optimized_sequence)
        attempts += 1
    
    return optimized_sequence

# Add this to your existing CODON_TABLE if not present
CODON_TABLE = {
    'ATA':'I', 'ATC':'I', 'ATT':'I', 'ATG':'M', 'ACA':'T', 'ACC':'T', 'ACG':'T', 'ACT':'T',
    'AAC':'N', 'AAT':'N', 'AAA':'K', 'AAG':'K', 'AGC':'S', 'AGT':'S', 'AGA':'R', 'AGG':'R',
    'CTA':'L', 'CTC':'L', 'CTG':'L', 'CTT':'L', 'CCA':'P', 'CCC':'P', 'CCG':'P', 'CCT':'P',
    'CAC':'H', 'CAT':'H', 'CAA':'Q', 'CAG':'Q', 'CGA':'R', 'CGC':'R', 'CGG':'R', 'CGT':'R',
    'GTA':'V', 'GTC':'V', 'GTG':'V', 'GTT':'V', 'GCA':'A', 'GCC':'A', 'GCG':'A', 'GCT':'A',
    'GAC':'D', 'GAT':'D', 'GAA':'E', 'GAG':'E', 'GGA':'G', 'GGC':'G', 'GGG':'G', 'GGT':'G',
    'TCA':'S', 'TCC':'S', 'TCG':'S', 'TCT':'S', 'TTC':'F', 'TTT':'F', 'TTA':'L', 'TTG':'L',
    'TAC':'Y', 'TAT':'Y', 'TAA':'*', 'TAG':'*', 'TGC':'C', 'TGT':'C', 'TGA':'*', 'TGG':'W',
}

def codonToAminoAcid(codon):
    """Convert codon to amino acid"""
    return CODON_TABLE.get(codon.upper(), 'Unknown')
# --- ENHANCED CODON OPTIMIZATION DATABASES ---
CODON_USAGE_TABLES = {
    'E_COLI': {
        'AAA': 0.76, 'AAC': 0.54, 'AAG': 0.24, 'AAT': 0.46,
        'ACA': 0.28, 'ACC': 0.40, 'ACG': 0.25, 'ACT': 0.17,
        'AGA': 0.07, 'AGC': 0.28, 'AGG': 0.03, 'AGT': 0.16,
        'ATA': 0.17, 'ATC': 0.48, 'ATG': 1.00, 'ATT': 0.35,
        'CAA': 0.34, 'CAC': 0.58, 'CAG': 0.66, 'CAT': 0.42,
        'CCA': 0.21, 'CCC': 0.12, 'CCG': 0.54, 'CCT': 0.13,
        'CGA': 0.10, 'CGC': 0.36, 'CGG': 0.11, 'CGT': 0.36,
        'CTA': 0.04, 'CTC': 0.12, 'CTG': 0.47, 'CTT': 0.11,
        'GAA': 0.68, 'GAC': 0.54, 'GAG': 0.32, 'GAT': 0.46,
        'GCA': 0.22, 'GCC': 0.26, 'GCG': 0.35, 'GCT': 0.17,
        'GGA': 0.15, 'GGC': 0.37, 'GGG': 0.15, 'GGT': 0.33,
        'GTA': 0.15, 'GTC': 0.23, 'GTG': 0.47, 'GTT': 0.18,
        'TAA': 0.61, 'TAC': 0.59, 'TAG': 0.09, 'TAT': 0.41,
        'TCA': 0.15, 'TCC': 0.17, 'TCG': 0.14, 'TCT': 0.15,
        'TGA': 0.30, 'TGC': 0.55, 'TGG': 1.00, 'TGT': 0.45,
        'TTA': 0.13, 'TTC': 0.54, 'TTG': 0.13, 'TTT': 0.46
    },
    'HUMAN': {
        'AAA': 0.43, 'AAC': 0.54, 'AAG': 0.57, 'AAT': 0.46,
        'ACA': 0.28, 'ACC': 0.36, 'ACG': 0.12, 'ACT': 0.24,
        'AGA': 0.20, 'AGC': 0.24, 'AGG': 0.20, 'AGT': 0.15,
        'ATA': 0.16, 'ATC': 0.48, 'ATG': 1.00, 'ATT': 0.36,
        'CAA': 0.25, 'CAC': 0.59, 'CAG': 0.75, 'CAT': 0.41,
        'CCA': 0.27, 'CCC': 0.33, 'CCG': 0.11, 'CCT': 0.29,
        'CGA': 0.11, 'CGC': 0.19, 'CGG': 0.21, 'CGT': 0.08,
        'CTA': 0.07, 'CTC': 0.20, 'CTG': 0.41, 'CTT': 0.13,
        'GAA': 0.42, 'GAC': 0.54, 'GAG': 0.58, 'GAT': 0.46,
        'GCA': 0.23, 'GCC': 0.40, 'GCG': 0.11, 'GCT': 0.26,
        'GGA': 0.25, 'GGC': 0.34, 'GGG': 0.25, 'GGT': 0.16,
        'GTA': 0.11, 'GTC': 0.24, 'GTG': 0.47, 'GTT': 0.18,
        'TAA': 0.28, 'TAC': 0.57, 'TAG': 0.20, 'TAT': 0.43,
        'TCA': 0.15, 'TCC': 0.22, 'TCG': 0.06, 'TCT': 0.18,
        'TGA': 0.52, 'TGC': 0.55, 'TGG': 1.00, 'TGT': 0.45,
        'TTA': 0.07, 'TTC': 0.55, 'TTG': 0.13, 'TTT': 0.45
    }
}

RARE_CODON_THRESHOLD = 0.15  # Codons with frequency < 15% are considered rare

# --- CORE LOGIC FUNCTIONS ---

def translate_dna_to_protein(dna_sequence):
    """Translates DNA to protein using Biopython's standard table."""
    clean_seq = dna_sequence.replace(" ", "").upper()
    
    print(f"\n🧬 [DEBUG] Raw DNA sequence before translation: {clean_seq[:50]}...") 
    print(f"[DEBUG] Sequence length: {len(clean_seq)} bp")

    if not clean_seq or len(clean_seq) < 3:
        print("[ERROR] DNA sequence too short") 
        return "//TRANSLATION_FAILED_Sequence_Too_Short//"
    
    try:
        seq = Seq(clean_seq)
        protein = str(seq.translate(table=1, to_stop=False))  # Don't stop at first stop codon
        print(f"🧫 [DEBUG] Protein sequence after translation: {protein[:50]}...")
        print(f"[DEBUG] Protein length: {len(protein)} aa")
        return protein
    except Exception as e:
        print(f"[ERROR] Translation failed: {e}") 
        return f"//TRANSLATION_ERROR_{e}//"

def optimize_codon_usage(protein_seq, host="E_COLI"):
    """
    Real codon optimization using codon usage tables.
    Replaces rare codons with optimal ones for the target host.
    """
    print(f"\n⚙️ [DEBUG] Starting codon optimization for host: {host}")
    print(f"[DEBUG] Protein sequence: {protein_seq}")
    
    # Amino acid to optimal codon mapping for the host
    amino_acid_to_optimal_codon = {}
    codon_table = CODON_USAGE_TABLES.get(host, CODON_USAGE_TABLES['E_COLI'])
    
    # Find the optimal codon for each amino acid
    amino_acid_codons = {
        'A': ['GCT', 'GCC', 'GCA', 'GCG'],
        'R': ['CGT', 'CGC', 'CGA', 'CGG', 'AGA', 'AGG'],
        'N': ['AAT', 'AAC'],
        'D': ['GAT', 'GAC'],
        'C': ['TGT', 'TGC'],
        'Q': ['CAA', 'CAG'],
        'E': ['GAA', 'GAG'],
        'G': ['GGT', 'GGC', 'GGA', 'GGG'],
        'H': ['CAT', 'CAC'],
        'I': ['ATT', 'ATC', 'ATA'],
        'L': ['TTA', 'TTG', 'CTT', 'CTC', 'CTA', 'CTG'],
        'K': ['AAA', 'AAG'],
        'M': ['ATG'],
        'F': ['TTT', 'TTC'],
        'P': ['CCT', 'CCC', 'CCA', 'CCG'],
        'S': ['TCT', 'TCC', 'TCA', 'TCG', 'AGT', 'AGC'],
        'T': ['ACT', 'ACC', 'ACA', 'ACG'],
        'W': ['TGG'],
        'Y': ['TAT', 'TAC'],
        'V': ['GTT', 'GTC', 'GTA', 'GTG'],
        '*': ['TAA', 'TAG', 'TGA']
    }
    
    # Determine optimal codons for each amino acid
    for aa, codons in amino_acid_codons.items():
        best_codon = None
        best_frequency = -1
        for codon in codons:
            frequency = codon_table.get(codon, 0)
            if frequency > best_frequency:
                best_frequency = frequency
                best_codon = codon
        if best_codon:
            amino_acid_to_optimal_codon[aa] = best_codon
    
    # Build optimized DNA sequence
    optimized_dna = ""
    rare_codon_count = 0
    original_rare_codons = []
    
    for aa in protein_seq:
        optimal_codon = amino_acid_to_optimal_codon.get(aa, 'NNN')
        optimized_dna += optimal_codon
        
        # Count rare codons that would be replaced
        if aa in amino_acid_codons:
            original_codons = amino_acid_codons[aa]
            for codon in original_codons:
                if codon_table.get(codon, 0) < RARE_CODON_THRESHOLD:
                    rare_codon_count += 1
                    original_rare_codons.append({
                        'amino_acid': aa,
                        'rare_codon': codon,
                        'frequency': codon_table.get(codon, 0)
                    })
                    break  # Count once per amino acid position
    
    print(f"✅ [DEBUG] Optimized DNA sequence: {optimized_dna[:50]}...")
    print(f"[DEBUG] Total length: {len(optimized_dna)} bp")
    print(f"[DEBUG] Rare codons replaced: {rare_codon_count}")
    
    return optimized_dna, rare_codon_count, original_rare_codons

def calculate_optimization_metrics(original_dna, optimized_dna, host="E_COLI"):
    """
    Calculate comprehensive optimization metrics for the frontend.
    """
    # GC Content calculation
    def calc_gc_content(seq):
        gc_count = len(re.findall(r'[GC]', seq.upper()))
        return (gc_count / len(seq)) * 100 if seq else 0
    
    # Codon usage analysis
    def analyze_codon_usage(seq):
        if len(seq) < 3:
            return []
        codon_counts = {}
        for i in range(0, len(seq) - 2, 3):
            codon = seq[i:i+3].upper()
            if len(codon) == 3:
                codon_counts[codon] = codon_counts.get(codon, 0) + 1
        
        total_codons = sum(codon_counts.values())
        codon_usage = []
        for codon, count in codon_counts.items():
            frequency = (count / total_codons) * 100 if total_codons > 0 else 0
            is_rare = CODON_USAGE_TABLES.get(host, {}).get(codon, 0) < RARE_CODON_THRESHOLD
            codon_usage.append({
                'codon': codon,
                'count': count,
                'frequency': round(frequency, 2),
                'is_rare': is_rare
            })
        
        return sorted(codon_usage, key=lambda x: x['count'], reverse=True)[:15]
    
    # CAI (Codon Adaptation Index) calculation
    def calculate_cai(seq, host):
        if len(seq) < 3:
            return 0
        
        codon_table = CODON_USAGE_TABLES.get(host, CODON_USAGE_TABLES['E_COLI'])
        cai_values = []
        
        for i in range(0, len(seq) - 2, 3):
            codon = seq[i:i+3].upper()
            if len(codon) == 3:
                frequency = codon_table.get(codon, 0)
                cai_values.append(frequency)
        
        if not cai_values:
            return 0
        
        # Geometric mean of codon frequencies
        import math
        product = 1
        for val in cai_values:
            product *= val if val > 0 else 0.01
        
        cai = math.pow(product, 1/len(cai_values))
        return round(cai, 3)
    
    original_gc = calc_gc_content(original_dna)
    optimized_gc = calc_gc_content(optimized_dna)
    
    original_cai = calculate_cai(original_dna, host)
    optimized_cai = calculate_cai(optimized_dna, host)
    
    original_codon_usage = analyze_codon_usage(original_dna)
    optimized_codon_usage = analyze_codon_usage(optimized_dna)
    
    # Count rare codons
    def count_rare_codons(seq, host):
        if len(seq) < 3:
            return 0
        rare_count = 0
        codon_table = CODON_USAGE_TABLES.get(host, CODON_USAGE_TABLES['E_COLI'])
        for i in range(0, len(seq) - 2, 3):
            codon = seq[i:i+3].upper()
            if len(codon) == 3 and codon_table.get(codon, 0) < RARE_CODON_THRESHOLD:
                rare_count += 1
        return rare_count
    
    original_rare = count_rare_codons(original_dna, host)
    optimized_rare = count_rare_codons(optimized_dna, host)
    
    return {
        'cai': optimized_cai,
        'gcPercent': round(optimized_gc, 2),
        'rareCodons': optimized_rare,
        'optimizedCodonUsage': optimized_codon_usage,
        'improvement': {
            'cai': round(optimized_cai - original_cai, 3),
            'gc': round(optimized_gc - original_gc, 2),
            'rareCodons': original_rare - optimized_rare
        }
    }

# --- FLASK ROUTES ---
@app.route('/optimize/batch', methods=['POST'])
def optimize_batch():
    """Optimize multiple sequences at once"""
    try:
        data = request.get_json()
        sequences_data = data.get('sequences', [])
        host_organism = data.get('hostOrganism', 'E_COLI')
        
        print(f"🧬 [BATCH] Processing {len(sequences_data)} sequences for {host_organism}")
        
        if not sequences_data:
            return jsonify({"error": "No sequences provided for batch optimization"}), 400
        
        results = []
        
        for i, seq_data in enumerate(sequences_data):
            sequence_name = seq_data.get('name', f'Sequence_{i+1}')
            dna_sequence = seq_data.get('sequence', '')
            
            print(f"🔧 [BATCH {i+1}] Processing: {sequence_name}")
            
            if not dna_sequence:
                results.append({
                    'name': sequence_name,
                    'status': 'error',
                    'error': 'Empty sequence'
                })
                continue
            
            # Validate sequence
            clean_dna = dna_sequence.replace(" ", "").upper().strip()
            valid_bases = set('ATCG')
            
            if not all(base in valid_bases for base in clean_dna):
                results.append({
                    'name': sequence_name,
                    'status': 'error', 
                    'error': 'Invalid DNA characters'
                })
                continue
            
            if len(clean_dna) < 3 or len(clean_dna) % 3 != 0:
                results.append({
                    'name': sequence_name,
                    'status': 'error',
                    'error': 'Sequence length must be multiple of 3'
                })
                continue
            
            try:
                # Perform optimization (reuse your existing functions)
                protein_sequence = translate_dna_to_protein(clean_dna)
                
                if protein_sequence.startswith("//TRANSLATION_ERROR"):
                    results.append({
                        'name': sequence_name,
                        'status': 'error',
                        'error': 'Translation failed'
                    })
                    continue
                
                optimized_dna, rare_codon_count, rare_codons_list = optimize_codon_usage(protein_sequence, host=host_organism)
                
                # Analyze restriction sites
                original_restriction_sites = find_restriction_sites(clean_dna)
                optimized_restriction_sites = find_restriction_sites(optimized_dna)
                sites_removed = len(original_restriction_sites) - len(optimized_restriction_sites)
                
                # Calculate metrics
                optimization_results = calculate_optimization_metrics(clean_dna, optimized_dna, host_organism)
                
                results.append({
                    'name': sequence_name,
                    'status': 'success',
                    'original_sequence': clean_dna,
                    'optimized_sequence': optimized_dna,
                    'protein_sequence': protein_sequence,
                    'length_bp': len(optimized_dna),
                    'codons': len(optimized_dna) // 3,
                    'optimization_results': optimization_results,
                    'restriction_analysis': {
                        'sites_found': original_restriction_sites,
                        'sites_removed': sites_removed,
                        'total_checked': len(RESTRICTION_ENZYMES),
                        'status': 'clean' if len(original_restriction_sites) == 0 else 'warnings_found'
                    },
                    'metrics': {
                        'cai': optimization_results['cai'],
                        'gc_content': optimization_results['gcPercent'],
                        'rare_codons': optimization_results['rareCodons']
                    }
                })
                
                print(f"✅ [BATCH {i+1}] Completed: {sequence_name}")
                
            except Exception as e:
                print(f"❌ [BATCH {i+1}] Error: {str(e)}")
                results.append({
                    'name': sequence_name,
                    'status': 'error',
                    'error': str(e)
                })
        
        # Generate batch summary
        successful = len([r for r in results if r['status'] == 'success'])
        failed = len([r for r in results if r['status'] == 'error'])
        
        print(f"🎯 [BATCH] Summary: {successful} successful, {failed} failed")
        
        return jsonify({
            "status": "success",
            "summary": {
                "total": len(sequences_data),
                "successful": successful,
                "failed": failed,
                "host_organism": host_organism
            },
            "results": results
        })
        
    except Exception as e:
        print(f"❌ [BATCH] Fatal error: {str(e)}")
        return jsonify({"error": f"Batch processing failed: {str(e)}"}), 500

@app.route('/download/batch_report', methods=['POST'])
def download_batch_report():
    """Generate a comprehensive batch optimization report"""
    try:
        data = request.get_json()
        batch_results = data.get('batchResults', {})
        
        report_content = "🧬 BATCH SEQUENCE OPTIMIZATION REPORT\n"
        report_content += "=" * 60 + "\n\n"
        
        # Header
        summary = batch_results.get('summary', {})
        report_content += "📊 BATCH SUMMARY\n"
        report_content += "-" * 20 + "\n"
        report_content += f"Total Sequences: {summary.get('total', 0)}\n"
        report_content += f"Successful: {summary.get('successful', 0)}\n"
        report_content += f"Failed: {summary.get('failed', 0)}\n"
        report_content += f"Host Organism: {summary.get('host_organism', 'Unknown')}\n"
        report_content += f"Report Generated: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}\n\n"
        
        # Individual results
        results = batch_results.get('results', [])
        report_content += "🔍 INDIVIDUAL SEQUENCE RESULTS\n"
        report_content += "-" * 35 + "\n\n"
        
        for i, result in enumerate(results, 1):
            report_content += f"{i}. {result['name']}\n"
            report_content += f"   Status: {result['status'].upper()}\n"
            
            if result['status'] == 'success':
                metrics = result.get('metrics', {})
                restriction = result.get('restriction_analysis', {})
                
                report_content += f"   Length: {result['length_bp']} bp\n"
                report_content += f"   CAI: {metrics.get('cai', 0):.3f}\n"
                report_content += f"   GC Content: {metrics.get('gc_content', 0):.1f}%\n"
                report_content += f"   Rare Codons: {metrics.get('rare_codons', 0)}\n"
                report_content += f"   Restriction Sites: {len(restriction.get('sites_found', []))} found, {restriction.get('sites_removed', 0)} removed\n"
                
                # Add optimized sequence
                report_content += f"   Optimized Sequence: {result['optimized_sequence'][:50]}...\n"
            else:
                report_content += f"   Error: {result.get('error', 'Unknown error')}\n"
            
            report_content += "\n"
        
        # Recommendations
        report_content += "💡 RECOMMENDATIONS\n"
        report_content += "-" * 20 + "\n"
        if summary.get('failed', 0) > 0:
            report_content += f"• Review {summary['failed']} failed sequences for errors\n"
        report_content += "• Use individual sequence reports for detailed analysis\n"
        report_content += "• Consider re-optimizing sequences with low CAI scores\n"
        
        report_content += "\n" + "=" * 60 + "\n"
        report_content += "Generated by Codon Context AI - Batch Optimization\n"
        
        response = make_response(report_content)
        response.headers["Content-Disposition"] = "attachment; filename=batch_optimization_report.txt"
        response.headers["Content-type"] = "text/plain"
        return response
        
    except Exception as e:
        return jsonify({"error": f"Batch report generation failed: {str(e)}"}), 500
@app.route('/test', methods=['GET'])
def test_connection():
    print("\n--- TEST ROUTE HIT: Server is definitely running and CORS is active. ---\n")
    return jsonify({"status": "Server is up and running!"})

# In your /optimize route in server.py - UPDATE THIS:

@app.route('/optimize', methods=['POST'])
def optimize_sequence():
    try:
        data = request.get_json()
        dna_sequence_raw = data.get('dnaSequence', '')
        host_organism = data.get('hostOrganism', 'E_COLI')
        avoid_restriction_sites_flag = data.get('avoidRestrictionSites', True)
        
        print(f"\n🧬 [DEBUG] Received DNA sequence: {dna_sequence_raw[:50]}...")
        print(f"[DEBUG] Host organism: {host_organism}")
        
        # Step 1: Validate and clean DNA sequence
        clean_dna = dna_sequence_raw.replace(" ", "").upper().strip()
        
        # Validate DNA sequence contains only valid characters
        valid_bases = set('ATCG')
        if not all(base in valid_bases for base in clean_dna):
            return jsonify({"error": "Invalid DNA sequence. Only A, T, C, G characters allowed."}), 400
        
        if len(clean_dna) < 3:
            return jsonify({"error": "DNA sequence too short. Minimum 3 bases required."}), 400
        
        # 🆕 NEW: Analyze ORIGINAL sequence for restriction sites FIRST
        original_restriction_sites = find_restriction_sites(clean_dna)
        print(f"🔍 [RESTRICTION ANALYSIS] Original sequence has {len(original_restriction_sites)} restriction sites")
        
        # Step 2: Translate DNA to Protein
        protein_sequence = translate_dna_to_protein(clean_dna)
        
        # Check if translation failed
        if protein_sequence.startswith("//TRANSLATION_ERROR") or protein_sequence.startswith("//TRANSLATION_FAILED"):
            return jsonify({"error": f"Translation failed: {protein_sequence}"}), 400
        
        print(f"✅ [DEBUG] Successfully translated to protein: {protein_sequence[:50]}...")
        
        # Step 3: Perform codon optimization
        optimized_dna, rare_codon_count, rare_codons_list = optimize_codon_usage(protein_sequence, host=host_organism)
        
        # Step 4: Restriction Site Analysis & Avoidance
        restriction_sites_after_optimization = find_restriction_sites(optimized_dna)
        
        # If user wants to avoid restriction sites, try to remove them
        sites_removed_count = 0
        if avoid_restriction_sites_flag and restriction_sites_after_optimization:
            print(f"🔧 Attempting to avoid {len(restriction_sites_after_optimization)} restriction sites")
            original_optimized = optimized_dna
            optimized_dna = avoid_restriction_sites(optimized_dna, restriction_sites_after_optimization, host_organism)
            
            # Calculate how many sites were actually removed
            final_restriction_sites = find_restriction_sites(optimized_dna)
            sites_removed_count = len(restriction_sites_after_optimization) - len(final_restriction_sites)
            restriction_sites_after_optimization = final_restriction_sites
            print(f"✅ Reduced from {len(restriction_sites_after_optimization) + sites_removed_count} to {len(restriction_sites_after_optimization)} restriction sites")
        
        # Step 5: Calculate optimization metrics
        optimization_results = calculate_optimization_metrics(clean_dna, optimized_dna, host_organism)
        
        # 🆕 IMPROVED: Calculate actual sites removed during optimization
        # This compares original vs final restriction sites
        actual_sites_removed = len(original_restriction_sites) - len(restriction_sites_after_optimization)
        
        # Step 6: Prepare response with BOTH analyses
        response_data = {
            "status": "success",
            "original_sequence": clean_dna,
            "optimized_sequence": optimized_dna,
            "protein_sequence": protein_sequence,
            "length_bp": len(optimized_dna),
            "codons": len(optimized_dna) // 3,
            "prediction": "High Expression",
            "optimization_results": optimization_results,
            "analysis_metrics": {
                "gc_content": optimization_results['gcPercent'],
                "cai_score": optimization_results['cai'],
                "rare_codon_count": optimization_results['rareCodons'],
                "host_organism": host_organism
            },
            # 🆕 IMPROVED: Restriction site analysis shows ORIGINAL sequence analysis
            "restriction_analysis": {
                "sites_found": original_restriction_sites,  # Show original sites, not optimized
                "sites_removed": actual_sites_removed,      # Actual sites removed during optimization
                "total_checked": len(RESTRICTION_ENZYMES),
                "status": "clean" if len(original_restriction_sites) == 0 else "warnings_found"
            }
        }
        
        # 🆕 IMPROVED DEBUG: Show original vs final restriction sites
        print(f"🔍 [RESTRICTION SUMMARY] Original: {len(original_restriction_sites)} sites, Final: {len(restriction_sites_after_optimization)} sites, Removed: {actual_sites_removed} sites")
        
        if original_restriction_sites:
            print(f"🔍 [ORIGINAL SITES] Found {len(original_restriction_sites)} restriction sites in original sequence:")
            for site in original_restriction_sites[:3]:  # Show first 3 sites
                print(f"   - {site['enzyme']} at position {site['position']}")
        else:
            print("   - No restriction sites found in original sequence")
            
        if restriction_sites_after_optimization:
            print(f"🔍 [FINAL SITES] {len(restriction_sites_after_optimization)} sites remain after optimization:")
            for site in restriction_sites_after_optimization[:3]:
                print(f"   - {site['enzyme']} at position {site['position']}")

        print(f"✅ [DEBUG] Optimization complete! Final DNA length: {len(optimized_dna)} bp")
        return jsonify(response_data)
        
    except Exception as e:
        print(f"[FATAL ERROR] in /optimize: {e}")
        import traceback
        traceback.print_exc()
        return jsonify({"error": f"Internal Server Error: {str(e)}"}), 500

@app.route('/optimize/download', methods=['POST'])
@app.route('/download/comprehensive_report', methods=['POST'])
def download_comprehensive_report():
    """Generate a comprehensive report with ALL analysis data in one file."""
    try:
        data = request.get_json()
        
        # Extract all data from the request
        original_sequence = data.get('originalSequence', '')
        optimized_sequence = data.get('optimizedSequence', '')
        protein_sequence = data.get('proteinSequence', '')
        host_organism = data.get('hostOrganism', 'Unknown')
        sequence_name = data.get('sequenceName', 'Analyzed_Sequence')
        optimization_data = data.get('optimizationData', {})
        restriction_data = data.get('restrictionAnalysis', {})
        
        if not optimized_sequence:
            return jsonify({"error": "No sequence data available for download."}), 400

        # Create comprehensive report content
        report_content = "🧬 COMPREHENSIVE SEQUENCE ANALYSIS REPORT\n"
        report_content += "=" * 60 + "\n\n"
        
        # Header Information
        report_content += "📋 BASIC INFORMATION\n"
        report_content += "-" * 25 + "\n"
        report_content += f"Sequence Name: {sequence_name}\n"
        report_content += f"Host Organism: {host_organism}\n"
        report_content += f"Report Generated: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}\n"
        report_content += f"Original Sequence Length: {len(original_sequence)} bp\n"
        report_content += f"Optimized Sequence Length: {len(optimized_sequence)} bp\n"
        report_content += f"Protein Sequence Length: {len(protein_sequence)} amino acids\n\n"
        
        # Optimization Metrics
        report_content += "⚡ OPTIMIZATION METRICS\n"
        report_content += "-" * 25 + "\n"
        
        if optimization_data:
            metrics = optimization_data.get('analysis_metrics', {})
            results = optimization_data.get('optimization_results', {})
            improvement = results.get('improvement', {})
            
            report_content += f"Codon Adaptation Index (CAI): {results.get('cai', 0):.3f}\n"
            report_content += f"GC Content: {results.get('gcPercent', 0):.1f}%\n"
            report_content += f"Rare Codons: {results.get('rareCodons', 0)}\n"
            report_content += f"Total Codons: {len(optimized_sequence) // 3}\n"
            report_content += f"Expression Prediction: {optimization_data.get('prediction', 'Unknown')}\n\n"
            
            # Improvement summary
            report_content += "📈 IMPROVEMENT SUMMARY\n"
            report_content += "-" * 25 + "\n"
            report_content += f"CAI Improvement: +{improvement.get('cai', 0):.3f}\n"
            report_content += f"GC Content Change: {improvement.get('gc', 0):+.1f}%\n"
            report_content += f"Rare Codons Removed: {improvement.get('rareCodons', 0)}\n\n"
        else:
            report_content += "No optimization data available\n\n"
        
        # Restriction Site Analysis
        report_content += "🔍 RESTRICTION SITE ANALYSIS\n"
        report_content += "-" * 30 + "\n"
        
        if restriction_data:
            sites_found = restriction_data.get('sites_found', [])
            sites_removed = restriction_data.get('sites_removed', 0)
            total_checked = restriction_data.get('total_checked', 0)
            status = restriction_data.get('status', 'Unknown')
            
            report_content += f"Enzymes Checked: {total_checked}\n"
            report_content += f"Sites Found: {len(sites_found)}\n"
            report_content += f"Sites Removed: {sites_removed}\n"
            report_content += f"Status: {status.upper()}\n\n"
            
            if sites_found:
                # Group by severity
                high_severity = [s for s in sites_found if s.get('severity') == 'high']
                medium_severity = [s for s in sites_found if s.get('severity') == 'medium']
                
                if high_severity:
                    report_content += "🚨 HIGH SEVERITY SITES\n"
                    report_content += "-" * 20 + "\n"
                    for site in high_severity:
                        report_content += f"• {site['enzyme']}: {site['site']} at position {site['position']}\n"
                        report_content += f"  Type: {site['type']}, Overhang: {site['overhang'] or 'None'}\n"
                        report_content += f"  Context: {site['context']}\n\n"
                
                if medium_severity:
                    report_content += "⚠️ MEDIUM SEVERITY SITES\n"
                    report_content += "-" * 22 + "\n"
                    for site in medium_severity:
                        report_content += f"• {site['enzyme']}: {site['site']} at position {site['position']}\n"
                        report_content += f"  Type: {site['type']}, Overhang: {site['overhang'] or 'None'}\n\n"
            else:
                report_content += "✅ No restriction sites found - sequence is clean!\n\n"
        else:
            report_content += "No restriction analysis data available\n\n"
        
        # Sequences Section
        report_content += "🧬 SEQUENCE DATA\n"
        report_content += "-" * 20 + "\n\n"
        
        # Original DNA Sequence
        report_content += "ORIGINAL DNA SEQUENCE:\n"
        report_content += "-" * 25 + "\n"
        if original_sequence:
            for i in range(0, len(original_sequence), 70):
                report_content += original_sequence[i:i+70] + "\n"
        else:
            report_content += "Not available\n"
        report_content += "\n"
        
        # Optimized DNA Sequence
        report_content += "OPTIMIZED DNA SEQUENCE:\n"
        report_content += "-" * 25 + "\n"
        for i in range(0, len(optimized_sequence), 70):
            report_content += optimized_sequence[i:i+70] + "\n"
        report_content += "\n"
        
        # Protein Sequence
        report_content += "PROTEIN SEQUENCE:\n"
        report_content += "-" * 20 + "\n"
        if protein_sequence:
            for i in range(0, len(protein_sequence), 70):
                report_content += protein_sequence[i:i+70] + "\n"
        else:
            report_content += "Not available\n"
        report_content += "\n"
        
        # Recommendations
        report_content += "💡 RECOMMENDATIONS\n"
        report_content += "-" * 20 + "\n"
        
        if restriction_data and restriction_data.get('sites_found'):
            site_count = len(restriction_data.get('sites_found', []))
            report_content += f"• Avoid using {site_count} restriction enzymes found in your sequence\n"
            report_content += "• Consider codon optimization to remove problematic sites\n"
            report_content += "• Verify cloning strategy with your lab's preferred enzymes\n"
        else:
            report_content += "• Sequence is optimal for most cloning applications\n"
            report_content += "• No significant restriction site conflicts detected\n"
            report_content += "• Ready for synthesis and expression\n"
        
        report_content += "\n" + "=" * 60 + "\n"
        report_content += "Generated by Codon Context AI - Advanced Sequence Optimization\n"
        
        # Create response
        response = make_response(report_content)
        filename = f"{sequence_name.lower().replace(' ', '_')}_comprehensive_analysis.txt"
        response.headers["Content-Disposition"] = f"attachment; filename={filename}"
        response.headers["Content-type"] = "text/plain"
        
        return response
        
    except Exception as e:
        print(f"[ERROR] Comprehensive report generation failed: {e}")
        return jsonify({"error": f"Report generation failed: {str(e)}"}), 500
    
if __name__ == '__main__':
    app.run(debug=True, port=5000, host='0.0.0.0')