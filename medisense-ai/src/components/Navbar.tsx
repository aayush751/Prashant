import { Link, useLocation } from 'react-router-dom';
import { Activity, MessageCircle, FileText, LayoutDashboard } from 'lucide-react';

const links = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/symptom-checker', label: 'Symptom Checker', icon: Activity },
  { to: '/report-analyzer', label: 'Report Analyzer', icon: FileText },
  { to: '/chatbot', label: 'Health Chatbot', icon: MessageCircle },
];

export default function Navbar() {
  const { pathname } = useLocation();
  return (
    <nav className="bg-white border-b border-gray-200 sticky top-0 z-50 shadow-sm">
      <div className="max-w-6xl mx-auto px-4 flex items-center justify-between h-16">
        <Link to="/" className="flex items-center gap-2 font-bold text-xl text-blue-600">
          <Activity size={26} /> MediSense AI
        </Link>
        <div className="flex gap-1">
          {links.map(({ to, label, icon: Icon }) => (
            <Link
              key={to}
              to={to}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors
                ${pathname === to ? 'bg-blue-50 text-blue-600' : 'text-gray-600 hover:bg-gray-100'}`}
            >
              <Icon size={16} /> {label}
            </Link>
          ))}
        </div>
      </div>
    </nav>
  );
}
