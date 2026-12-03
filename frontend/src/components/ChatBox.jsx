import { useState, useEffect, useContext, useRef } from 'react';
import { motion } from 'framer-motion';
import axios from 'axios';
import { AuthContext } from '../context/AuthContext';
import { X, Send, MessageSquare, Loader2, ChevronDown, ChevronUp } from 'lucide-react';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'https://part-time-job.onrender.com';

const ChatBox = ({ jobId, homeownerId, applicantId, onClose, jobTitle }) => {
  const { user } = useContext(AuthContext);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [isMinimized, setIsMinimized] = useState(false);
  const [sendError, setSendError] = useState('');
  const messagesEndRef = useRef(null);

  const currentUserId = user?._id || user?.id;
  const otherUserId = currentUserId === homeownerId ? applicantId : homeownerId;

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    let active = true;

    const loadMessages = async () => {
      try {
        const res = await axios.get(
          `${API_BASE_URL}/api/messages/${jobId}/${currentUserId}/${otherUserId}`
        );
        if (active) {
          setMessages(Array.isArray(res.data) ? res.data : []);
        }
      } catch (err) {
        console.error('Error fetching messages:', err);
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    loadMessages();
    const interval = setInterval(loadMessages, 3000);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [jobId, currentUserId, otherUserId]);

  useEffect(() => {
    if (!isMinimized) {
      scrollToBottom();
    }
  }, [messages, isMinimized]);

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!newMessage.trim()) return;
    setSendError('');

    const tempMessage = {
      _id: Date.now().toString(),
      senderId: currentUserId,
      receiverId: otherUserId,
      text: newMessage.trim(),
      createdAt: new Date().toISOString()
    };

    setMessages((prev) => [...prev, tempMessage]);
    setNewMessage('');

    try {
      await axios.post(`${API_BASE_URL}/api/messages`, {
        jobId,
        senderId: currentUserId,
        receiverId: otherUserId,
        text: tempMessage.text
      });
    } catch (err) {
      console.error('Error sending message:', err);
      setSendError('Could not send message. Please retry.');
    }
  };

  const contextLabel =
    currentUserId === homeownerId ? 'Chat with Applicant' : 'Chat with Homeowner';

  return (
    <motion.div
      initial={{ opacity: 0, y: 24, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 24, scale: 0.96 }}
      transition={{ duration: 0.2, ease: 'easeOut' }}
      className={`fixed bottom-4 right-4 w-[calc(100vw-2rem)] sm:w-96 bg-white rounded-2xl shadow-2xl flex flex-col overflow-hidden z-50 border border-stone-200/90 ${
        isMinimized ? 'h-auto' : 'h-[500px] max-h-[80vh]'
      }`}
      role="region"
      aria-label={`Task chat for ${jobTitle || 'task'}`}
    >
      {/* Teal Header with Minimize / Close Toggle */}
      <div className="bg-teal-700 px-4 py-3 text-white flex justify-between items-center flex-shrink-0 gap-2">
        <button
          type="button"
          onClick={() => setIsMinimized((prev) => !prev)}
          className="flex items-center gap-3 min-w-0 text-left flex-1 focus:outline-none focus:ring-2 focus:ring-white/40 rounded-lg py-0.5"
        >
          <div className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center flex-shrink-0">
            <MessageSquare size={18} />
          </div>
          <div className="min-w-0">
            <h3 className="font-display font-bold text-sm leading-tight truncate">
              {jobTitle || 'Task Conversation'}
            </h3>
            <p className="text-xs text-teal-100 truncate">
              {contextLabel}
              {messages.length > 0 && isMinimized ? ` · ${messages.length} messages` : ''}
            </p>
          </div>
        </button>

        <div className="flex items-center gap-1 flex-shrink-0">
          <button
            type="button"
            onClick={() => setIsMinimized((prev) => !prev)}
            aria-label={isMinimized ? 'Expand chat' : 'Minimize chat'}
            title={isMinimized ? 'Expand chat' : 'Minimize chat'}
            className="p-1.5 hover:bg-white/15 rounded-xl transition-colors focus:outline-none focus:ring-2 focus:ring-white/40"
          >
            {isMinimized ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close chat"
            title="Close chat"
            className="p-1.5 hover:bg-white/15 rounded-xl transition-colors focus:outline-none focus:ring-2 focus:ring-white/40"
          >
            <X size={18} />
          </button>
        </div>
      </div>

      {!isMinimized && (
        <>
          {/* Scrollable Messages Area */}
          <div className="flex-1 p-4 overflow-y-auto bg-stone-50 space-y-3">
            {loading ? (
              <div className="flex flex-col justify-center items-center h-full text-slate-500 gap-2">
                <Loader2 size={22} className="animate-spin text-teal-700" />
                <span className="text-xs font-medium">Loading conversation...</span>
              </div>
            ) : messages.length === 0 ? (
              <div className="flex flex-col justify-center items-center h-full text-slate-500 text-center px-6 space-y-2.5">
                <div className="w-12 h-12 rounded-2xl bg-white border border-stone-200/80 text-teal-700 flex items-center justify-center shadow-2xs">
                  <MessageSquare size={22} />
                </div>
                <p className="font-display font-bold text-sm text-slate-800">No messages yet</p>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Send a quick note to coordinate timing, tools, or task details.
                </p>
              </div>
            ) : (
              messages.map((msg) => {
                const isMe = msg.senderId === currentUserId;
                return (
                  <div key={msg._id} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
                    <div
                      className={`max-w-[78%] px-3.5 py-2.5 rounded-2xl ${
                        isMe
                          ? 'bg-teal-700 text-white rounded-br-sm shadow-2xs'
                          : 'bg-white text-slate-800 rounded-bl-sm shadow-2xs border border-stone-200/80'
                      }`}
                    >
                      <p className="text-sm leading-relaxed break-words">{msg.text}</p>
                      <p
                        className={`text-[10px] mt-1 text-right tabular-nums ${
                          isMe ? 'text-teal-50' : 'text-slate-500'
                        }`}
                      >
                        {new Date(msg.createdAt).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit'
                        })}
                      </p>
                    </div>
                  </div>
                );
              })
            )}
            <div ref={messagesEndRef} />
          </div>

          {sendError && (
            <div className="px-3 py-1.5 bg-red-50 border-t border-red-200 text-red-700 text-xs font-medium">
              {sendError}
            </div>
          )}

          {/* Rounded Message Composer Bar */}
          <form
            onSubmit={handleSendMessage}
            className="p-3 bg-white border-t border-stone-200/80 flex-shrink-0"
          >
            <div className="flex items-center gap-2 bg-stone-50 border border-stone-200 rounded-xl p-1.5 focus-within:bg-white focus-within:border-teal-700 focus-within:ring-2 focus-within:ring-teal-500/30 transition-all">
              <input
                type="text"
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                placeholder="Write a message..."
                aria-label="Message text"
                className="flex-1 px-2.5 py-1.5 bg-transparent text-sm text-slate-900 placeholder:text-slate-400 outline-none"
              />
              <button
                type="submit"
                disabled={!newMessage.trim()}
                aria-label="Send message"
                className="p-2 bg-teal-700 text-white rounded-lg hover:bg-teal-800 disabled:opacity-40 disabled:hover:bg-teal-700 transition-colors focus:outline-none focus:ring-2 focus:ring-teal-500/30 flex-shrink-0"
              >
                <Send size={16} />
              </button>
            </div>
          </form>
        </>
      )}
    </motion.div>
  );
};

export default ChatBox;
