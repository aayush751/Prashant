import { useState, useRef } from 'react';
import { FileText, Upload, Loader2, AlertCircle, CheckCircle, TrendingUp, TrendingDown, Minus } from 'lucide-react';
import { askGemini } from '../lib/gemini';

interface ReportAnalysis {
  summary: string;
  keyFindings: { parameter: string; value: string; status: 'normal' | 'high' | 'low'; explanation: string }[];
  recommendations: string[];
  followUp: string;
}

export default function ReportAnalyzer() {
  const [reportText, setReportText] = useState('');
  const [result, setResult] = useState<ReportAnalysis | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = ev => setReportText(ev.target?.result as string);
    reader.readAsText(file);
  };

  const analyze = async () => {
    if (!reportText.trim()) return;
    setLoading(true);
    setError('');
    setResult(null);
    try {
      const prompt = `You are a medical AI that analyzes lab reports and medical documents.\n\nMedical Report/Text:\n"""\n${reportText}\n"""\n\nAnalyze this medical report and return ONLY valid JSON in this exact format:\n{\n  "summary": "Plain language summary (2-3 sentences)",\n  "keyFindings": [\n    { "parameter": "Test name", "value": "Value", "status": "normal or high or low", "explanation": "Simple explanation" }\n  ],\n  "recommendations": ["Recommendation 1", "Recommendation 2", "Recommendation 3"],\n  "followUp": "What the patient should do next"\n}`;
      const text = await askGemini(prompt);
      const cleaned = text.replace(/^```json\s*/i, '').replace(/^```\s*/i, '').replace(/\s*```$/g, '').trim();
      const parsed = JSON.parse(cleaned);
      setResult(parsed);
    } catch {
      setError('Could not analyze the report. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const statusIcon = (s: string) => {
    if (s === 'high') return <TrendingUp size={14} className="text-red-500" />;
    if (s === 'low') return <TrendingDown size={14} className="text-blue-500" />;
    return <Minus size={14} className="text-green-500" />;
  };

  const statusBadge = (s: string) => {
    if (s === 'high') return 'bg-red-100 text-red-600';
    if (s === 'low') return 'bg-blue-100 text-blue-600';
    return 'bg-green-100 text-green-600';
  };

  return (
    <div className="max-w-3xl mx-auto px-4 py-10">
      <div className="flex items-center gap-3 mb-2">
        <div className="bg-green-50 p-2 rounded-xl"><FileText size={22} className="text-green-600" /></div>
        <h1 className="text-2xl font-bold text-gray-900">Medical Report Analyzer</h1>
      </div>
      <p className="text-gray-500 mb-8">Upload or paste your medical report. AI will explain it in simple language.</p>
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 mb-6">
        <div onClick={() => fileRef.current?.click()} className="border-2 border-dashed border-gray-200 rounded-xl p-6 text-center cursor-pointer hover:border-green-400 hover:bg-green-50 transition-colors mb-4">
          <Upload size={24} className="text-gray-400 mx-auto mb-2" />
          <p className="text-sm text-gray-500">Click to upload a text file (.txt)</p>
          <p className="text-xs text-gray-400 mt-1">Or paste your report below</p>
          <input ref={fileRef} type="file" accept=".txt" className="hidden" onChange={handleFile} />
        </div>
        <textarea value={reportText} onChange={e => setReportText(e.target.value)} rows={6} placeholder="Paste your medical report, lab results, or prescription text here..." className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-green-500 resize-none mb-4" />
        <button onClick={analyze} disabled={!reportText.trim() || loading} className="w-full bg-green-600 text-white py-2.5 rounded-xl font-medium hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 transition-colors">
          {loading ? <><Loader2 size={18} className="animate-spin" /> Analyzing Report...</> : <><FileText size={18} /> Analyze Report</>}
        </button>
      </div>
      {error && <div className="bg-red-50 border border-red-200 rounded-xl p-4 text-red-600 text-sm flex items-center gap-2 mb-6"><AlertCircle size={16} /> {error}</div>}
      {result && (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
            <h2 className="font-bold text-gray-800 mb-2">Summary</h2>
            <p className="text-gray-600 text-sm leading-relaxed">{result.summary}</p>
          </div>
          {result.keyFindings?.length > 0 && (
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
              <h2 className="font-bold text-gray-800 mb-4">Key Findings</h2>
              <div className="space-y-3">
                {result.keyFindings.map((f, i) => (
                  <div key={i} className="flex items-start gap-3 p-3 bg-gray-50 rounded-xl">
                    <div className="mt-0.5">{statusIcon(f.status)}</div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-0.5">
                        <p className="font-medium text-gray-800 text-sm">{f.parameter}</p>
                        <span className="font-mono text-xs bg-gray-200 px-2 py-0.5 rounded">{f.value}</span>
                        <span className={`text-xs px-2 py-0.5 rounded-full font-medium capitalize ${statusBadge(f.status)}`}>{f.status}</span>
                      </div>
                      <p className="text-gray-500 text-xs">{f.explanation}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
            <h2 className="font-bold text-gray-800 mb-3">Recommendations</h2>
            <ul className="space-y-2">
              {result.recommendations.map((r, i) => (
                <li key={i} className="flex items-start gap-2 text-sm text-gray-700"><CheckCircle size={16} className="text-green-500 mt-0.5 shrink-0" /> {r}</li>
              ))}
            </ul>
          </div>
          <div className="bg-blue-50 border border-blue-100 rounded-2xl p-4">
            <p className="text-sm font-semibold text-blue-700 mb-1">Next Steps</p>
            <p className="text-sm text-blue-600">{result.followUp}</p>
          </div>
          <p className="text-xs text-gray-400 text-center">AI analysis is for informational purposes only. Consult your doctor.</p>
        </div>
      )}
    </div>
  );
}
