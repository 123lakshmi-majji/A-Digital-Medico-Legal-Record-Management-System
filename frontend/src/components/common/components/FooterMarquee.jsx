import { Phone, Heart, Shield, AlertTriangle } from 'lucide-react';

const FooterMarquee = () => {
  const helplineNumbers = [
    { name: 'Emergency', number: '102', icon: Heart, color: 'text-red-300' },
    { name: 'Police', number: '100', icon: Shield, color: 'text-blue-300' },
    { name: 'Hospital', number: '+91-80-12345678', icon: Phone, color: 'text-emerald-300' },
    { name: 'Legal Aid', number: '15100', icon: AlertTriangle, color: 'text-amber-300' },
    { name: 'Ambulance', number: '108', icon: Heart, color: 'text-red-300' },
    { name: 'Women Helpline', number: '1091', icon: Shield, color: 'text-pink-300' }
  ];

  return (
    <div className="w-full overflow-hidden rounded-xl mt-8">
      <div className="bg-gradient-to-r from-green-700 to-green-800 py-3">
        <div className="animate-marquee whitespace-nowrap flex items-center gap-8">
          {[...helplineNumbers, ...helplineNumbers].map((item, idx) => (
            <div key={idx} className="inline-flex items-center gap-2 px-4">
              <item.icon className={`h-4 w-4 ${item.color}`} />
              <span className="text-sm font-medium text-white">{item.name}:</span>
              <span className="text-sm text-gray-200 font-mono">{item.number}</span>
            </div>
          ))}
        </div>
      </div>
      <style>{`
        @keyframes marquee {
          0% { transform: translateX(0); }
          100% { transform: translateX(-50%); }
        }
        .animate-marquee {
          animation: marquee 25s linear infinite;
          display: inline-flex;
        }
      `}</style>
    </div>
  );
};

export default FooterMarquee;
