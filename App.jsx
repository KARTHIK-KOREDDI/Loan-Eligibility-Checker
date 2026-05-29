import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { useEffect } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { LanguageProvider } from './context/LanguageContext';
import { supabase } from './lib/supabase';
import Navbar from './components/Navbar';
import Landing from './pages/Landing';
import FormPage from './pages/FormPage';
import ResultsDashboard from './pages/ResultsDashboard';
import AdminDashboard from './pages/AdminDashboard';
import AuthPage from './pages/AuthPage';
import CalculatorPage from './pages/CalculatorPage';
import CoachingDashboard from './pages/CoachingDashboard';
import Chatbot from './components/Chatbot';
import './index.css';

const ProtectedRoute = ({ children }) => {
  const { user } = useAuth();
  if (!user) return <Navigate to="/auth" />;
  return children;
};

const AdminRoute = ({ children }) => {
  const { user } = useAuth();
  if (!user || user.email !== 'admin@loancheck.ai') return <Navigate to="/" />;
  return children;
};

function App() {
  useEffect(() => {
    const today = new Date().toISOString().slice(0, 10);
    
    // Prevent counting double within the same browser session
    if (sessionStorage.getItem('visited_today') !== today) {
      // 1. Fallback Local Storage visits counter
      const localVisits = JSON.parse(localStorage.getItem('local_visits') || '{}');
      localVisits[today] = (localVisits[today] || 0) + 1;
      localStorage.setItem('local_visits', JSON.stringify(localVisits));
      sessionStorage.setItem('visited_today', today);
      
      // 2. Try to update Supabase site_visits table
      supabase
        .from('site_visits')
        .select('*')
        .eq('visit_date', today)
        .single()
        .then(({ data, error }) => {
          if (error && error.code === 'PGRST116') {
            supabase.from('site_visits').insert([{ visit_date: today, count: 1 }]).then(() => {});
          } else if (data) {
            supabase
              .from('site_visits')
              .update({ count: data.count + 1 })
              .eq('visit_date', today)
              .then(() => {});
          }
        })
        .catch(err => console.warn("Supabase visits table tracking not set up:", err));
    }
  }, []);

  return (
    <LanguageProvider>
      <AuthProvider>
        <Router>
        <div className="app-container">
          <Navbar />
          <main className="main-content">
            <Routes>
              <Route path="/" element={<Landing />} />
              <Route path="/auth" element={<AuthPage />} />
              <Route path="/calculator" element={<CalculatorPage />} />
              <Route path="/apply" element={
                <ProtectedRoute><FormPage /></ProtectedRoute>
              } />
              <Route path="/results/:id" element={
                <ProtectedRoute><ResultsDashboard /></ProtectedRoute>
              } />
              <Route path="/coaching/:id" element={
                <ProtectedRoute><CoachingDashboard /></ProtectedRoute>
              } />
              <Route path="/admin" element={
                <AdminRoute><AdminDashboard /></AdminRoute>
              } />
            </Routes>
          </main>
          <Chatbot />
        </div>
      </Router>
    </AuthProvider>
    </LanguageProvider>
  );
}

export default App;
