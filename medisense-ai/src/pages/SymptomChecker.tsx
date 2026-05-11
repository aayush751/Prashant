import { useState } from 'react';
import { Activity, AlertCircle, CheckCircle, Loader2 } from 'lucide-react';
import { askGemini } from '../lib/gemini';

interface DiagnosisResult {
  possibleConditions: { name: string; probability: string; description: string }[];
  severity: string;
  severityColor: string;
  recommendedSpecialist: string;
  immediateActions: string[];
  whenToSeekEmergency: string;
}

export default function SymptomChecker() {
  const [symptoms, setSymptoms] = useState('');
  const [age, setAge] = useState('');
  const [gender, setGender] = useState('');
  const [result, setResult] = useState<DiagnosisResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const analyze = async () => {
    if (!symptoms.trim()) return;
    setLoading(true);
    setError('');
    setResult(null);
    try {
      const prompt = `You are a medical AI assistant. Analyze the following symptoms and provide a structured assessment.\n\nPatient Info:\n- Age: ${age || 'Not specified'}\n- Gender: ${gender || 'Not specified'}\n- Symptoms: ${symptoms}\n\nReturn ONLY valid JSON in this exact format:\n{\n  "possibleConditions": [\n    { "name": "Condition name", "probability": "High/Medium/Low", "description": "Brief description" },\n    { "name": "Condition name", "probability": "High/Medium/Low", "description": "Brief description" },\n    { "name": "Condition name", "probability": "High/Medium/Low", "description": "Brief description" }\n  ],\n  "severity": "Mild / Moderate / Severe",\n  "severityColor": "green / yellow / red",\n  "recommendedSpecialist": "Type of doctor to consult",\n  "immediateActions": ["Action 1", "Action 2", "Action 3"],\n  "whenToSeekEmergency": "Brief description of emergency warning signs"\n}`;
      const text = await askGemini(prompt);
      const cleaned = text.replace(/^```json\s*/i, '').replace(/^```\s*/i, '').replace(/\s*```$/g, '').trim();
      const parsed = JSON.parse(cleaned);
      setResult(parsed);
    } catch {
      setError('Could not analyze symptoms. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const severityBg: Record<string, string> = {
    green: 'bg-green-50 border-green-200 text-green-700',
    yellow: 'bg-yellow-50 border-yellow-200 text-yellow-700',
    red: 'bg-red-50 border-red-200 text-red-700',
  };

  return (
    <div className="max-w-3xl mx-auto px-4 py-10">
      <div className="flex items-center gap-3 mb-2">
        <div className="bg-blue-50 p-2 rounded-xl"><Activity size={22} className="text-blue-600" /></div>
        <h1 className="text-2xl font-bold text-gray-900">AI Symptom Checker</h1>
      </div>
      <p className="text-gray-500 mb-8 ml-1">Describe your symptoms and get an AI-powered health assessment.</p>
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 mb-6">
        <div className="grid grid-cols-2 gap-4 mb-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Age (optional)</label>
            <input type="number" value={age} onChange={e => setAge(e.target.value)} placeholder="e.g. 25" className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Gender (optional)</label>
            <select value={gender} onChange={e => setGender(e.target.value)} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
              <option value="">Select</option>
              <option value="Male">Male</option>
              <option value="Female">Female</option>
              <option value="Other">Other</option>
            </select>
          </div>
        </div>
        <div className="mb-4">
          <label className="block text-sm font-medium text-gray-700 mb-1">Describe your symptoms *</label>
          <textarea value={symptoms} onChange={e => setSymptoms(e.target.value)} rows={4} placeholder="e.g. I have been experiencing a headache for 2 days, along with mild fever and fatigue..." className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none" />
        </div>
        <button onClick={analyze} disabled={!symptoms.trim() || loading} className="w-full bg-blue-600 text-white py-2.5 rounded-xl font-medium hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 transition-colors">
          {loading ? <><Loader2 size={18} className="animate-spin" /> Analyzing...</> : <><Activity size={18} /> Analyze Symptoms</>}
        </button>
      </div>
      {error && <div className="bg-red-50 border border-red-200 rounded-xl p-4 text-red-600 text-sm flex items-center gap-2 mb-6"><AlertCircle size={16} /> {error}</div>}
      {result && (
        <div className="space-y-4">
          <div className={`border rounded-2xl p-4 flex items-center gap-3 ${severityBg[result.severityColor] || severityBg['yellow']}`}>
            <AlertCircle size={20} />
            <div>
              <p className="font-semibold">Severity: {result.severity}</p>
              <p className="text-sm opacity-80">Consult a <strong>{result.recommendedSpecialist}</strong></p>
            </div>
          </div>
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
            <h2 className="font-bold text-gray-800 mb-4">Possible Conditions</h2>
            <div className="space-y-3">
              {result.possibleConditions.map((c, i) => (
                <div key={i} className="flex items-start gap-3 p-3 bg-gray-50 rounded-xl">
                  <div className={`text-xs font-bold px-2 py-0.5 rounded-full mt-0.5 ${c.probability === 'High' ? 'bg-red-100 text-red-600' : c.probability === 'Medium' ? 'bg-yellow-100 text-yellow-600' : 'bg-green-100 text-green-600'}`}>{c.probability}</div>
                  <div><p className="font-medium text-gray-800 text-sm">{c.name}</p><p className="text-gray-500 text-xs mt-0.5">{c.description}</p></div>
                </div>
              ))}
            </div>
          </div>
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
            <h2 className="font-bold text-gray-800 mb-3">Recommended Actions</h2>
            <ul className="space-y-2">
              {result.immediateActions.map((a, i) => (
                <li key={i} className="flex items-start gap-2 text-sm text-gray-700"><CheckCircle size={16} className="text-green-500 mt-0.5 shrink-0" /> {a}</li>
              ))}
            </ul>
          </div>
          <div className="bg-red-50 border border-red-100 rounded-2xl p-4">
            <p className="text-sm font-semibold text-red-700 mb-1">When to seek emergency care:</p>
            <p className="text-sm text-red-600">{result.whenToSeekEmergency}</p>
          </div>
          <p className="text-xs text-gray-400 text-center">This is not a medical diagnosis. Please consult a doctor.</p>
        </div>
      )}
    </div>
  );
}
