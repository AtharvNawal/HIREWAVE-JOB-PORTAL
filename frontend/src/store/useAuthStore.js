import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export const useAuthStore = create(
    persist(
        (set) => ({
            user: null,
            token: null,
            isAuthenticated: false,

            // Login action
            login: (userData, token) => {
                set({
                    user: userData,
                    token: token,
                    isAuthenticated: true,
                });
            },

            // Update user profile details dynamically
            updateUser: (updatedData) => {
                set((state) => ({
                    ...state,
                    user: { ...state.user, ...updatedData }
                }));
            },

            // Logout action
            logout: () => {
                set({
                    user: null,
                    token: null,
                    isAuthenticated: false,
                });
                
                // Optionally clear other caches like React Query here if required
            },
        }),
        {
            name: 'hirewave-auth-storage', // Key used in local storage
        }
    )
);