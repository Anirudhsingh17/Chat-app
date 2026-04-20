import { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useNavigate, Link } from 'react-router-dom';
import { Mail, Lock, LogIn } from 'lucide-react';
import Logo from '../Common/Logo';

const Login = () => {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const { login } = useAuth();
    const navigate = useNavigate();

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            await login(email, password);
            navigate('/');
        } catch (err) {
            alert(err.response?.data?.message || 'Login failed');
        }
    };

    return (
        <div className="h-full w-full flex items-center justify-center p-4 ">
            <div className="glass p-8 rounded-3xl w-full max-w-md shadow-2xl border border-white/10 transform transition-all hover:scale-[1.01] duration-300 rounded-lg">
                <div className="flex flex-col items-center mb-8">
                    <div className="p-4 bg-white/5 rounded-2xl mb-4 shadow-inner border border-white/5">
                        <Logo size={60} />
                    </div>
                    <h1 className="text-4xl font-extrabold tracking-tighter text-white">Chatify</h1>
                    <p className="text-text-muted text-sm mt-1 font-medium">Connect instantly, everywhere</p>
                </div>
                <h2 className="text-2xl font-bold mb-6 text-center text-white/90">Welcome Back</h2>
                <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium mb-1 text-text-muted">Email Address</label>
                        <div className="relative">
                            <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" size={18} />
                            <input
                                type="email"
                                className="input-field pl-10"
                                placeholder="name@example.com"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                required
                            />
                        </div>
                    </div>
                    <div>
                        <label className="block text-sm font-medium mb-1 text-text-muted">Password</label>
                        <div className="relative">
                            <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" size={18} />
                            <input
                                type="password"
                                className="input-field pl-10"
                                placeholder="••••••••"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                required
                            />
                        </div>
                    </div>
                    <button type="submit" className="btn-primary w-full mt-6">
                        <LogIn size={20} className="mr-2" />
                        Sign In
                    </button>
                </form>
                <p className="mt-4 text-center text-sm text-text-muted">
                    Don't have an account? <Link to="/signup" className="text-primary hover:underline">Sign up</Link>
                </p>
            </div>
        </div>
    );
};

export default Login;
