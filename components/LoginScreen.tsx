import React, { useState, useContext } from 'react';
import { UserContext } from '../context/UserContext';
import { SparklesIcon } from './icons/Icons';

const LoginScreen: React.FC = () => {
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const userContext = useContext(UserContext);

    if (!userContext) {
        return <div>Loading...</div>; // Or some error state
    }
    
    const { login } = userContext;

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        if (!login(username, password)) {
            setError('Invalid username or password.');
        }
    };

    return (
        <div className="flex items-center justify-center h-screen bg-[#1e2025]">
            <div className="w-full max-w-sm p-8 space-y-8 bg-[#262930] rounded-2xl shadow-lg">
                <div className="text-center">
                    <div className="flex justify-center items-center gap-2 mb-2">
                         <SparklesIcon />
                         <h1 className="text-2xl font-bold text-white">LDC DESIGN TOOL</h1>
                    </div>
                    <p className="text-gray-400">Please sign in to continue</p>
                </div>
                <form className="space-y-6" onSubmit={handleSubmit}>
                    <div>
                        <label className="text-sm font-bold text-gray-400 block mb-2">Username</label>
                        <input
                            type="text"
                            value={username}
                            onChange={(e) => setUsername(e.target.value)}
                            className="w-full p-3 text-white bg-gray-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                            placeholder="basic / plus / premium"
                        />
                    </div>
                    <div>
                        <label className="text-sm font-bold text-gray-400 block mb-2">Password</label>
                        <input
                            type="password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            className="w-full p-3 text-white bg-gray-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                            placeholder="pass"
                        />
                    </div>
                    {error && <p className="text-red-400 text-sm text-center">{error}</p>}
                    <button type="submit" className="w-full py-3 px-4 bg-blue-600 hover:bg-blue-700 rounded-lg text-white font-semibold transition-colors">
                        Login
                    </button>
                </form>
            </div>
        </div>
    );
};

export default LoginScreen;
