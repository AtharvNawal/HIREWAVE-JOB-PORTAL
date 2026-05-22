import { useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import { useAuthStore } from '../store/useAuthStore';

export const useSocket = () => {
    const user = useAuthStore(state => state.user);
    const [socket, setSocket] = useState(null);

    useEffect(() => {
        if (user) {
            const baseUrl = import.meta.env.VITE_API_URL?.replace('/api','') || 'http://localhost:5001';
            const nextSocket = io(baseUrl, {
                withCredentials: true
            });

            nextSocket.on('connect', () => {
                nextSocket.emit('join', user._id);
                setSocket(nextSocket);
            });

            return () => {
                nextSocket.disconnect();
            };
        }

        return undefined;
    }, [user]);

    return socket;
};
