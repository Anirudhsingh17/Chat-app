import { useState, useEffect, useRef, useMemo } from 'react';
import { socket } from '../../socket';
import { useAuth } from '../../context/AuthContext';
import axios from 'axios';
import { Send, Smile, Trash2 } from 'lucide-react';
import EmojiPicker from 'emoji-picker-react';
import { format } from 'date-fns';
const ChatWindow = ({ selectedUser, isOnline }) => {
    const [messages, setMessages] = useState([]);
    const [newMessage, setNewMessage] = useState('');
    const [showEmojiPicker, setShowEmojiPicker] = useState(false);
    const { user: currentUser } = useAuth();
    const scrollRef = useRef();
    const pickerRef = useRef();

    const conversationId = useMemo(() =>
        [currentUser._id, selectedUser._id].sort().join('_'),
        [currentUser._id, selectedUser._id]
    );

    const handleClearChat = async () => {
        if (!window.confirm('Are you sure you want to completely clear this chat history? This cannot be undone.')) return;
        try {
            await axios.delete(`http://localhost:5001/api/chat/history/${conversationId}`);
            setMessages([]);
            socket.emit('clear_chat', {
                conversationId,
                receiverId: selectedUser._id
            });
        } catch (err) {
            console.error('Error clearing chat:', err);
            alert('Failed to clear chat');
        }
    };

    const handleDeleteMessage = async (messageId) => {
        try {
            await axios.delete(`http://localhost:5001/api/chat/message/${messageId}`);
            setMessages(prev => prev.filter(m => m._id !== messageId));
            socket.emit('delete_message', {
                messageId,
                receiverId: selectedUser._id
            });
        } catch (err) {
            console.error('Error deleting message:', err);
            alert('Failed to delete message');
        }
    };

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

    // Declarative read receipts: whenever messages render, check if we need to mark any as read
    useEffect(() => {
        if (messages.length > 0) {
            markAsRead(messages);
        }
    }, [messages, selectedUser._id, conversationId]);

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
                if (prev.some(m => m._id === message._id)) return prev;
                if (message.tempId && prev.some(m => m._id === message.tempId)) {
                    return prev.map(m => m._id === message.tempId ? message : m);
                }
                if (message.tempId && prev.some(m => m.tempId === message.tempId)) {
                    return prev;
                }
                return [...prev, message];
            });
        };

        const handleMessagesRead = (data) => {
            if (data.conversationId === conversationId) {
                setMessages(prev => prev.map(m => ({
                    ...m,
                    status: m.senderId === data.readerId ? m.status : 'read'
                })));
            }
        };

        const handleMessageDeleted = (data) => {
            setMessages(prev => prev.filter(m => m._id !== data.messageId));
        };

        const handleChatCleared = (data) => {
            if (data.conversationId === conversationId) {
                setMessages([]);
            }
        };

        socket.on('receive_message', handleNewMessage);
        socket.on('messages_read', handleMessagesRead);
        socket.on('message_deleted', handleMessageDeleted);
        socket.on('chat_cleared', handleChatCleared);

        return () => {
            socket.off('receive_message', handleNewMessage);
            socket.off('messages_read', handleMessagesRead);
            socket.off('message_deleted', handleMessageDeleted);
            socket.off('chat_cleared', handleChatCleared);
        };
    }, [conversationId]);

    useEffect(() => {
        scrollRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (pickerRef.current && !pickerRef.current.contains(event.target)) {
                setShowEmojiPicker(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const onEmojiClick = (emojiObject) => {
        setNewMessage(prevInput => prevInput + emojiObject.emoji);
    };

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
            <div className="p-4 border-b border-border flex items-center bg-bg-card z-10">
                <div className="w-10 h-10 rounded-full bg-bg-main border border-border flex items-center justify-center font-bold text-primary">
                    {selectedUser.name[0].toUpperCase()}
                </div>
                <div className="ml-4 flex-1">
                    <h2 className="font-bold text-lg tracking-tight">{selectedUser.name}</h2>
                    <div className="flex items-center gap-2">
                        <span className="text-[10px] uppercase font-bold text-text-muted bg-bg-main px-1.5 py-0.5 rounded border border-border">DM</span>
                        {isOnline ? (
                            <span className="text-xs text-accent font-medium flex items-center gap-1.5">
                                <div className="w-1.5 h-1.5 bg-accent rounded-full animate-pulse"></div>
                                Online
                            </span>
                        ) : (
                            <span className="text-xs text-text-muted">Offline</span>
                        )}
                    </div>
                </div>
                <button 
                    onClick={handleClearChat}
                    className="p-2 text-text-muted hover:text-accent hover:bg-bg-main rounded-full transition-colors flex items-center gap-2 group border border-transparent hover:border-border"
                    title="Clear Chat"
                >
                    <Trash2 size={20} />
                </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-4 flex flex-col message-area">
                {messages.map((m) => (
                    <div
                        key={m._id}
                        className={`flex ${m.senderId === currentUser._id ? 'justify-end' : 'justify-start'} animate-fade-in group`}
                    >
                        <div
                            className={`max-w-[75%] px-4 py-3 relative text-[0.95rem] leading-snug flex flex-col border ${m.senderId === currentUser._id
                                ? 'bg-bg-card border-border border-r-4 border-r-accent text-white rounded-2xl rounded-tr-sm group-hover:pr-10 transition-all duration-200'
                                : 'bg-bg-card border-border border-l-4 border-l-border text-text-main rounded-2xl rounded-tl-sm'
                                }`}
                        >
                            {/* Delete Message Button for Sender */}
                            {m.senderId === currentUser._id && (
                                <button
                                    onClick={() => handleDeleteMessage(m._id)}
                                    className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 text-text-muted hover:text-accent hover:bg-bg-main rounded border border-transparent hover:border-border opacity-0 group-hover:opacity-100 transition-all z-10"
                                    title="Delete Message"
                                >
                                    <Trash2 size={14} />
                                </button>
                            )}
                            <p className="text-sm md:text-base break-words relative z-20">{m.content}</p>
                            <div className="flex items-center justify-end gap-1.5 mt-1 opacity-70">
                                <p className="text-[10px] font-medium tracking-tight">
                                    {format(new Date(m.createdAt), 'HH:mm')}
                                </p>
                                {m.senderId === currentUser._id && (
                                    <span className={`text-[11px] font-bold ${m.status === 'read' ? 'text-accent' : 'text-text-muted'}`}>
                                        {m.status === 'read' ? '✓✓' : '✓'}
                                    </span>
                                )}
                            </div>
                        </div>
                    </div>
                ))}
                <div ref={scrollRef} className="h-2" />
            </div>

            <div className="p-4 bg-bg-card/90 backdrop-blur-md border-t border-border mt-auto relative">
                {showEmojiPicker && (
                    <div ref={pickerRef} className="absolute bottom-full left-4 mb-2 shadow-2xl animate-slide-up z-50">
                        <EmojiPicker 
                            onEmojiClick={onEmojiClick} 
                            theme="dark" 
                            style={{ backgroundColor: '#141414', borderColor: '#2a2a2a' }} 
                        />
                    </div>
                )}
                <form onSubmit={handleSend} className="flex gap-3 items-center max-w-4xl mx-auto relative">
                    <button 
                        type="button" 
                        onClick={() => setShowEmojiPicker(val => !val)}
                        className="absolute left-4 text-text-muted hover:text-white transition-colors"
                    >
                        <Smile size={24} />
                    </button>
                    <input
                        type="text"
                        className="input-field flex-1 pl-12 py-3.5 rounded-full border border-border bg-bg-main transition-colors focus:border-accent"
                        placeholder={`Type a message to ${selectedUser.name}...`}
                        value={newMessage}
                        onChange={(e) => setNewMessage(e.target.value)}
                    />
                    <button type="submit" className="btn-primary rounded-full w-12 h-12 p-0 flex items-center justify-center transition-transform hover:scale-105">
                        <Send size={20} />
                    </button>
                </form>
            </div>
        </div>
    );
};

export default ChatWindow;
