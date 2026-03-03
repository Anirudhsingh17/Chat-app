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
    const { user, logout } = useAuth();

    useEffect(() => {
        if (user) {
            socket.connect();
            console.log('Frontend: Socket connecting and joining room:', user._id);
            socket.emit('join', user._id);
        }
        return () => {
            console.log('Frontend: Socket disconnecting');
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
                            <span className="bg-primary text-white text-[10px] font-bold px-2 py-1 rounded-lg shadow-lg">
                                {totalUnread}
                            </span>
                        </div>
                    )}
                </div>

                <UserList
                    onSelectUser={setSelectedUser}
                    selectedUser={selectedUser}
                    onTotalUnreadChange={setTotalUnread}
                />
            </div>

            {/* Main Chat Area */}
            {selectedUser ? (
                <ChatWindow selectedUser={selectedUser} />
            ) : (
                <div className="flex-1 flex flex-col items-center justify-center bg-bg-main relative p-8">
                    {/* Hero Section */}
                    <div className="glass p-12 rounded-[40px] w-full max-w-lg flex flex-col items-center shadow-2xl border border-white/5 animate-fade-in">
                        <div className="mb-10 p-6 bg-gradient-to-br from-bg-card to-bg-main rounded-3xl shadow-xl relative group">
                            <Logo size={140} className="group-hover:scale-105 transition-transform duration-500 ease-out" />
                            <div className="absolute inset-0 brand-shimmer rounded-3xl opacity-20"></div>
                        </div>

                        <h2 className="text-4xl font-extrabold text-white tracking-tight mb-4 text-center">Chatify for Web</h2>
                        <p className="text-text-muted text-center max-w-sm mb-10 leading-relaxed text-lg">
                            Send and receive messages in real-time. Connect with your team instantly from any device.
                        </p>

                        <div className="btn-primary px-10 py-4 rounded-2xl text-lg font-bold shadow-xl shadow-primary/30 hover:shadow-primary/50 transition-all active:scale-95 cursor-default">
                            Get Started
                        </div>
                    </div>

                    {/* Bottom Features (WhatsApp style) */}

                </div>
            )}
        </div>
    );
};

export default ChatMain;
