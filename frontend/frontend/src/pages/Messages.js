import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';
import { useAuthStore } from '../store/authStore';
import { useNotifications } from '../context/NotificationContext';
import { messagesService, referralService } from '../services/api';
import { FiSend, FiTrash2, FiCheck, FiEdit3, FiCornerUpLeft, FiX, FiAlertTriangle, FiSearch, FiMessageCircle, FiInbox, FiChevronLeft } from 'react-icons/fi';
import '../styles/Messages.css';

function Messages() {
  const { t } = useLanguage();
  const { user } = useAuthStore();
  const { ingestMessages, removeMessageNotification } = useNotifications();
  const navigate = useNavigate();
  const messagesEndRef = useRef(null);

  // View state: 'conversations' | 'chat' | 'new'
  const [view, setView] = useState('conversations');

  const [messages, setMessages] = useState([]);
  const [allUsers, setAllUsers] = useState([]);
  const [referrals, setReferrals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [unreadCount, setUnreadCount] = useState(0);

  // Compose
  const [newMessage, setNewMessage] = useState('');
  const [newMessageSubject, setNewMessageSubject] = useState('');
  const [selectedReferral, setSelectedReferral] = useState('');
  const [selectedRecipient, setSelectedRecipient] = useState(null); // {user_id, name}
  const [userSearch, setUserSearch] = useState('');
  const [showUserDropdown, setShowUserDropdown] = useState(false);

  // Active chat
  const [activeChatUser, setActiveChatUser] = useState(null); // {user_id, name}
  const [chatMessages, setChatMessages] = useState([]);
  const [chatInput, setChatInput] = useState('');
  const [replyTo, setReplyTo] = useState(null); // message object
  const [sendingChat, setSendingChat] = useState(false);

  // Delete warning
  const [deleteConfirm, setDeleteConfirm] = useState(null); // message_id

  // Conversations list (grouped by contact)
  const [conversations, setConversations] = useState([]);

  useEffect(() => {
    fetchAll();
  }, []);

  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [chatMessages]);

  const fetchAll = async () => {
    setLoading(true);
    try {
      await Promise.all([fetchMessages(), fetchUnreadCount(), fetchReferrals(), fetchUsers()]);
    } finally {
      setLoading(false);
    }
  };

  const fetchMessages = async () => {
    try {
      const response = await messagesService.getMessages();
      const msgs = response.data.messages || [];
      setMessages(msgs);
      ingestMessages(msgs, user.user_id);
      buildConversations(msgs);
    } catch (err) {
      setError('Failed to load messages');
    }
  };

  const buildConversations = (msgs) => {
    const map = {};
    msgs.forEach(msg => {
      const isSent = msg.sender_id === user?.user_id;
      const contactId = isSent ? msg.recipient_id : msg.sender_id;
      const contactName = isSent ? (msg.recipient_name || 'Unknown') : (msg.sender_name || 'Unknown');
      if (!map[contactId]) {
        map[contactId] = { user_id: contactId, name: contactName, messages: [], unread: 0 };
      }
      map[contactId].messages.push(msg);
      if (!isSent && !msg.is_read) map[contactId].unread++;
    });
    // Sort each conversation's messages by date
    Object.values(map).forEach(c => {
      c.messages.sort((a, b) => new Date(a.created_at) - new Date(b.created_at));
      c.lastMessage = c.messages[c.messages.length - 1];
    });
    const sorted = Object.values(map).sort((a, b) =>
      new Date(b.lastMessage?.created_at || 0) - new Date(a.lastMessage?.created_at || 0)
    );
    setConversations(sorted);
  };

  const fetchUnreadCount = async () => {
    try {
      const response = await messagesService.getUnreadCount();
      setUnreadCount(response.data.unreadCount || 0);
    } catch {}
  };

  const fetchReferrals = async () => {
    try {
      const response = await referralService.getAllReferrals();
      setReferrals(response.data.referrals || []);
    } catch {}
  };

  const fetchUsers = async () => {
    try {
      const response = await messagesService.getAllUsers();
      const data = response.data;
      setAllUsers((data.users || []).filter(u => u.user_id !== user?.user_id));
    } catch (err) {
      console.error('Failed to fetch users:', err);
    }
  };

  const openChat = (contactUser) => {
    setActiveChatUser(contactUser);
    const conv = conversations.find(c => c.user_id === contactUser.user_id);
    if (conv) {
      setChatMessages(conv.messages);
      // Mark unread messages as read
      conv.messages.filter(m => !m.is_read && m.sender_id !== user?.user_id).forEach(m => {
        messagesService.markAsRead(m.message_id).catch(() => {});
        removeMessageNotification(m.message_id);
      });
      fetchUnreadCount();
    } else {
      setChatMessages([]);
    }
    setView('chat');
    setChatInput('');
    setReplyTo(null);
  };

  const handleSendChatMessage = async () => {
    if (!chatInput.trim() || !activeChatUser) return;
    setSendingChat(true);
    try {
      const subject = replyTo ? `Re: ${replyTo.subject || 'Message'}` : 'Message';
      const content = replyTo
        ? `↩ Replying to: "${replyTo.content.slice(0, 60)}${replyTo.content.length > 60 ? '...' : ''}"\n\n${chatInput}`
        : chatInput;
      
      // Optimistic update: add message to local state immediately
      const optimisticMessage = {
        message_id: 'temp-' + Date.now(),
        sender_id: user?.user_id,
        sender_name: user?.name || 'You',
        recipient_id: activeChatUser.user_id,
        recipient_name: activeChatUser.name,
        subject,
        content,
        is_read: false,
        created_at: new Date().toISOString(),
        referral_id: selectedReferral ? parseInt(selectedReferral) : null
      };
      
      // Add to chat immediately
      setChatMessages(prev => [...prev, optimisticMessage]);
      setChatInput('');
      setReplyTo(null);
      
      // Send to backend
      await messagesService.sendMessage(
        activeChatUser.user_id,
        subject,
        content,
        selectedReferral ? parseInt(selectedReferral) : null
      );
      
      // Refresh all messages to get proper IDs and status
      await fetchMessages();
      const updatedMsgs = await messagesService.getMessages();
      const allMsgs = updatedMsgs.data.messages || [];
      buildConversations(allMsgs);
      const conv = buildConvMap(allMsgs)[activeChatUser.user_id];
      setChatMessages(conv ? conv.messages : []);
    } catch (err) {
      setError('Failed to send message');
      // Remove optimistic message on error
      setChatMessages(prev => prev.filter(m => !m.message_id.startsWith('temp-')));
    } finally {
      setSendingChat(false);
    }
  };

  const buildConvMap = (msgs) => {
    const map = {};
    msgs.forEach(msg => {
      const isSent = msg.sender_id === user?.user_id;
      const contactId = isSent ? msg.recipient_id : msg.sender_id;
      const contactName = isSent ? (msg.recipient_name || 'Unknown') : (msg.sender_name || 'Unknown');
      if (!map[contactId]) map[contactId] = { user_id: contactId, name: contactName, messages: [] };
      map[contactId].messages.push(msg);
    });
    Object.values(map).forEach(c => c.messages.sort((a, b) => new Date(a.created_at) - new Date(b.created_at)));
    return map;
  };

  const handleDeleteMessage = async (messageId) => {
    setDeleteConfirm(null);
    try {
      await messagesService.deleteMessage(messageId);
      await fetchMessages();
      if (activeChatUser) {
        setChatMessages(prev => prev.filter(m => m.message_id !== messageId));
      }
    } catch {
      setError('Failed to delete message');
    }
  };

  const handleNewConversation = async () => {
    if (!newMessage.trim() || !selectedRecipient) {
      setError('Please select a recipient and enter a message');
      return;
    }
    setSendingChat(true);
    try {
      await messagesService.sendMessage(
        selectedRecipient.user_id,
        newMessageSubject || 'Message',
        newMessage,
        selectedReferral ? parseInt(selectedReferral) : null
      );
      setNewMessage('');
      setNewMessageSubject('');
      setSelectedReferral('');
      setSelectedRecipient(null);
      setUserSearch('');
      setError('');
      await fetchMessages();
      setView('conversations');
    } catch (err) {
      setError('Failed to send message');
    } finally {
      setSendingChat(false);
    }
  };

  const filteredUsers = allUsers.filter(u =>
    u.name.toLowerCase().includes(userSearch.toLowerCase()) ||
    u.email?.toLowerCase().includes(userSearch.toLowerCase())
  );

  const getRoleIcon = (role) => {
    if (role === 'chw') return '👨‍⚕️';
    if (role === 'health_worker') return '🏥';
    if (role === 'admin') return '🛡️';
    return '👤';
  };

  const formatTime = (dateStr) => {
    const date = new Date(dateStr);
    const now = new Date();
    const diff = now - date;
    if (diff < 86400000) return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    if (diff < 604800000) return date.toLocaleDateString([], { weekday: 'short' });
    return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
  };

  const getInitials = (name) => name ? name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) : '?';

  const avatarColor = (name) => {
    const colors = ['#4f46e5', '#0891b2', '#059669', '#d97706', '#dc2626', '#7c3aed', '#db2777'];
    let hash = 0;
    for (let i = 0; i < (name || '').length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
    return colors[Math.abs(hash) % colors.length];
  };

  if (loading) {
    return (
      <div className="loading-container">
        <div className="spinner"></div>
        <p>{t('loading')}</p>
      </div>
    );
  }

  return (
    <div className="messages-page chat-layout">
      {/* ─── SIDEBAR ─────────────────────────────────── */}
      <div className={`chat-sidebar ${view === 'chat' ? 'hidden-mobile' : ''}`}>
        <div className="sidebar-header">
          <div className="sidebar-title">
            <FiMessageCircle size={20} />
            <h2>Messages</h2>
            {unreadCount > 0 && <span className="sidebar-badge">{unreadCount}</span>}
          </div>
          <button className="btn-new-chat" onClick={() => setView('new')} title="New Message">
            <FiEdit3 size={18} />
          </button>
        </div>

        <div className="sidebar-search">
          <FiSearch size={15} />
          <input type="text" placeholder="Search conversations..." readOnly />
        </div>

        <div className="conversations-list">
          {conversations.length === 0 ? (
            <div className="no-convos">
              <FiInbox size={36} />
              <p>No conversations yet</p>
              <button className="btn-start" onClick={() => setView('new')}>Start a conversation</button>
            </div>
          ) : (
            conversations.map(conv => (
              <div
                key={conv.user_id}
                className={`convo-item ${activeChatUser?.user_id === conv.user_id ? 'active' : ''} ${conv.unread > 0 ? 'has-unread' : ''}`}
                onClick={() => openChat({ user_id: conv.user_id, name: conv.name })}
              >
                <div className="convo-avatar" style={{ background: avatarColor(conv.name) }}>
                  {getInitials(conv.name)}
                </div>
                <div className="convo-info">
                  <div className="convo-top">
                    <span className="convo-name">{conv.name}</span>
                    <span className="convo-time">{formatTime(conv.lastMessage?.created_at)}</span>
                  </div>
                  <div className="convo-bottom">
                    <span className="convo-preview">
                      {conv.lastMessage?.sender_id === user?.user_id && <span className="sent-tick">✓ </span>}
                      {(conv.lastMessage?.content || '').slice(0, 45)}{conv.lastMessage?.content?.length > 45 ? '…' : ''}
                    </span>
                    {conv.unread > 0 && <span className="unread-dot">{conv.unread}</span>}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* ─── MAIN AREA ────────────────────────────────── */}
      <div className="chat-main">

        {/* NEW MESSAGE VIEW */}
        {view === 'new' && (
          <div className="new-message-view">
            <div className="chat-topbar">
              <button className="btn-back-chat" onClick={() => setView('conversations')}>
                <FiChevronLeft size={20} /> Back
              </button>
              <h3>New Message</h3>
            </div>

            {error && <div className="chat-error"><FiAlertTriangle size={14} /> {error}</div>}

            <div className="new-message-form">
              {/* RECIPIENT SELECTOR */}
              <div className="form-field">
                <label>To:</label>
                <div className="user-selector-wrapper">
                  <div className="user-selector-input" onClick={() => setShowUserDropdown(true)}>
                    {selectedRecipient ? (
                      <div className="selected-user-chip">
                        <span className="chip-avatar" style={{ background: avatarColor(selectedRecipient.name) }}>
                          {getInitials(selectedRecipient.name)}
                        </span>
                        {selectedRecipient.name}
                        <button onClick={(e) => { e.stopPropagation(); setSelectedRecipient(null); setUserSearch(''); }}>
                          <FiX size={12} />
                        </button>
                      </div>
                    ) : (
                      <input
                        type="text"
                        placeholder="Search by name or email..."
                        value={userSearch}
                        onChange={(e) => { setUserSearch(e.target.value); setShowUserDropdown(true); }}
                        onFocus={() => setShowUserDropdown(true)}
                        autoFocus
                      />
                    )}
                  </div>
                  {showUserDropdown && !selectedRecipient && (
                    <div className="user-dropdown">
                      {filteredUsers.length === 0 ? (
                        <div className="user-option no-result">No users found</div>
                      ) : (
                        filteredUsers.map(u => (
                          <div
                            key={u.user_id}
                            className="user-option"
                            onClick={() => { setSelectedRecipient({ user_id: u.user_id, name: u.name }); setUserSearch(''); setShowUserDropdown(false); }}
                          >
                            <span className="user-option-avatar" style={{ background: avatarColor(u.name) }}>
                              {getInitials(u.name)}
                            </span>
                            <div className="user-option-info">
                              <span className="user-option-name">{getRoleIcon(u.role)} {u.name}</span>
                              <span className="user-option-email">{u.email} · ID #{u.user_id}</span>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  )}
                </div>
              </div>

              <div className="form-field">
                <label>Subject:</label>
                <input
                  type="text"
                  placeholder="Optional subject..."
                  value={newMessageSubject}
                  onChange={(e) => setNewMessageSubject(e.target.value)}
                  className="field-input"
                />
              </div>

              <div className="form-field">
                <label>Referral (optional):</label>
                <select
                  value={selectedReferral}
                  onChange={(e) => setSelectedReferral(e.target.value)}
                  className="field-input"
                >
                  <option value="">— No referral —</option>
                  {referrals.map(ref => (
                    <option key={ref.referral_id} value={ref.referral_id}>
                      {ref.patient_name} · {ref.referral_number}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-field message-field">
                <label>Message:</label>
                <textarea
                  placeholder="Type your message..."
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  rows="6"
                  className="field-input"
                />
              </div>

              <div className="new-message-actions">
                <button className="btn-cancel-new" onClick={() => setView('conversations')}>Cancel</button>
                <button
                  className="btn-send-new"
                  onClick={handleNewConversation}
                  disabled={sendingChat || !newMessage.trim() || !selectedRecipient}
                >
                  <FiSend size={16} /> {sendingChat ? 'Sending...' : 'Send Message'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* CHAT VIEW */}
        {view === 'chat' && activeChatUser && (
          <div className="chat-view">
            <div className="chat-topbar">
              <button className="btn-back-chat" onClick={() => { setView('conversations'); setActiveChatUser(null); }}>
                <FiChevronLeft size={20} />
              </button>
              <div className="chat-contact-info">
                <div className="chat-contact-avatar" style={{ background: avatarColor(activeChatUser.name) }}>
                  {getInitials(activeChatUser.name)}
                </div>
                <div>
                  <h3>{activeChatUser.name}</h3>
                  <span className="contact-status">HealthLink User</span>
                </div>
              </div>
            </div>

            {error && <div className="chat-error"><FiAlertTriangle size={14} /> {error}</div>}

            <div className="chat-messages-area">
              {chatMessages.length === 0 ? (
                <div className="chat-empty">
                  <FiMessageCircle size={48} />
                  <p>No messages yet. Say hello!</p>
                </div>
              ) : (
                <>
                  {chatMessages.map((msg, idx) => {
                    const isMine = msg.sender_id === user?.user_id;
                    const showDate = idx === 0 || new Date(msg.created_at).toDateString() !== new Date(chatMessages[idx - 1].created_at).toDateString();
                    return (
                      <React.Fragment key={msg.message_id}>
                        {showDate && (
                          <div className="chat-date-divider">
                            <span>{new Date(msg.created_at).toLocaleDateString([], { weekday: 'long', month: 'short', day: 'numeric' })}</span>
                          </div>
                        )}
                        <div className={`chat-bubble-row ${isMine ? 'mine' : 'theirs'}`}>
                          {!isMine && (
                            <div className="bubble-avatar" style={{ background: avatarColor(msg.sender_name) }}>
                              {getInitials(msg.sender_name)}
                            </div>
                          )}
                          <div className="bubble-wrapper">
                            {msg.subject && msg.subject !== 'Message' && (
                              <div className="bubble-subject">{msg.subject}</div>
                            )}
                            <div className={`chat-bubble ${isMine ? 'bubble-mine' : 'bubble-theirs'} ${!msg.is_read && !isMine ? 'bubble-unread' : ''}`} data-pending={typeof msg.message_id === 'string' && msg.message_id.startsWith('temp-')}>
                              <p>{msg.content}</p>
                              <div className="bubble-meta">
                                <span className="bubble-time">{formatTime(msg.created_at)}</span>
                                {isMine && <span className="bubble-tick">{msg.is_read ? '✓✓' : '✓'}</span>}
                              </div>
                            </div>
                            <div className="bubble-actions">
                              <button className="bubble-action-btn" onClick={() => setReplyTo(msg)} title="Reply">
                                <FiCornerUpLeft size={13} />
                              </button>
                              <button className="bubble-action-btn danger" onClick={() => setDeleteConfirm(msg.message_id)} title="Delete">
                                <FiTrash2 size={13} />
                              </button>
                            </div>
                          </div>
                        </div>
                      </React.Fragment>
                    );
                  })}
                  <div ref={messagesEndRef} />
                </>
              )}
            </div>

            {/* REPLY PREVIEW */}
            {replyTo && (
              <div className="reply-preview">
                <div className="reply-bar">
                  <FiCornerUpLeft size={14} />
                  <div className="reply-content">
                    <span className="reply-sender">{replyTo.sender_id === user?.user_id ? 'You' : replyTo.sender_name}</span>
                    <span className="reply-text">{replyTo.content.slice(0, 80)}{replyTo.content.length > 80 ? '…' : ''}</span>
                  </div>
                  <button className="reply-close" onClick={() => setReplyTo(null)}><FiX size={14} /></button>
                </div>
              </div>
            )}

            {/* INPUT */}
            <div className="chat-input-area">
              <textarea
                placeholder={`Message ${activeChatUser.name}...`}
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleSendChatMessage();
                  }
                }}
                rows="1"
                className="chat-input"
              />
              <button
                className="chat-send-btn"
                onClick={handleSendChatMessage}
                disabled={sendingChat || !chatInput.trim()}
              >
                <FiSend size={18} />
              </button>
            </div>
          </div>
        )}

        {/* EMPTY STATE */}
        {view === 'conversations' && (
          <div className="chat-welcome">
            <div className="welcome-icon">💬</div>
            <h3>Your Messages</h3>
            <p>Select a conversation or start a new one</p>
            <button className="btn-start-new" onClick={() => setView('new')}>
              <FiEdit3 size={16} /> New Message
            </button>
          </div>
        )}
      </div>

      {/* ─── DELETE CONFIRMATION MODAL ────────────── */}
      {deleteConfirm && (
        <div className="modal-overlay" onClick={() => setDeleteConfirm(null)}>
          <div className="delete-modal" onClick={(e) => e.stopPropagation()}>
            <div className="delete-modal-icon">
              <FiAlertTriangle size={32} />
            </div>
            <h3>Delete Message?</h3>
            <p>This action cannot be undone. The message will be permanently removed.</p>
            <div className="delete-modal-actions">
              <button className="btn-cancel-delete" onClick={() => setDeleteConfirm(null)}>Cancel</button>
              <button className="btn-confirm-delete" onClick={() => handleDeleteMessage(deleteConfirm)}>
                <FiTrash2 size={15} /> Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Messages;