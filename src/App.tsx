import React, { useState } from 'react';
import { 
  FileText, 
  Dna, 
  Cloud, 
  GanttChartSquare, 
  Share2, 
  ShieldCheck, 
  Search,
  Download,
  AlertCircle,
  CheckCircle2,
  BrainCircuit,
  MessageSquare,
  Upload,
  Database,
  X
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, 
  PieChart, Pie, Cell 
} from 'recharts';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

import * as XLSX from 'xlsx';
import { fetchFullForensicAnalysis, trainModel } from './services/apiService';
import { AnalysisResults } from './types';
import { cn } from './lib/utils';

export default function App() {
  const [text, setText] = useState('Artificial intelligence has transformed the modern landscape of technology. While many appreciate its efficiency, others remain skeptical about the potential long-term implications. The integration of neural networks allows for sophisticated pattern recognition across various domains.');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [results, setResults] = useState<AnalysisResults | null>(null);
  const [activeTab, setActiveTab] = useState(0);
  
  // Training State
  const [showTraining, setShowTraining] = useState(false);
  const [datasetText, setDatasetText] = useState('text,label\n"The research suggests that...",Human\n"Based on the analysis provided...",AI\n"I think we should go...",Human\n"As an AI language model...",AI');
  const [trainingStatus, setTrainingStatus] = useState<{ success?: boolean; message?: string; loading?: boolean; progress?: string } | null>(null);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setTrainingStatus({ loading: true, progress: "Reading file..." });
    const reader = new FileReader();
    
    reader.onload = (evt) => {
      try {
        const bstr = evt.target?.result;
        const wb = XLSX.read(bstr, { type: 'binary' });
        const wsname = wb.SheetNames[0];
        const ws = wb.Sheets[wsname];
        const data = XLSX.utils.sheet_to_json(ws, { header: 1 });
        
        if (data.length < 2) throw new Error("File is empty or missing data.");
        
        const csv = data.map((row: any) => row.join(',')).join('\n');
        setDatasetText(csv);
        setTrainingStatus({ success: true, message: `Successfully loaded ${data.length - 1} rows from ${file.name}` });
      } catch (err: any) {
        setTrainingStatus({ success: false, message: "Error parsing file: " + err.message });
      }
    };

    reader.readAsBinaryString(file);
  };

  const handleTrain = async () => {
    setTrainingStatus({ loading: true, progress: "Parsing dataset..." });
    try {
      const workbook = XLSX.read(datasetText, { type: 'string' });
      const sheet = workbook.Sheets[workbook.SheetNames[0]];
      const rawData = XLSX.utils.sheet_to_json(sheet) as any[];

      if (rawData.length === 0) throw new Error("No data found in dataset.");

      const data = rawData.map(item => {
        const keys = Object.keys(item);
        const textKey = keys.find(k => k.toLowerCase() === 'text');
        const labelKey = keys.find(k => k.toLowerCase() === 'label');
        
        return {
          text: item[textKey || ''],
          label: item[labelKey || '']
        };
      }).filter(item => item.text && item.label);

      if (data.length === 0) throw new Error("Dataset must have 'text' and 'label' columns.");

      setTrainingStatus({ loading: true, progress: `Fine-tuning BERT logic with ${data.length} samples...` });
      const result = await trainModel(data);
      setTrainingStatus({ success: true, message: result.message });
      setTimeout(() => setShowTraining(false), 3000);
    } catch (err: any) {
      setTrainingStatus({ success: false, message: err.message });
    }
  };

  const handleScan = async () => {
    if (!text.trim()) return;
    setLoading(true);
    setError(null);
    try {
      const data = await fetchFullForensicAnalysis(text);
      if (!data || !data.module6) throw new Error("Incomplete analysis data received.");
      setResults(data);
    } catch (err: any) {
      console.error(err);
      let errorMsg = "Forensic engine failed to respond.";
      if (err instanceof Error) {
        try {
          const parsed = JSON.parse(err.message);
          if (parsed.details) errorMsg += ` Details: ${parsed.details}`;
          else if (parsed.error) errorMsg += ` Error: ${parsed.error}`;
        } catch {
          errorMsg += ` ${err.message}`;
        }
      }
      setError(errorMsg + " Please ensure the server is running and try again.");
    } finally {
      setLoading(false);
    }
  };

  const [downloading, setDownloading] = useState(false);

  const handleDownloadReport = async () => {
    const dashboard = document.getElementById('forensic-dashboard');
    if (!dashboard) {
      alert("Dashboard not found. Please scan a text first.");
      return;
    }

    setDownloading(true);
    try {
      const pdf = new jsPDF('p', 'mm', 'a4');
      const pdfWidth = pdf.internal.pageSize.getWidth();
      
      // Attempt to capture dashboard
      try {
        const canvas = await html2canvas(dashboard, {
          scale: 1, // Reduced scale for stability
          useCORS: true,
          logging: false,
          backgroundColor: '#FFF5F7'
        });
        const imgData = canvas.toDataURL('image/jpeg', 0.8);
        const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
        pdf.addImage(imgData, 'JPEG', 0, 0, pdfWidth, Math.min(pdfHeight, 280));
      } catch (screenshotError) {
        // Fallback: Create a text-based report if canvas capture fails
        console.warn("Canvas capture failed, falling back to text PDF", screenshotError);
        pdf.setFontSize(22);
        pdf.setTextColor(236, 72, 153); // Pink
        pdf.text("Lumina NLP Forensic Report", 20, 30);
        pdf.setFontSize(12);
        pdf.setTextColor(100);
        pdf.text(`Analyzed on: ${new Date().toLocaleString()}`, 20, 40);
        pdf.text("Verdict: " + results?.module6.verdict, 20, 50);
        pdf.text("AI Probability: " + results?.module6.aiProbability + "%", 20, 60);
        pdf.text("--------------------------------------------------", 20, 70);
        const splitText = pdf.splitTextToSize(text, 170);
        pdf.text(splitText, 20, 80);
      }
      
      pdf.save('Lumina_Analytical_Report.pdf');
    } catch (err) {
      console.error("Download Error:", err);
      alert("Failed to generate PDF. Please try again.");
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="min-h-screen p-4 md:p-8 max-w-6xl mx-auto">
      {/* Hero Section */}
      <header className="mb-12 text-center relative">
        <div className="absolute right-0 top-0">
          <div className="flex items-center gap-2 px-4 py-2 bg-emerald-50 rounded-xl shadow-sm text-xs font-bold text-emerald-600 border border-emerald-100 animate-pulse">
            <Database size={14} /> BERT-Logic Active
          </div>
        </div>
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center justify-center gap-3 mb-4"
        >
          <div className="w-12 h-12 bg-gradient-pink-purple rounded-xl flex items-center justify-center shadow-lg shadow-pink-500/20">
            <BrainCircuit className="text-white" size={28} />
          </div>
          <h1 className="text-4xl font-black tracking-tight text-slate-900">
            Lumina <span className="text-gradient">NLP</span>
          </h1>
        </motion.div>
        <p className="text-slate-500 max-w-lg mx-auto">
          An Integrated Linguistic Forensic Suite using <span className="text-pink-500 font-semibold">BERT-Architecture</span> Logic for Document Authenticity Scanning.
        </p>
      </header>

      {/* Input Section */}
      <section className="mb-12">
        <div className="glass-card p-6 rounded-3xl relative overflow-hidden">
          <div className="absolute top-0 left-0 w-1 h-full bg-vibrant-purple"></div>
          <label className="block text-sm font-semibold uppercase tracking-wider text-slate-400 mb-4 flex items-center gap-2">
            <Search size={14} /> Paste Paragraph for Forensic Scanning
          </label>
          <textarea
            className="w-full h-48 bg-transparent border-none focus:ring-0 text-lg resize-none placeholder:text-slate-300"
            placeholder="Type or paste your text here (Minimum 50 words recommended for high accuracy)..."
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
          {error && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="p-3 mb-4 bg-red-50 text-red-500 rounded-xl flex items-center gap-2 text-sm">
              <AlertCircle size={16} /> {error}
            </motion.div>
          )}
          <div className="flex justify-end mt-4">
            <button
              onClick={handleScan}
              disabled={loading || !text.trim()}
              className={cn(
                "px-8 py-3 rounded-2xl font-bold text-white transition-all shadow-lg active:scale-95",
                loading ? "bg-slate-400 cursor-not-allowed" : "bg-gradient-pink-purple hover:shadow-pink-500/40 hover:-translate-y-0.5"
              )}
            >
              {loading ? (
                <span className="flex items-center gap-2">
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                  Analyzing DNA...
                </span>
              ) : (
                "Scan Document"
              )}
            </button>
          </div>
        </div>
      </section>

      {/* Loading State Overlay */}
      <AnimatePresence>
        {loading && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-ghost-white/80 backdrop-blur-sm flex flex-col items-center justify-center"
          >
            <div className="relative">
              <div className="w-24 h-24 border-4 border-vibrant-purple/20 border-t-vibrant-purple rounded-full animate-spin"></div>
              <motion.div 
                animate={{ scale: [1, 1.2, 1] }}
                transition={{ repeat: Infinity, duration: 2 }}
                className="absolute inset-0 flex items-center justify-center text-vibrant-purple"
              >
                <BrainCircuit size={32} />
              </motion.div>
            </div>
            <h2 className="mt-6 text-xl font-bold animate-pulse text-slate-800">Lumina Forensic Engine is Calculating...</h2>
            <p className="text-slate-500 mt-2">Checking BERT probabilities & Linguistic markers</p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Results Dashboard */}
      {results && !loading && (
        <motion.div
          id="forensic-dashboard"
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          className="space-y-8 pb-24"
        >
          {/* Main Verdict Banner */}
          <div className={cn(
            "p-8 rounded-3xl flex flex-col md:flex-row items-center justify-between gap-8 shadow-2xl relative overflow-hidden",
            results.module6.verdict === 'Human' ? "bg-emerald-green text-white" : "bg-sunset-orange text-white"
          )}>
            <div className="flex-1 text-center md:text-left space-y-2 z-10">
              <div className="flex items-center justify-center md:justify-start gap-2 mb-2">
                {results.module6.verdict === 'Human' ? <CheckCircle2 size={32} /> : <AlertCircle size={32} />}
                <h2 className="text-3xl font-extrabold tracking-tight">
                  {results.module6.verdict === 'Human' ? 'Human-Written Authenticated' : 'AI-Generated Content Detected'}
                </h2>
              </div>
              <p className="opacity-90 font-medium">Final Linguistic Verdict based on combined Deep Learning analysis.</p>
              
              <div className="flex flex-wrap gap-4 mt-6">
                <div className="bg-white/20 backdrop-blur-md px-4 py-2 rounded-xl flex items-center gap-2">
                  <span className="text-lg font-bold">{results.module6.sentiment.emoji}</span>
                  <span className="font-semibold">{results.module6.sentiment.label} Tone</span>
                </div>
                <div className="bg-white/20 backdrop-blur-md px-4 py-2 rounded-xl">
                  <span className="font-semibold">Cohesion: {Math.round(results.module5.cohesionScore)}%</span>
                </div>
              </div>
            </div>

            <div className="w-64 h-32 relative z-10">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={[
                      { name: 'AI', value: results.module6.aiProbability },
                      { name: 'Human', value: results.module6.humanProbability },
                    ]}
                    cx="50%"
                    cy="100%"
                    startAngle={180}
                    endAngle={0}
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={0}
                    dataKey="value"
                  >
                    <Cell fill={results.module6.verdict === 'Human' ? '#fff' : '#000'} opacity={0.2} />
                    <Cell fill="#fff" />
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
              <div className="absolute bottom-0 inset-x-0 flex flex-col items-center">
                <div className="text-4xl font-black">
                  {Math.max(results.module6.aiProbability, results.module6.humanProbability)}%
                </div>
                <div className="text-xs uppercase font-bold tracking-widest opacity-80">
                  {results.module6.verdict === 'Human' ? 'Human Prob' : 'AI Prob'}
                </div>
              </div>
            </div>
          </div>

          {/* Module Tabs */}
          <div className="glass-card rounded-3xl overflow-hidden">
            <div className="flex border-b border-slate-100 overflow-x-auto no-scrollbar">
              {[
                { icon: FileText, label: "Stats" },
                { icon: Dna, label: "DNA" },
                { icon: Cloud, label: "Phrases" },
                { icon: Search, label: "Entities" },
                { icon: Share2, label: "Semantic" },
                { icon: ShieldCheck, label: "Heatmap" },
              ].map((tab, idx) => (
                <button
                  key={tab.label}
                  onClick={() => setActiveTab(idx)}
                  className={cn(
                    "flex-1 px-4 py-5 flex flex-col items-center gap-2 cursor-pointer transition-all min-w-[90px]",
                    activeTab === idx ? "tab-active bg-vibrant-purple/5" : "text-slate-400 hover:text-slate-600"
                  )}
                >
                  <tab.icon size={20} className={activeTab === idx ? "animate-bounce" : ""} />
                  <span className="text-[10px] uppercase font-bold tracking-widest">{tab.label}</span>
                </button>
              ))}
            </div>

            <div className="p-8 min-h-[400px]">
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeTab}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="h-full"
                >
                  {/* Tab 1: Stats */}
                  {activeTab === 0 && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8 h-full items-center">
                      <div className="space-y-6">
                        <h3 className="text-2xl font-bold text-slate-800">Module 1: Pre-processing</h3>
                        <p className="text-slate-500">Validation of text script and basic linguistic density exploration.</p>
                        
                        <div className="grid grid-cols-2 gap-4">
                          <StatTile label="Word Count" value={results.module1.wordCount} />
                          <StatTile label="Sentences" value={results.module1.sentenceCount} />
                          <StatTile label="Script Integrity" value={results.module1.isValidScript ? 'Latin-EN' : 'Non-Eng'} icon={results.module1.isValidScript ? CheckCircle2 : AlertCircle} />
                          <StatTile label="Characters" value={results.module1.charCount} />
                        </div>
                      </div>
                      
                      <div className="bg-slate-50 rounded-2xl p-6 border border-slate-100 italic text-slate-600 line-clamp-6">
                        "{text.slice(0, 500)}..."
                      </div>
                    </div>
                  )}

                  {/* Tab 2: DNA */}
                  {activeTab === 1 && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                      <div className="space-y-6">
                        <h3 className="text-2xl font-bold text-slate-800">Module 2: Word DNA</h3>
                        <p className="text-slate-500">Morphological stems and n-gram predictability charts.</p>
                        
                        <div className="bg-white rounded-2xl border border-slate-100 overflow-hidden shadow-sm">
                          <table className="w-full text-left">
                            <thead className="bg-slate-50 text-[10px] uppercase font-bold text-slate-400">
                              <tr>
                                <th className="px-4 py-2">Original Word</th>
                                <th className="px-4 py-2">Porter Stem</th>
                              </tr>
                            </thead>
                            <tbody className="text-sm">
                              {results.module2.stems.map((s, idx) => (
                                <tr key={idx} className="border-t border-slate-50">
                                  <td className="px-4 py-2 font-medium">{s.word}</td>
                                  <td className="px-4 py-2 text-pink-500 font-mono text-xs">{s.stem}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>

                      <div className="h-64 mt-4">
                        <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-4">n-Gram Predictability (Bigrams)</h4>
                        {results.module2.bigrams.length > 0 ? (
                          <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={results.module2.bigrams}>
                              <CartesianGrid strokeDasharray="3 3" vertical={false} />
                              <XAxis dataKey="label" fontSize={10} axisLine={false} tickLine={false} />
                              <YAxis hide />
                              <Tooltip cursor={{ fill: 'transparent' }} contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 20px rgba(0,0,0,0.05)' }} />
                              <Bar dataKey="value" fill="#EC4899" radius={[4, 4, 0, 0]} barSize={30} />
                            </BarChart>
                          </ResponsiveContainer>
                        ) : (
                          <div className="h-full flex items-center justify-center text-slate-300 italic">No recurring bigrams found</div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Tab 3: Phrases */}
                  {activeTab === 2 && (
                    <div className="space-y-8">
                      <div className="flex justify-between items-center">
                        <h3 className="text-2xl font-bold text-slate-800">Module 3: Phrases & Synonyms</h3>
                        <div className="px-3 py-1 bg-blue-50 text-blue-600 text-[10px] font-bold rounded-full border border-blue-100 flex items-center gap-1 uppercase tracking-tighter">
                          <Cloud size={10} /> Regex Chunking Active
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-2">
                        {results.module3.nounPhrases.map((phrase, idx) => (
                          <motion.span
                            key={idx}
                            initial={{ scale: 0 }}
                            animate={{ scale: 1 }}
                            transition={{ delay: idx * 0.05 }}
                            className="px-4 py-2 bg-slate-100 text-slate-700 rounded-xl text-sm font-medium hover:bg-vibrant-purple hover:text-white transition-colors cursor-default"
                          >
                            {phrase}
                          </motion.span>
                        ))}
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        {results.module3.synonyms.map((item, idx) => (
                          <div key={idx} className="p-4 bg-slate-50 rounded-2xl border border-slate-100">
                            <div className="text-xs font-bold text-slate-400 uppercase mb-2">Word: {item.word}</div>
                            <div className="flex flex-wrap gap-1">
                              {item.suggestions.map((s, sIdx) => (
                                <span key={sIdx} className="text-xs bg-white px-2 py-1 rounded-md border border-slate-200 text-slate-600">{s}</span>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Tab 4: Entities */}
                  {activeTab === 3 && (
                    <div className="space-y-8">
                      <h3 className="text-2xl font-bold text-slate-800">Module 4: Grammar & Sense</h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                        <div>
                          <h4 className="text-xs font-bold uppercase text-slate-400 mb-4">Named Entity Recognition (NER)</h4>
                          <div className="space-y-3">
                            {results.module4.entities.map((ent, idx) => (
                              <div key={idx} className="flex items-center justify-between p-3 bg-white border border-slate-100 rounded-xl shadow-sm">
                                <span className="font-semibold text-slate-700">{ent.text}</span>
                                <span className="text-[10px] px-2 py-1 bg-slate-100 text-slate-500 rounded-lg font-bold uppercase tracking-wider">{ent.type}</span>
                              </div>
                            ))}
                            {results.module4.entities.length === 0 && (
                              <div className="italic text-slate-400">No entities found in this fragment.</div>
                            )}
                          </div>
                        </div>

                        <div>
                          <h4 className="text-xs font-bold uppercase text-slate-400 mb-4">Word Sense Disambiguation (Lesk)</h4>
                          <div className="space-y-3">
                            {results.module4.wordSenses.map((ws, idx) => (
                              <div key={idx} className="p-3 bg-slate-50 border-l-4 border-vibrant-purple rounded-r-xl">
                                <div className="text-xs font-bold text-vibrant-purple">{ws.word}</div>
                                <div className="text-sm text-slate-600 italic">"{ws.sense}"</div>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Tab 5: Semantic */}
                  {activeTab === 4 && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8 h-full items-center">
                      <div className="space-y-6">
                        <h3 className="text-2xl font-bold text-slate-800">Module 5: Semantic Cohesion</h3>
                        <p className="text-slate-500">Measuring the thematic consistency and logic flow between sentences.</p>
                        
                        <div className="space-y-4">
                          <MetricRow label="Cohesion Score" value={results.module5.cohesionScore} />
                          <MetricRow label="Thematic Consistency" value={results.module5.thematicConsistency} />
                          <MetricRow label="Logic Flow" value={results.module5.logicFlow} />
                          <MetricRow label="Paragraph Unity" value={results.module5.paragraphUnity} />
                        </div>
                      </div>
                      
                      <div className="h-80 flex items-center justify-center">
                        <ResponsiveContainer width="100%" height="100%">
                          <RadarChart cx="50%" cy="50%" outerRadius="70%" data={[
                            { subject: 'Cohesion', A: results.module5.cohesionScore, full: 100 },
                            { subject: 'Thematic', A: results.module5.thematicConsistency, full: 100 },
                            { subject: 'Logic', A: results.module5.logicFlow, full: 100 },
                            { subject: 'Unity', A: results.module5.paragraphUnity, full: 100 },
                          ]}>
                            <PolarGrid stroke="#E2E8F0" />
                            <PolarAngleAxis dataKey="subject" tick={{ fontSize: 10, fontWeight: 700, fill: '#64748B' }} />
                            <PolarRadiusAxis angle={30} domain={[0, 100]} tick={false} axisLine={false} />
                            <Radar
                              name="Analysis"
                              dataKey="A"
                              stroke="#8B5CF6"
                              fill="#8B5CF6"
                              fillOpacity={0.6}
                            />
                          </RadarChart>
                        </ResponsiveContainer>
                      </div>
                    </div>
                  )}

                  {/* Tab 6: Heatmap */}
                  {activeTab === 5 && (
                    <div className="space-y-6">
                      <div className="flex justify-between items-center">
                        <h3 className="text-2xl font-bold text-slate-800">Forensic Heatmap</h3>
                        <div className="flex gap-4 text-[10px] font-bold uppercase tracking-wider">
                          <div className="flex items-center gap-1"><div className="w-3 h-3 bg-emerald-green rounded-full"></div> Human</div>
                          <div className="flex items-center gap-1"><div className="w-3 h-3 bg-sunset-orange rounded-full"></div> AI Trace</div>
                        </div>
                      </div>
                      
                      <div className="p-8 bg-slate-50 rounded-3xl border border-slate-100 leading-relaxed text-lg">
                        {results.module6.sentenceHeatmap.map((sent, idx) => {
                          // score is 0 to 1. 0 = human, 1 = ai
                          const bgOpacity = sent.score;
                          const bgColor = results.module6.verdict === 'Human' 
                            ? `rgba(16, 185, 129, ${1 - bgOpacity})` 
                            : `rgba(245, 158, 11, ${bgOpacity})`;
                          
                          return (
                            <span 
                              key={idx} 
                              className="px-1 py-0.5 rounded cursor-help transition-all hover:ring-2 ring-slate-200"
                              style={{ 
                                backgroundColor: bgOpacity > 0.5 ? `rgba(245, 158, 11, ${bgOpacity * 0.4})` : `rgba(16, 185, 129, ${(1 - bgOpacity) * 0.2})`,
                                borderBottom: `4px solid ${bgOpacity > 0.5 ? '#F59E0B' : '#10B981'}`
                              }}
                              title={`Prob Score: ${Math.round(sent.score * 100)}%`}
                            >
                              {sent.text}{' '}
                            </span>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </motion.div>
              </AnimatePresence>
            </div>
          </div>

          <div className="flex justify-center">
            <button
              onClick={handleDownloadReport}
              disabled={downloading}
              className={cn(
                "flex items-center gap-2 px-8 py-4 rounded-2xl font-bold text-white transition-all shadow-xl active:scale-95 disabled:bg-slate-300 disabled:cursor-not-allowed",
                downloading ? "bg-slate-400" : "bg-gradient-pink-purple hover:shadow-pink-500/40 hover:-translate-y-1"
              )}
            >
              {downloading ? (
                <>
                  <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                  Generating Report PDF...
                </>
              ) : (
                <>
                  <Download size={20} /> Download Full Forensic Report (PDF)
                </>
              )}
            </button>
          </div>
        </motion.div>
      )}

      {/* Footer Branding */}
      <footer className="mt-20 py-8 border-t border-slate-200 flex flex-col md:flex-row items-center justify-between gap-4 text-slate-400 text-sm">
        <div className="flex items-center gap-2 font-bold">
          <BrainCircuit size={16} /> 2026 Lumina NLP Core v2.4
        </div>
        <div className="flex gap-6">
          <span>Bert Decision Engine</span>
          <span>NLTK Engine</span>
          <span>WordNet-Node 5.0</span>
        </div>
      </footer>

      {/* Training Modal */}
      <AnimatePresence>
        {showTraining && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[60] bg-slate-900/40 backdrop-blur-md flex items-center justify-center p-4"
          >
            <motion.div 
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              className="bg-white w-full max-w-2xl rounded-3xl shadow-2xl overflow-hidden flex flex-col"
            >
              <div className="p-6 border-b border-slate-100 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-vibrant-purple/10 rounded-lg flex items-center justify-center text-vibrant-purple">
                    <Database size={20} />
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-800 text-lg">ML Training Studio</h3>
                    <p className="text-xs text-slate-400 font-medium">Train Lumina on your custom datasets</p>
                  </div>
                </div>
                <button onClick={() => setShowTraining(false)} className="text-slate-400 hover:text-slate-600"><X size={20} /></button>
              </div>

              <div className="p-6 space-y-4">
                <div className="bg-vibrant-purple/5 border border-vibrant-purple/10 p-4 rounded-2xl flex gap-3">
                  <Database className="text-vibrant-purple shrink-0" size={18} />
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Upload an Excel (.xlsx) or CSV dataset with columns <strong className="text-vibrant-purple">text</strong> and <strong className="text-vibrant-purple">label</strong> (AI or Human). Lumina will perform linguistic fine-tuning on thousands of rows to match your specific domain.
                  </p>
                </div>

                <div className="flex gap-4">
                  <div className="flex-1 space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Step 1: Upload Dataset</label>
                    <label className="flex items-center justify-center w-full h-12 px-4 transition bg-white border-2 border-slate-200 border-dashed rounded-xl appearance-none cursor-pointer hover:border-vibrant-purple focus:outline-none">
                      <span className="flex items-center space-x-2">
                        <Upload size={16} className="text-slate-400" />
                        <span className="font-medium text-slate-500 text-sm">Choose Excel or CSV file</span>
                      </span>
                      <input type="file" accept=".csv,.xlsx,.xls" className="hidden" onChange={handleFileUpload} />
                    </label>
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Step 2: Preview & Fine-Tune</label>
                  <textarea 
                    value={datasetText}
                    onChange={(e) => setDatasetText(e.target.value)}
                    className="w-full h-40 bg-slate-50 border border-slate-100 rounded-2xl p-4 font-mono text-[10px] focus:ring-2 ring-vibrant-purple/20 transition-all outline-none"
                    placeholder="text,label&#10;content,Human&#10;more content,AI"
                  />
                </div>

                {trainingStatus?.message && (
                  <div className={cn(
                    "p-4 rounded-xl text-sm font-medium flex items-center gap-2",
                    trainingStatus.success ? "bg-emerald-50 text-emerald-600" : "bg-red-50 text-red-600"
                  )}>
                    {trainingStatus.success ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
                    {trainingStatus.message}
                  </div>
                )}
              </div>

              <div className="p-6 bg-slate-50 border-t border-slate-100 flex items-center justify-between">
                <div className="text-xs font-bold text-slate-400">
                  {trainingStatus?.loading && (
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 border-2 border-slate-200 border-t-vibrant-purple rounded-full animate-spin"></div>
                      {trainingStatus.progress}
                    </div>
                  )}
                </div>
                <button
                  onClick={handleTrain}
                  disabled={trainingStatus?.loading}
                  className="bg-vibrant-purple text-white px-8 py-3 rounded-2xl font-bold flex items-center gap-2 hover:bg-vibrant-purple/90 transition-all disabled:opacity-50"
                >
                  {trainingStatus?.loading ? "Processing..." : "Deploy Dataset"}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function StatTile({ label, value, icon: Icon }: { label: string, value: string | number, icon?: any }) {
  return (
    <div className="p-4 bg-white rounded-2xl shadow-sm border border-slate-100 flex flex-col justify-between">
      <div className="text-[10px] uppercase font-bold text-slate-400 tracking-wider mb-2 flex items-center justify-between">
        {label}
        {Icon && <Icon size={12} className="text-slate-300" />}
      </div>
      <div className="text-xl font-black text-slate-800">{value}</div>
    </div>
  );
}

function MetricRow({ label, value }: { label: string, value: number }) {
  return (
    <div className="space-y-1">
      <div className="flex justify-between text-xs font-bold uppercase text-slate-500">
        <span>{label}</span>
        <span>{value}%</span>
      </div>
      <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
        <motion.div 
          initial={{ width: 0 }}
          animate={{ width: `${value}%` }}
          className="h-full bg-vibrant-purple"
        />
      </div>
    </div>
  );
}
