import { BrowserRouter as Router } from 'react-router-dom';
import { Toaster } from './components/ui/toaster';
import AppRoutes from './routes/AppRoutes';
import LanguageSwitcher from './components/LanguageSwitcher';
import ThemeToggle from './components/ThemeToggle';
import GoogleTranslate from './components/GoogleTranslate';
import AIChatbot from './components/AIChatbot';
import { ReportProvider } from './context/ReportContext';   // 👈 import the context provider

function App() {
  return (
    <ReportProvider>   {/* 👈 wrap everything with ReportProvider */}
      <Router>
        {/* Hidden Google Translate Widget */}
        <GoogleTranslate />

        {/* Top Right Controls */}
        <div className="fixed top-4 right-4 z-50 flex items-center gap-2">
          <LanguageSwitcher />
          <ThemeToggle />
        </div>

        {/* Routes */}
        <AppRoutes />

        {/* Toast Notifications */}
        <Toaster />

        {/* AI Chatbot – floating button + modal */}
        <AIChatbot />
      </Router>
    </ReportProvider>
  );
}

export default App;