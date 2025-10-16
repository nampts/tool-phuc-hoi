import React, { createContext, useState, ReactNode, useMemo } from 'react';
import { type User, type UserRole } from '../types';

// Hardcoded user credentials for demonstration
const users: Record<string, { pass: string, role: UserRole }> = {
    'basic': { pass: '12345', role: 'basic' },
    'plus': { pass: '25251325', role: 'plus' },
    'premium': { pass: '13579', role: 'premium' },
};

const usageLimits: Record<UserRole, number | null> = {
    basic: 60,
    plus: 500,
    premium: null, // Unlimited
};

interface UserContextType {
    currentUser: User | null;
    usageCount: number;
    login: (username: string, pass: string) => boolean;
    logout: () => void;
    incrementUsage: (count: number) => void;
    hasReachedLimit: (additionalCount?: number) => boolean;
    limit: number | null;
}

export const UserContext = createContext<UserContextType | undefined>(undefined);

export const UserProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
    const [currentUser, setCurrentUser] = useState<User | null>(null);
    const [usageCount, setUsageCount] = useState<number>(0);

    const login = (username: string, pass: string): boolean => {
        const userRecord = users[username.toLowerCase()];
        if (userRecord && userRecord.pass === pass) {
            setCurrentUser({ username, role: userRecord.role });
            setUsageCount(0); // Reset usage on login
            return true;
        }
        return false;
    };

    const logout = () => {
        setCurrentUser(null);
        setUsageCount(0);
    };

    const incrementUsage = (count: number) => {
        if (currentUser?.role !== 'premium') {
            setUsageCount(prev => prev + count);
        }
    };
    
    const limit = useMemo(() => currentUser ? usageLimits[currentUser.role] : null, [currentUser]);

    const hasReachedLimit = (additionalCount = 1): boolean => {
        if (!currentUser || !limit) {
            return false; // Unlimited (premium) or not logged in
        }
        return usageCount + additionalCount > limit;
    };


    const value = {
        currentUser,
        usageCount,
        login,
        logout,
        incrementUsage,
        hasReachedLimit,
        limit,
    };

    return (
        <UserContext.Provider value={value}>
            {children}
        </UserContext.Provider>
    );
};
