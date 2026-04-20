import { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../../context/AuthContext';
import { socket } from '../../socket';

const UserList = ({ onSelectUser, selectedUser, onTotalUnreadChange, onlineUsers = [] }) => {
    const [users, setUsers] = useState([]);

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

        const handleConnect = () => {
            console.log('UserList: Socket connected');
            // get_online_users is now handled by ChatMain.jsx upon connect to ensure timing
        };

        socket.on('connect', handleConnect);

        const handleRefresh = () => {
            console.log('UserList: Refreshing due to socket event');
            fetchUsers();
        };

        socket.on('receive_message', handleRefresh);
        socket.on('messages_read', handleRefresh);
        socket.on('update_unread', handleRefresh);

        return () => {
            socket.off('connect', handleConnect);
            socket.off('receive_message', handleRefresh);
            socket.off('messages_read', handleRefresh);
            socket.off('update_unread', handleRefresh);
        };
    }, []);

    return (
        <div className="flex-1 overflow-y-auto py-2 scrollbar-thin scrollbar-thumb-border scrollbar-track-transparent hover:scrollbar-thumb-text-muted">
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
                        className={`user-item flex items-center p-4 cursor-pointer transition-all border-l-4 ${selectedUser?._id === u._id ? 'bg-bg-card border-accent' : 'border-transparent hover:bg-bg-card'
                            }`}
                    >
                        <div className="relative">
                            <div className="w-12 h-12 rounded-full bg-bg-card flex items-center justify-center font-bold text-lg text-primary border border-border shadow-inner">
                                {u.name[0].toUpperCase()}
                            </div>
                            {onlineUsers.includes(u._id) && (
                                <div className="absolute bottom-0 right-0 w-3 h-3 bg-accent rounded-full border-2 border-bg-main shadow-sm"></div>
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
                                        <div className="flex items-center justify-center min-w-[22px] h-[22px] bg-accent text-bg-main text-[10px] font-extrabold px-1 rounded-full animate-fade-in translate-y-[-2px]">
                                            {u.unreadCount}
                                        </div>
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
