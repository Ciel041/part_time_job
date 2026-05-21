import React, { useState, useEffect, useContext, useRef } from 'react';
import axios from 'axios';
import { AuthContext } from '../context/AuthContext';
import { X, Send, User } from 'lucide-react';

const ChatBox = ({ jobId, homeownerId, applicantId, onClose, jobTitle }) => {
  const { user } = useContext(AuthContext);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const messagesEndRef = useRef(null);

  const currentUserId = user?._id || user?.id;
  const otherUserId = currentUserId === homeownerId ? applicantId : homeownerId;

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const fetchMessages = async () => {
    try {
      const res = await axios.get(`https://part-time-job.onrender.com/api/messages/${jobId}/${currentUserId}/${otherUserId}`);
      setMessages(res.data);
    } catch (err) {
      console.error('Error fetching messages:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMessages();
    // Poll for new messages every 3 seconds for MVP real-time feel
    const interval = setInterval(fetchMessages, 3000);
    return () => clearInterval(interval);
  }, [jobId, currentUserId, otherUserId]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!newMessage.trim()) return;

    const tempMessage = {
      _id: Date.now().toString(),
      senderId: currentUserId,
      receiverId: otherUserId,
      text: newMessage,
      createdAt: new Date().toISOString(),
    };

    setMessages([...messages, tempMessage]);
    setNewMessage('');

    try {
      await axios.post('https://part-time-job.onrender.com/api/messages', {
        jobId,
        senderId: currentUserId,
        receiverId: otherUserId,
        text: tempMessage.text
      });
      // Will be refreshed by polling
    } catch (err) {
      console.error('Error sending message:', err);
      alert('Failed to send message.');
    }
  };

  return (
    <div className="fixed bottom-4 right-4 w-96 h-[500px] bg-white dark:bg-gray-900 rounded-3xl shadow-2xl flex flex-col overflow-hidden z-50 border border-gray-100 dark:border-gray-800 animate-in slide-in-from-bottom-10">
      {/* Header */}
      <div className="bg-primary p-4 text-white flex justify-between items-center flex-shrink-0">
        <div>
          <h3 className="font-bold text-lg leading-tight">Chat</h3>
          <p className="text-xs text-primary-100 opacity-90 truncate max-w-[200px]">{jobTitle}</p>
        </div>
        <button onClick={onClose} className="p-1.5 hover:bg-white/20 rounded-full transition-colors">
          <X size={20} />
        </button>
      </div>

      {/* Messages Area */}
      <div className="flex-1 p-4 overflow-y-auto bg-gray-50 dark:bg-gray-900/50 space-y-4">
        {loading ? (
          <div className="flex justify-center items-center h-full text-gray-400">Loading chat...</div>
        ) : messages.length === 0 ? (
          <div className="flex flex-col justify-center items-center h-full text-gray-400 text-center space-y-2">
            <User size={40} className="opacity-20" />
            <p className="text-sm">No messages yet.<br/>Say hello!</p>
          </div>
        ) : (
          messages.map((msg) => {
            const isMe = msg.senderId === currentUserId;
            return (
              <div key={msg._id} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
                <div 
                  className={`max-w-[75%] p-3 rounded-2xl ${
                    isMe 
                      ? 'bg-primary text-white rounded-tr-sm' 
                      : 'bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 rounded-tl-sm shadow-sm border border-gray-100 dark:border-gray-700'
                  }`}
                >
                  <p className="text-sm">{msg.text}</p>
                  <p className={`text-[10px] mt-1 text-right ${isMe ? 'text-primary-100 opacity-80' : 'text-gray-400'}`}>
                    {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </p>
                </div>
              </div>
            );
          })
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Area */}
      <form onSubmit={handleSendMessage} className="p-3 bg-white dark:bg-gray-900 border-t border-gray-100 dark:border-gray-800 flex-shrink-0">
        <div className="relative flex items-center">
          <input
            type="text"
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            placeholder="Type a message..."
            className="w-full pl-4 pr-12 py-3 bg-gray-50 dark:bg-gray-800 border border-transparent focus:border-primary focus:bg-white focus:ring-2 focus:ring-primary/20 rounded-full text-sm outline-none transition-all dark:text-white"
          />
          <button 
            type="submit"
            disabled={!newMessage.trim()}
            className="absolute right-1.5 p-2 bg-primary text-white rounded-full hover:bg-indigo-700 disabled:opacity-50 disabled:hover:bg-primary transition-colors"
          >
            <Send size={16} />
          </button>
        </div>
      </form>
    </div>
  );
};

export default ChatBox;
