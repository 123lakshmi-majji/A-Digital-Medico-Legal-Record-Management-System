import { motion } from 'framer-motion';

const StatsCard = ({ title, value, icon, trend, color }) => {
  const colorClasses = {
    primary: 'from-blue-500 to-blue-600',
    secondary: 'from-teal-500 to-teal-600',
    teal: 'from-emerald-500 to-teal-500',
    warning: 'from-orange-500 to-amber-600'
  };
  return (
    <motion.div whileHover={{ y: -5 }} className="bg-gradient-to-br rounded-2xl shadow-md p-6 text-white transition-all" style={{ backgroundImage: `linear-gradient(135deg, ${colorClasses[color]})` }}>
      <div className="flex justify-between items-start">
        <div><p className="text-sm opacity-90">{title}</p><p className="text-3xl font-bold mt-1">{value}</p></div>
        <div className="p-2 bg-white/20 rounded-full">{icon}</div>
      </div>
      <div className="mt-4 text-sm"><span className="font-medium">{trend}</span> from last month</div>
    </motion.div>
  );
};
export default StatsCard;
