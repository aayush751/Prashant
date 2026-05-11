import { useState, useRef, useEffect } from 'react';
import { MessageCircle, Send, Loader2, Bot, User } from 'lucide-react';
import { askGemini } from '../lib/gemini';

interface Message {
  role: 'user' | 'bot';
  text: string;
}

const SUGGESTIONS = [
  'What are the symptoms of diabetes?',
  'How to reduce high blood pressure naturally?',
  'What should I eat for a healthy heart?',
  'How much water should I drink daily?',
];

export default function Chatbot() {
  const [messages, setMessages] = useState<Message[]>([
    { role: 'bot', text: 'Hello! I am MediSense AI, your personal health assistant. Ask me anything about health, symptoms, medicines, diet, or wellness. How can I help you today?' },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const send = async (text: string) => {
    if (!text.trim() || loading) return;
    const userMsg: Message = { role: 'user', text };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setLoading(true);
    try {
      const history = [...messages, userMsg].slice(-10).map(m => `${m.role === 'user' ? 'Patient' : 'MediSense AI'}: ${m.text}`).join('\n');
      const prompt = `You are MediSense AI, a helpful and empathetic healthcare assistant.\nProvide accurate, helpful health information in a friendly tone.\nKeep responses concise (2-4 sentences unless more detail is needed).\nAlways recommend consulting a doctor for serious concerns.\n\nConversation history:\n${history}\n\nPatient: ${text}\nMediSense AI:`;
      const reply = await askGemini(prompt);
      setMessages(prev => [...prev, { role: 'bot', text: reply }]);
    } catch {
      setMessages(prev => [...prev, { role: 'bot', text: 'Sorry, I could not respond right now. Please try again.' }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 py-10">
      <div className="flex items-center gap-3 mb-2">
        <div className="bg-purple-50 p-2 rounded-xl"><MessageCircle size={22} className="text-purple-600" /></div>
        <h1 className="text-2xl font-bold text-gray-900">AI Health Chatbot</h1>
      </div>
      <p className="text-gray-500 mb-6">Ask anything about health, symptoms, medicines, or wellness.</p>
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm flex flex-col" style={{ height: '520px' }}>
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {messages.map((msg, i) => (
            <div key={i} className={`flex items-start gap-3 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}>
              <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${msg.role === 'bot' ? 'bg-purple-100' : 'bg-blue-100'}`}>
                {msg.role === 'bot' ? <Bot size={16} className="text-purple-600" /> : <User size={16} className="text-blue-600" />}
              </div>
              <div className={`max-w-[78%] px-4 py-2.5 rounded-2xl text-sm leading-relaxed ${msg.role === 'bot' ? 'bg-gray-50 text-gray-800 rounded-tl-none' : 'bg-blue-600 text-white rounded-tr-none'}`}>
                {msg.text}
              </div>
            </div>
          ))}
          {loading && (
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-full bg-purple-100 flex items-center justify-center shrink-0"><Bot size={16} className="text-purple-600" /></div>
              <div className="bg-gray-50 px-4 py-3 rounded-2xl rounded-tl-none"><Loader2 size={16} className="animate-spin text-gray-400" /></div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>
        {messages.length === 1 && (
          <div className="px-5 pb-3 flex gap-2 flex-wrap">
            {SUGGESTIONS.map(s => (
              <button key={s} onClick={() => send(s)} className="text-xs bg-purple-50 text-purple-600 px-3 py-1.5 rounded-full hover:bg-purple-100 transition-colors">{s}</button>
            ))}
          </div>
        )}
        <div className="p-4 border-t border-gray-100">
          <div className="flex gap-2">
            <input value={input} onChange={e => setInput(e.target.value)} onKeyDown={e => e.key === 'Enter' && !e.shiftKey && send(input)} placeholder="Ask a health question..." className="flex-1 border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500" />
            <button onClick={() => send(input)} disabled={!input.trim() || loading} className="bg-purple-600 text-white px-4 py-2.5 rounded-xl hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"><Send size={16} /></button>
          </div>
        </div>
      </div>
      <p className="text-xs text-gray-400 text-center mt-4">Not a substitute for professional medical advice.</p>
    </div>
  );
}
