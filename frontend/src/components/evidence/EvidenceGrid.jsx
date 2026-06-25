import { motion } from 'framer-motion';
import EvidenceCard from './EvidenceCard';

const EvidenceGrid = ({ items, onRefresh }) => {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 mt-4">
      {items.map((item, i) => (
        <motion.div key={item.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
          <EvidenceCard evidence={item} onRefresh={onRefresh} />
        </motion.div>
      ))}
    </div>
  );
};
export default EvidenceGrid;
