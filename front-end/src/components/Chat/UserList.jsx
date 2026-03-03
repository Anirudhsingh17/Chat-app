import { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../../context/AuthContext';
import { socket } from '../../socket';

const UserList = ({ onSelectUser, selectedUser, onTotalUnreadChange }) => {
    const [users, setUsers] = useState([]);
    const [onlineUsers, setOnlineUsers] = useState([]);
    const { user: currentUser } = useAuth();

    const fetchUsers = async () => {
        try {
            const { data } = await axios.get('http://localhost:5001/api/chat/users');
            setUsers(data);
            if (onTotalUnreadChange) {
                const total = data.reduce((sum, u) => sum + (u.unreadCount || 0), 0);
                onTotalUnreadChange(total);
            }
        } catch (err) {
            console.error('Error fetching users:', err);
        }
    };

    useEffect(() => {
        fetchUsers();

        const handleOnlineUsers = (onlineIds) => {
            console.log('Frontend: Received online users:', onlineIds);
            setOnlineUsers(onlineIds);
        };

        const handleConnect = () => {
            console.log('Frontend: Socket connected, getting online users');
            socket.emit('get_online_users');
        };

        socket.on('online_users', handleOnlineUsers);
        socket.on('connect', handleConnect);

        // Request initial list if socket is already connected
        if (socket.connected) {
            handleConnect();
        }

        const handleRefresh = (data) => {
            fetchUsers();
        };

        socket.on('receive_message', handleRefresh);
        socket.on('messages_read', handleRefresh);
        socket.on('update_unread', handleRefresh);

        return () => {
            socket.off('online_users', handleOnlineUsers);
            socket.off('connect', handleConnect);
            socket.off('receive_message', handleRefresh);
            socket.off('messages_read', handleRefresh);
            socket.off('update_unread', handleRefresh);
        };
    }, []);

    return (
        <div className="flex-1 overflow-y-auto py-2">
            <div className="px-4 py-2 mb-2">
                <p className="text-xs font-bold text-text-muted uppercase tracking-widest pl-2">Contacts</p>
            </div>
            {users.length === 0 ? (
                <div className="p-8 text-center text-text-muted text-sm italic">
                    No other users found
                </div>
            ) : (
                users.map((u) => (
                    <div
                        key={u._id}
                        onClick={() => onSelectUser(u)}
                        className={`user-item flex items-center p-4 cursor-pointer transition-all ${selectedUser?._id === u._id ? 'user-item-active' : 'hover:bg-bg-main'
                            }`}
                    >
                        <div className="relative">
                            <div className="w-12 h-12 rounded-full bg-bg-main flex items-center justify-center font-bold text-lg text-primary border border-border shadow-inner">
                                {u.name[0].toUpperCase()}
                            </div>
                            {onlineUsers.includes(u._id) && (
                                <div className="absolute bottom-0 right-0 w-3.5 h-3.5 bg-accent rounded-full border-2 border-bg-card shadow-sm"></div>
                            )}
                        </div>
                        <div className="ml-4 flex-1">
                            <div className="flex justify-between items-center">
                                <h3 className="font-semibold text-sm tracking-tight text-white">{u.name}</h3>
                                <div className="flex flex-col items-end">
                                    {onlineUsers.includes(u._id) && (
                                        <span className="text-[10px] uppercase font-bold text-accent tracking-tighter animate-pulse mb-1">Online</span>
                                    )}
                                    {u.unreadCount > 0 && (
                                        <span className="bg-primary text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full shadow-lg animate-fade-in">
                                            {u.unreadCount}
                                        </span>
                                    )}
                                </div>
                            </div>
                            <p className="text-xs text-text-muted mt-0.5">
                                {onlineUsers.includes(u._id) ? 'Available' : 'Currently away'}
                            </p>
                        </div>
                    </div>
                ))
            )}
        </div>
    );
};

export default UserList;
