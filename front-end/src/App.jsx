import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Login from './components/Auth/Login';
import Signup from './components/Auth/Signup';
import ChatMain from './components/Chat/ChatMain';

const ProtectedRoute = ({ children }) => {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" />;
  return children;
};

import BackgroundLogo from './components/Common/BackgroundLogo';

function App() {
  return (
    <AuthProvider>
      <Router>
        <div className="h-screen w-full bg-bg-main text-text-main relative overflow-hidden flex flex-col">
          <BackgroundLogo />
          <main className="flex-1 relative z-10 flex flex-col h-full">
            <Routes>
              <Route path="/login" element={<Login />} />
              <Route path="/signup" element={<Signup />} />
              <Route
                path="/"
                element={
                  <ProtectedRoute>
                    <ChatMain />
                  </ProtectedRoute>
                }
              />
            </Routes>
          </main>
        </div>
      </Router>
    </AuthProvider>
  );
}

export default App;
