import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft } from 'lucide-react';
import { useTranslation } from 'react-i18next';
// import LanguageSwitcher from '../../components/LanguageSwitcher';  // Remove if global
import { portalRoles } from '../../utils/publicContent';

const roleOrder = ['admin', 'doctor', 'patient', 'legal'];

const RoleSelection = () => {
  const navigate = useNavigate();
  const { t } = useTranslation();

  const doctorImage = 'https://images.pexels.com/photos/40568/medical-appointment-doctor-healthcare-40568.jpeg?w=800&auto=compress&cs=tinysrgb';

  return (
    <main
      className="relative min-h-screen overflow-hidden"
      style={{
        backgroundImage: `url('https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?w=2000&auto=format&fit=crop&q=80')`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundAttachment: 'fixed',
        backgroundColor: '#e2e8f0'
      }}
    >
      <div
        className="absolute inset-0"
        style={{ background: 'rgba(250, 250, 250, 0.25)' }}
      />

      <button
        onClick={() => navigate('/')}
        className="fixed top-6 left-6 z-50 flex items-center gap-2 rounded-full bg-white/80 px-4 py-2 text-sm font-semibold text-slate-700 shadow-lg backdrop-blur-md transition hover:bg-white hover:shadow-xl dark:bg-slate-900/80 dark:text-white dark:hover:bg-slate-900"
        aria-label={t('go_to_home')}
      >
        <ArrowLeft className="h-4 w-4" />
        {t('back')}
      </button>

      {/* Language Switcher is now placed globally in App.js – remove duplicate from here */}
      {/* <div className="fixed top-6 right-6 z-50"><LanguageSwitcher /></div> */}

      <div className="relative mx-auto max-w-[1400px] px-6 lg:px-8 py-20">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="text-center mb-16"
        >
          <p className="text-sm font-semibold uppercase tracking-wider text-slate-700 mb-4">
            {t('portal_access')}
          </p>
          <h1 className="text-5xl lg:text-6xl font-bold text-slate-900 mb-6">
            {t('select_portal')}
          </h1>
          <p className="text-lg text-slate-700 max-w-3xl mx-auto leading-relaxed">
            {t('portal_description', 'Secure role-based access to the Digital Medico-Legal Record Management System. Select your portal and continue with enterprise-grade authentication.')}
          </p>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 auto-rows-fr">
          {roleOrder.map((roleKey, index) => {
            const portal = portalRoles[roleKey];
            const imageUrl = roleKey === 'doctor' ? doctorImage : portal.image;

            return (
              <motion.div
                key={roleKey}
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: index * 0.08 }}
                className="h-full"
              >
                <motion.div
                  whileHover={{ y: -10, scale: 1.02 }}
                  transition={{ duration: 0.3 }}
                  className="overflow-hidden rounded-[30px] shadow-2xl h-full flex flex-col"
                >
                  <div className="shrink-0 overflow-hidden">
                    <img
                      src={imageUrl}
                      alt={portal.label}
                      className="w-full h-[200px] object-cover transition-transform duration-500 hover:scale-105"
                      style={{ marginBottom: '-30px' }}
                      onError={(e) => {
                        e.target.src = 'https://placehold.co/800x600/4f46e5/white?text=Doctor';
                      }}
                    />
                  </div>

                  <div
                    className="p-6 flex flex-col flex-1"
                    style={{
                      background: 'rgba(211, 207, 207, 0.88)',
                      backdropFilter: 'blur(20px)',
                      WebkitBackdropFilter: 'blur(20px)',
                      borderTop: '1px solid rgba(160, 151, 151, 0.5)',
                      boxShadow: '0 -10px 30px rgba(15,23,42,0.08)',
                      paddingTop: 'calc(30px + 1.5rem)'
                    }}
                  >
                    <div
                      className="inline-flex items-center gap-2 px-3 py-2 rounded-lg w-fit mb-4"
                      style={{
                        backgroundColor: `${portal.accentHex}15`,
                        border: `1px solid ${portal.accentHex}30`
                      }}
                    >
                      <portal.icon className="h-4 w-4" style={{ color: portal.accentHex }} />
                      <span className="text-xs font-semibold text-slate-700">
                        {roleKey === 'legal' ? t('legal_authority') : portal.label}
                      </span>
                    </div>

                    <div className="flex-1">
                      <h3 className="text-xl font-bold text-slate-900 mb-3">
                        {portal.label}
                      </h3>
                      <p className="text-sm text-slate-600 leading-relaxed">
                        {portal.description}
                      </p>
                    </div>

                    <div className="mt-auto pt-5 border-t border-slate-200">
                      <div className="flex items-center gap-3 mb-4">
                        <div
                          className="h-10 w-10 rounded-xl flex items-center justify-center"
                          style={{ backgroundColor: `${portal.accentHex}18` }}
                        >
                          <portal.icon className="h-5 w-5" style={{ color: portal.accentHex }} />
                        </div>
                        <span className="text-sm text-slate-600">
                          {portal.environment || t('secure_access_portal')}
                        </span>
                      </div>

                      <Link to={`/login/${roleKey}`}>
                        <button
                          type="button"
                          className="w-full py-3 rounded-xl font-semibold text-white transition-all duration-300 hover:scale-[1.02]"
                          style={{
                            background: `linear-gradient(135deg, ${portal.accentHex}, ${portal.accentHex}dd)`,
                            boxShadow: `0 12px 24px ${portal.accentHex}40`
                          }}
                        >
                          {t('enter_portal')} →
                        </button>
                      </Link>
                    </div>
                  </div>
                </motion.div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </main>
  );
};                                                                                

export default RoleSelection;
