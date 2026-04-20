import { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import UserList from './UserList';
import ChatWindow from './ChatWindow';
import { LogOut, User, MessageCircle } from 'lucide-react';
import { socket } from '../../socket';
import Logo from '../Common/Logo';

const ChatMain = () => {
    const [selectedUser, setSelectedUser] = useState(null);
    const [totalUnread, setTotalUnread] = useState(0);
    const [onlineUsers, setOnlineUsers] = useState([]);
    const { user, logout } = useAuth();

    useEffect(() => {
        if (!user) return;

        const handleConnect = () => {
            console.log('Frontend: Socket connected and joining room:', user._id);
            socket.emit('join', user._id);
        };

        // Attach connect listener
        socket.on('connect', handleConnect);

        // If already connected, manual join (since connect event already fired)
        if (socket.connected) {
            handleConnect();
        } else {
            socket.connect();
        }

        const handleOnlineUsers = (onlineIds) => {
            console.log('Frontend: Received online users:', onlineIds);
            setOnlineUsers(onlineIds);
        };

        socket.on('online_users', handleOnlineUsers);

        return () => {
            console.log('Frontend: Socket disconnecting');
            socket.off('connect', handleConnect);
            socket.off('online_users', handleOnlineUsers);
            socket.disconnect();
        };
    }, [user]);

    return (
        <div className="flex h-screen overflow-hidden bg-bg-main">
            {/* Sidebar - User Info & UserList */}
            <div className="flex flex-col h-full border-r border-border min-w-80 bg-bg-card">
                {/* Current User Header */}
                <div className="p-4 border-b border-border flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-accent flex items-center justify-center font-bold text-white shadow-lg">
                            {user.name[0].toUpperCase()}
                        </div>
                        <div>
                            <p className="font-bold text-sm tracking-wide">{user.name}</p>
                            <div className="flex items-center gap-1">
                                <div className="w-2 h-2 rounded-full bg-accent animate-pulse"></div>
                                <span className="text-xs text-text-muted">Online</span>
                            </div>
                        </div>
                    </div>
                    <button onClick={logout} className="p-2 hover:bg-bg-main rounded-full text-text-muted hover:text-white transition-all" title="Logout">
                        <LogOut size={20} />
                    </button>
                </div>

                <div className="p-5 flex items-center justify-between border-b border-border bg-bg-main/30">
                    <div className="flex items-center gap-3">
                        <Logo size={40} className="rotate-3 drop-shadow-lg" />
                        <div>
                            <h2 className="font-extrabold text-xl tracking-tighter text-white">Chatify</h2>
                            <p className="text-[10px] text-text-muted uppercase font-bold tracking-widest leading-none">Messenger</p>
                        </div>
                    </div>
                    {totalUnread > 0 && (
                        <div className="relative">
                            <div className="absolute -top-1 -right-1 w-2 h-2 bg-accent rounded-full animate-ping"></div>
                            <div className="bg-accent text-bg-main text-[10px] font-extrabold min-w-[22px] h-[22px] flex items-center justify-center px-1.5 rounded-lg">
                                {totalUnread}
                            </div>
                        </div>
                    )}
                </div>

                <UserList
                    onSelectUser={setSelectedUser}
                    selectedUser={selectedUser}
                    onTotalUnreadChange={setTotalUnread}
                    onlineUsers={onlineUsers}
                />
            </div>

            {/* Main Chat Area */}
            {selectedUser ? (
                <ChatWindow 
                    selectedUser={selectedUser} 
                    isOnline={onlineUsers.includes(selectedUser._id)}
                />
            ) : (
                <div className="flex-1 flex flex-col items-center justify-center bg-bg-main relative p-8">
                    {/* Hero Section */}
                    <div className="glass p-12 w-full max-w-lg flex flex-col items-center animate-fade-in border-border rounded-[40px]">
                        <div className="mb-10 p-6 bg-bg-card border border-border rounded-3xl relative group flex items-center justify-center">
                            <Logo size={140} className="group-hover:scale-105 transition-transform duration-500 ease-out" />
                            <div className="absolute inset-0 brand-shimmer rounded-3xl opacity-20"></div>
                        </div>

                        <h2 className="text-4xl font-extrabold text-white tracking-tight mb-4 text-center">Chatify for Web</h2>
                        <p className="text-text-muted text-center max-w-sm mb-10 leading-relaxed text-lg">
                            Send and receive messages in real-time. Connect with your team instantly from any device.
                        </p>

                        <div className="btn-primary px-10 py-4 rounded-2xl text-lg font-bold cursor-default">
                            Get Started
                        </div>
                    </div>

                    {/* Bottom Features (WhatsApp style) */}
                    <div className="absolute bottom-8 flex items-center justify-center gap-2 text-text-muted text-sm opacity-70">
                        <svg viewBox="0 0 24 24" width="16" height="16" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-lock"><rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
                        <span>End-to-end encrypted messages</span>
                    </div>
                </div>
            )}
        </div>
    );
};

export default ChatMain;
