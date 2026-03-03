import { useState, useEffect, useRef, useMemo } from 'react';
import { socket } from '../../socket';
import { useAuth } from '../../context/AuthContext';
import axios from 'axios';
import { Send } from 'lucide-react';

const ChatWindow = ({ selectedUser }) => {
    const [messages, setMessages] = useState([]);
    const [newMessage, setNewMessage] = useState('');
    const { user: currentUser } = useAuth();
    const scrollRef = useRef();

    const conversationId = useMemo(() =>
        [currentUser._id, selectedUser._id].sort().join('_'),
        [currentUser._id, selectedUser._id]
    );

    const markAsRead = async (messagesList = messages) => {
        const hasUnread = messagesList.some(m =>
            m.senderId === selectedUser._id && m.status !== 'read'
        );
        if (!hasUnread) return;

        try {
            await axios.post(`http://localhost:5001/api/chat/read/${conversationId}`);
            socket.emit('mark_read', {
                conversationId,
                senderId: selectedUser._id,
                receiverId: currentUser._id
            });
        } catch (err) {
            console.error('Error marking as read:', err);
        }
    };

    useEffect(() => {
        const fetchHistory = async () => {
            try {
                const { data } = await axios.get(`http://localhost:5001/api/chat/history/${conversationId}`);
                setMessages(data);
                markAsRead(data);
            } catch (err) {
                console.error('Error fetching history:', err);
            }
        };
        fetchHistory();

        const handleNewMessage = (message) => {
            if (message.conversationId !== conversationId) return;

            setMessages((prev) => {
                // 1. If we already have this specific message by its database ID, skip
                if (prev.some(m => m._id === message._id)) {
                    return prev;
                }

                // 2. If this is our own message coming back (tempId match), replace the optimistic one
                if (message.tempId && prev.some(m => m._id === message.tempId)) {
                    return prev.map(m => m._id === message.tempId ? message : m);
                }

                // 3. Otherwise, check again for duplication by temporary ID (if we are the sender)
                // This is a safety check for rapid consecutive emissions
                if (message.tempId && prev.some(m => m.tempId === message.tempId)) {
                    return prev;
                }

                // 4. Truly new message (from other user), add it
                const newList = [...prev, message];
                markAsRead(newList);
                return newList;
            });
        };

        socket.on('receive_message', handleNewMessage);

        socket.on('messages_read', (data) => {
            if (data.conversationId === conversationId) {
                setMessages(prev => prev.map(m => ({
                    ...m,
                    status: m.senderId === data.readerId ? m.status : 'read'
                })));
            }
        });

        return () => {
            socket.off('receive_message', handleNewMessage);
            socket.off('messages_read');
        };
    }, [conversationId]);

    useEffect(() => {
        scrollRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

    const handleSend = async (e) => {
        e.preventDefault();
        if (!newMessage.trim()) return;

        const tempId = `temp-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
        const messageData = {
            _id: tempId,
            conversationId,
            senderId: currentUser._id,
            receiverId: selectedUser._id,
            content: newMessage,
            status: 'sent',
            createdAt: new Date().toISOString()
        };

        setMessages(prev => [...prev, messageData]);

        socket.emit('send_message', {
            conversationId,
            senderId: currentUser._id,
            receiverId: selectedUser._id,
            content: newMessage,
            tempId: tempId
        });

        setNewMessage('');
    };

    return (
        <div className="flex-1 flex flex-col h-full bg-bg-main relative">
            <div className="p-4 border-b border-border flex items-center bg-bg-card shadow-sm z-10">
                <div className="w-10 h-10 rounded-full bg-primary flex items-center justify-center font-bold text-white shadow-md">
                    {selectedUser.name[0].toUpperCase()}
                </div>
                <div className="ml-4 flex-1">
                    <h2 className="font-bold text-lg tracking-tight">{selectedUser.name}</h2>
                    <div className="flex items-center gap-2">
                        <span className="text-[10px] uppercase font-bold text-text-muted bg-bg-main px-1.5 py-0.5 rounded border border-border">DM</span>
                        <span className="text-xs text-text-muted">Chat active</span>
                    </div>
                </div>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-4 flex flex-col message-area">
                {messages.map((m) => (
                    <div
                        key={m._id}
                        className={`flex ${m.senderId === currentUser._id ? 'justify-end' : 'justify-start'} animate-fade-in`}
                    >
                        <div
                            className={`message-bubble ${m.senderId === currentUser._id
                                    ? 'bg-primary message-sent shadow-lg'
                                    : 'bg-bg-card message-received'
                                }`}
                        >
                            <p className="text-sm md:text-base leading-relaxed">{m.content}</p>
                            <div className="flex items-center justify-end gap-1.5 mt-1.5">
                                <p className="text-[10px] opacity-60 font-medium">
                                    {new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                </p>
                                {m.senderId === currentUser._id && (
                                    <span className={`text-[11px] font-bold ${m.status === 'read' ? 'text-accent drop-shadow-sm' : 'opacity-30'}`}>
                                        {m.status === 'read' ? '✓✓' : '✓'}
                                    </span>
                                )}
                            </div>
                        </div>
                    </div>
                ))}
                <div ref={scrollRef} />
            </div>

            <div className="p-4 bg-bg-card border-t border-border mt-auto">
                <form onSubmit={handleSend} className="flex gap-3 items-center max-w-4xl mx-auto">
                    <input
                        type="text"
                        className="input-field flex-1 glass py-3"
                        placeholder={`Type a message to ${selectedUser.name}...`}
                        value={newMessage}
                        onChange={(e) => setNewMessage(e.target.value)}
                    />
                    <button type="submit" className="btn-primary rounded-full w-12 h-12 p-0 flex items-center justify-center shadow-lg hover:rotate-6 transition-transform">
                        <Send size={20} />
                    </button>
                </form>
            </div>
        </div>
    );
};

export default ChatWindow;
