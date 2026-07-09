/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from "react";
import { useAuth } from "../hooks/useAuth";
import { dbService } from "../services/db";
import { Channel, Message, MessageAttachment, UserProfile, TypingStatus } from "../types";

const MessageCard = React.memo(({
  msg,
  replies,
  user,
  onReply,
  onTogglePin,
  onAddReaction,
  onDownloadAttachment
}: {
  msg: Message;
  replies: Message[];
  user: any;
  onReply: (msg: Message) => void;
  onTogglePin: (id: string) => void;
  onAddReaction: (id: string, emoji: string) => void;
  onDownloadAttachment: (file: MessageAttachment) => void;
}) => {
  const isMe = msg.senderId === user?.uid;

  return (
    <div className={`mb-4 d-flex ${isMe ? "justify-content-end" : "justify-content-start"}`}>
      <div className={`d-flex gap-3 align-items-start ${isMe ? "flex-row-reverse text-end" : "flex-row"}`} style={{ maxWidth: "85%" }}>
        <img 
          src={msg.senderAvatar} 
          alt={msg.senderName} 
          className="rounded-circle shadow-sm mt-1" 
          style={{ width: "36px", height: "36px", objectFit: "cover" }} 
          referrerPolicy="no-referrer"
        />
        <div className={`d-flex flex-column ${isMe ? "align-items-end" : "align-items-start"}`}>
          <div className="d-flex align-items-center gap-2 mb-1 px-1">
            <span className="font-weight-bold text-dark" style={{ fontSize: "12px" }}>{msg.senderName}</span>
            <span className="text-muted" style={{ fontSize: "10px" }}>
              {new Date(msg.createdAt).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}
            </span>
            {isMe && (
              <span className="ms-1" style={{ fontSize: "10px" }}>
                {(msg.readBy || []).filter(uid => uid !== msg.senderId).length > 0 ? (
                  <i className="fa-solid fa-check-double text-info"></i>
                ) : (
                  <i className="fa-solid fa-check text-muted opacity-50"></i>
                )}
              </span>
            )}
          </div>

          <div 
            className={`p-3 rounded-4 shadow-sm border ${
              isMe 
                ? "bg-primary text-white border-primary" 
                : "bg-white text-dark border-light"
            }`}
            style={{ 
              fontSize: "13.5px", 
              lineHeight: "1.5",
              borderRadius: isMe ? "20px 4px 20px 20px" : "4px 20px 20px 20px"
            }}
          >
            {msg.content}
            
            {msg.attachments && msg.attachments.length > 0 && (
              <div className="mt-3 d-flex flex-column gap-2">
                {msg.attachments.map((file, idx) => (
                  <div key={idx} className={`p-2 rounded-3 d-flex align-items-center gap-2 border ${isMe ? "bg-white bg-opacity-10 border-white border-opacity-20" : "bg-light border-light"}`}>
                    <i className={`fa-solid fa-file-pdf ${isMe ? "text-white" : "text-danger"}`}></i>
                    <div className="text-truncate flex-grow-1 text-start" style={{ minWidth: "120px" }}>
                      <p className={`small mb-0 text-truncate font-weight-bold ${isMe ? "text-white" : "text-dark"}`} style={{ fontSize: "11px" }}>{file.name}</p>
                      <span className={isMe ? "text-white text-opacity-75" : "text-secondary"} style={{ fontSize: "9px" }}>{(file.size / (1024 * 1024)).toFixed(1)} MB</span>
                    </div>
                    <button 
                      type="button"
                      onClick={() => onDownloadAttachment(file)} 
                      className={`btn btn-xs border-0 p-1 ${isMe ? "text-white hover:bg-white hover:bg-opacity-20" : "text-info hover:bg-info hover:text-white"}`}
                    >
                      <i className="fa-solid fa-download"></i>
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className={`d-flex align-items-center gap-2 mt-1 px-1 flex-wrap ${isMe ? "flex-row-reverse" : "flex-row"}`}>
            <button 
              className="btn btn-link text-secondary p-0 text-decoration-none hover:text-info"
              onClick={() => onReply(msg)}
              style={{ fontSize: "11px" }}
            >
              <i className="fa-solid fa-reply me-1"></i>Répondre
            </button>

            <button 
              className={`btn btn-link p-0 text-decoration-none hover:text-warning ${msg.isPinned ? "text-warning" : "text-secondary"}`}
              onClick={() => onTogglePin(msg.id)}
              style={{ fontSize: "11px" }}
            >
              <i className="fa-solid fa-thumbtack me-1"></i>
              {msg.isPinned ? "Épinglé" : "Épingler"}
            </button>
            
            <div className="d-flex align-items-center gap-1 ms-1">
              {["👍", "❤️", "👋"].map((emoji) => {
                const matchedReaction = msg.reactions?.find(r => r.emoji === emoji);
                if (!matchedReaction && !isMe) return null; // Show only used reactions or common ones for me
                const userReacted = matchedReaction?.userIds.includes(user?.uid || "");
                return (
                  <button
                    key={emoji}
                    className={`btn btn-xs rounded-pill px-2 py-0.5 border-0 transition-all ${
                      userReacted 
                        ? "bg-info bg-opacity-10 text-info" 
                        : "bg-light text-secondary hover:bg-secondary hover:text-white"
                    }`}
                    style={{ fontSize: "10px" }}
                    onClick={() => onAddReaction(msg.id, emoji)}
                  >
                    {emoji} <span className="font-weight-bold">{matchedReaction?.userIds.length || 0}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {replies.length > 0 && (
            <div className={`mt-2 w-100 ${isMe ? "pe-4" : "ps-4"}`}>
              {replies.map((reply) => (
                <div key={reply.id} className={`d-flex gap-2 mb-2 ${isMe ? "flex-row-reverse" : "flex-row"}`}>
                  <img src={reply.senderAvatar} alt={reply.senderName} className="rounded-circle border" style={{ width: "24px", height: "24px", objectFit: "cover" }} />
                  <div className={`bg-light p-2 rounded-3 border small ${isMe ? "text-end" : "text-start"}`} style={{ maxWidth: "90%", fontSize: "12px" }}>
                    <div className="font-weight-bold text-dark mb-0.5" style={{ fontSize: "10px" }}>{reply.senderName}</div>
                    {reply.content}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
});

export default function ChatSection() {
  const { user } = useAuth();
  const [channels, setChannels] = useState<Channel[]>([]);
  const [selectedChannel, setSelectedChannel] = useState<(Channel & { isDM?: boolean; otherUser?: UserProfile }) | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessageText, setNewMessageText] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [replyToMessage, setReplyToMessage] = useState<Message | null>(null);
  const [usersList, setUsersList] = useState<UserProfile[]>([]);
  const [isDmsCollapsed, setIsDmsCollapsed] = useState(true);
  const [isChannelsCollapsed, setIsChannelsCollapsed] = useState(false);
  const [typingUsers, setTypingUsers] = useState<TypingStatus[]>([]);
  const typingTimeoutRef = useRef<any>(null);
  
  // Track last read timestamps per channel/DM, persistent in localStorage per user
  const [lastReadTimes, setLastReadTimes] = useState<Record<string, string>>(() => {
    try {
      const stored = localStorage.getItem(`lastReadTimes_${user?.uid || "guest"}`);
      return stored ? JSON.parse(stored) : {};
    } catch {
      return {};
    }
  });

  // Keep lastReadTimes persistent
  useEffect(() => {
    if (user?.uid) {
      localStorage.setItem(`lastReadTimes_${user.uid}`, JSON.stringify(lastReadTimes));
    }
  }, [lastReadTimes, user?.uid]);

  // Sync lastReadTimes when user changes
  useEffect(() => {
    if (user?.uid) {
      try {
        const stored = localStorage.getItem(`lastReadTimes_${user.uid}`);
        setLastReadTimes(stored ? JSON.parse(stored) : {});
      } catch {
        setLastReadTimes({});
      }
    } else {
      setLastReadTimes({});
    }
  }, [user?.uid]);

  const [allMessages, setAllMessages] = useState<Message[]>([]);

  // Subscribe to all messages for real-time correct unread counts
  useEffect(() => {
    if (!user) return;
    const unsubscribe = dbService.subscribeToAllMessages((msgs) => {
      setAllMessages(msgs);
    });
    return () => unsubscribe();
  }, [user?.uid]);

  // Subscribe to typing indicators
  useEffect(() => {
    if (!selectedChannel || !user) {
      setTypingUsers([]);
      return;
    }
    const unsubscribe = dbService.subscribeToTypingStatus(selectedChannel.id, (users) => {
      // Filter out self
      setTypingUsers(users.filter(u => u.userId !== user.uid));
    });
    return () => {
      unsubscribe();
      // Reset typing status when leaving channel
      dbService.setTypingStatus(user.uid, `${user.firstName} ${user.lastName}`, selectedChannel.id, false);
    };
  }, [selectedChannel?.id, user?.uid]);

  const handleTyping = () => {
    if (!user || !selectedChannel) return;

    dbService.setTypingStatus(user.uid, `${user.firstName} ${user.lastName}`, selectedChannel.id, true);

    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    
    typingTimeoutRef.current = setTimeout(() => {
      dbService.setTypingStatus(user.uid, `${user.firstName} ${user.lastName}`, selectedChannel.id, false);
    }, 3000);
  };

  const [showFilesPanel, setShowFilesPanel] = useState(false);

  // Extract all files from messages
  const sharedFiles = React.useMemo(() => {
    const files: MessageAttachment[] = [];
    messages.forEach(msg => {
      if (msg.attachments && msg.attachments.length > 0) {
        files.push(...msg.attachments);
      }
    });
    // Sort by most recent (assuming they appear in order in the message list)
    return files.reverse();
  }, [messages]);

  // Track the timestamp when the chat application was loaded for this session
  const sessionStartTimeRef = useRef(new Date().toISOString());

  // Helper to mark a channel or DM as read
  const markChannelAsRead = React.useCallback((channelId: string) => {
    setLastReadTimes((prev) => ({
      ...prev,
      [channelId]: new Date().toISOString()
    }));
  }, []);

  // Derive unreadCounts dynamically and instantly
  const unreadCounts = React.useMemo(() => {
    if (!user) return {};
    const counts: Record<string, number> = {};

    allMessages.forEach((msg) => {
      // Never count our own messages as unread
      if (msg.senderId === user.uid) return;

      const channelId = msg.channelId;

      // If this is the currently selected active channel/DM, we don't have unreads for it
      if (selectedChannel && selectedChannel.id === channelId) return;

      const lastReadTime = lastReadTimes[channelId];
      const thresholdTime = lastReadTime || sessionStartTimeRef.current;

      // If the message was created before or at our local lastReadTime, we consider it read locally
      if (msg.createdAt <= thresholdTime) return;

      // If we are already in the readBy array on the server, it's also read
      if (msg.readBy && msg.readBy.includes(user.uid)) return;

      counts[channelId] = (counts[channelId] || 0) + 1;
    });

    return counts;
  }, [allMessages, lastReadTimes, user?.uid, selectedChannel?.id]);

  // Mark the selected channel as read immediately when changed OR when new messages arrive in it
  useEffect(() => {
    if (selectedChannel) {
      markChannelAsRead(selectedChannel.id);
    }
  }, [selectedChannel?.id, messages]);
  
  // Responsive layout state to adjust heights dynamically
  const [isMobile, setIsMobile] = useState(window.innerWidth < 768);
  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  // New channel modal state
  const [showNewChannelModal, setShowNewChannelModal] = useState(false);
  const [newChannelName, setNewChannelName] = useState("");
  const [newChannelDesc, setNewChannelDesc] = useState("");
  const [newChannelPrivate, setNewChannelPrivate] = useState(false);

  // Attachment states (simulated uploads)
  const [selectedFile, setSelectedFile] = useState<{ name: string; size: number; type: string; url?: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  // Fetch channels list and users list via real-time subscriptions
  useEffect(() => {
    if (!user) return;

    const unsubscribeChans = dbService.subscribeToChannels((fetchedChans) => {
      setChannels(fetchedChans);
      if (fetchedChans.length > 0 && !selectedChannel) {
        // Only auto-select if nothing is selected yet
        setSelectedChannel(fetchedChans[0]);
      }
    });

    const unsubscribeUsers = dbService.subscribeToUsers((fetchedUsrs) => {
      setUsersList(fetchedUsrs);
    });

    return () => {
      unsubscribeChans();
      unsubscribeUsers();
    };
  }, [user]);

  // Helper to select a DM conversation
  const selectUserDM = React.useCallback((otherUser: UserProfile) => {
    if (!user) return;
    const sortedIds = [user.uid, otherUser.uid].sort();
    const dmId = `dm_${sortedIds[0]}_${sortedIds[1]}`;
    const dmChannel = {
      id: dmId,
      name: `${otherUser.firstName} ${otherUser.lastName}`,
      description: `Conversation professionnelle privée avec ${otherUser.firstName} ${otherUser.lastName}`,
      isPrivate: true,
      allowedRoles: [],
      createdBy: user.uid,
      createdAt: new Date().toISOString(),
      isDM: true,
      otherUser: otherUser
    };
    setSelectedChannel(dmChannel);
    markChannelAsRead(dmId);
  }, [user, markChannelAsRead]);

  // Helper to pin/unpin a message
  const handleTogglePin = React.useCallback(async (messageId: string) => {
    try {
      await dbService.togglePinMessage(messageId);
    } catch (err) {
      console.warn("Error toggling pin status:", err);
    }
  }, []);

  // Helper to download an attachment
  const handleDownloadAttachment = React.useCallback((file: MessageAttachment) => {
    try {
      // Log audit event for message attachment download
      if (user) {
        dbService.logAction(
          user.uid,
          `${user.firstName} ${user.lastName}`,
          user.role,
          "Téléchargement de Fichier (Chat)",
          `Téléchargement du fichier joint "${file.name}" depuis le salon de messagerie.`
        ).catch(err => console.warn("Error logging chat download activity:", err));
      }

      // If it is a real browser object URL or data URL (uploaded during session), download it directly
      if (file.url && file.url !== "#" && (file.url.startsWith("blob:") || file.url.startsWith("data:") || file.url.startsWith("http"))) {
        const link = document.createElement("a");
        link.href = file.url;
        link.download = file.name;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        return;
      }

      // Fallback for pre-loaded/mock attachments: dynamically construct a high-quality simulated file
      const fileType = file.type || file.name.split(".").pop() || "txt";
      let content = "";
      let mimeType = "text/plain;charset=utf-8";

      if (fileType.toLowerCase() === "pdf") {
        content = `%PDF-1.4\n%âãÏÓ\n1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n3 0 obj\n<< /Type /Page /Parent 2 0 R /Resources << >> /Contents 4 0 R >>\nendobj\n4 0 obj\n<< /Length 150 >>\nstream\nBT\n/F1 12 Tf\n70 700 Td\n(Base Documentaire HISWACA - Document : ${file.name}) Tj\n/F1 10 Tf\n0 -20 Td\n(Taille : ${(file.size / (1024 * 1024)).toFixed(2)} MB) Tj\n/F1 10 Tf\n0 -20 Td\n(Rapport de mission d'enquete de terrain de surveillance epidemiologique.) Tj\n/F1 10 Tf\n0 -20 Td\n(Projet: HISWACA - CEEAC) Tj\nET\nendstream\nendobj\nxref\n0 5\n0000000000 65535 f\n0000000018 00000 n\n0000000073 00000 n\n0000000130 00000 n\n0000000216 00000 n\ntrailer\n<< /Size 5 /Root 1 0 R >>\nstartxref\n415\n%%EOF`;
        mimeType = "application/pdf";
      } else {
        content = `==================================================\n`;
        content += `      PLATEFORME HISWACA - DOCUMENT OFFICIEL      \n`;
        content += `==================================================\n\n`;
        content += `Nom de la ressource : ${file.name}\n`;
        content += `Type de document : ${fileType.toUpperCase()}\n`;
        content += `Taille : ${(file.size / (1024 * 1024)).toFixed(2)} MB\n`;
        content += `Date de generation : ${new Date().toLocaleString("fr-FR")}\n\n`;
        content += `--------------------------------------------------\n`;
        content += `Contenu officiel de reference de terrain du projet HISWACA.\n`;
        content += `Ce fichier de travail est mis a disposition de l'ensemble de l'equipe\n`;
        content += `de surveillance epidemiologique regionale.\n\n`;
        content += `==================================================\n`;
      }

      const blob = new Blob([content], { type: mimeType });
      const objectUrl = URL.createObjectURL(blob);
      
      const link = document.createElement("a");
      link.href = objectUrl;
      link.download = file.name;
      document.body.appendChild(link);
      link.click();
      
      // Clean up
      document.body.removeChild(link);
      URL.revokeObjectURL(objectUrl);
    } catch (err) {
      console.warn("Erreur de téléchargement du document :", err);
    }
  }, [user]);

  // Subscribe to real-time messages for the selected channel
  useEffect(() => {
    if (!selectedChannel) return;
    
    // Clear current messages first
    setMessages([]);
    setReplyToMessage(null);
    setSelectedFile(null);

    const unsubscribe = dbService.subscribeToMessages(selectedChannel.id, (loadedMessages) => {
      setMessages(loadedMessages);
      
      // Mark received messages as read
      if (user) {
        loadedMessages.forEach((msg) => {
          const readBy = msg.readBy || [];
          if (msg.senderId !== user.uid && !readBy.includes(user.uid)) {
            dbService.markMessageAsRead(msg.id, user.uid);
          }
        });
      }
    });

    return () => unsubscribe();
  }, [selectedChannel, user]);

  // Keep track of the active channel in a ref for high-performance real-time unread calculations
  const selectedChannelRef = useRef(selectedChannel);
  useEffect(() => {
    selectedChannelRef.current = selectedChannel;
  }, [selectedChannel]);



  // Scroll to bottom on new messages
  useEffect(() => {
    const container = scrollContainerRef.current;
    if (container) {
      // Check if user is scrolled near the bottom (within 150px)
      const isNearBottom = container.scrollHeight - container.scrollTop - container.clientHeight < 150;
      
      // Or if the last message was sent by the current user
      const lastMessage = messages[messages.length - 1];
      const sentByMe = lastMessage?.senderId === user?.uid;

      // Always scroll on initial channel load (when scroll height hasn't exceeded yet)
      const isInitialLoad = container.scrollTop === 0;

      if (isNearBottom || sentByMe || isInitialLoad) {
        container.scrollTop = container.scrollHeight;
      }
    }
  }, [messages, user, selectedChannel]);

  // Handle message submission
  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !selectedChannel) return;
    if (!newMessageText.trim() && !selectedFile) return;

    const attachments: MessageAttachment[] = [];
    if (selectedFile) {
      attachments.push({
        name: selectedFile.name,
        url: selectedFile.url || "#", // Stores the local Blob URL
        type: selectedFile.type,
        size: selectedFile.size
      });
    }

    const message: Message = {
      id: "msg_" + Math.random().toString(36).substr(2, 9),
      channelId: selectedChannel.id,
      senderId: user.uid,
      senderName: `${user.firstName} ${user.lastName}`,
      senderAvatar: user.avatarUrl,
      content: newMessageText,
      attachments,
      reactions: [],
      parentId: replyToMessage ? replyToMessage.id : null,
      isPinned: false,
      createdAt: new Date().toISOString(),
      readBy: [user.uid]
    };

    try {
      // Clear typing status immediately on send
      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
      await dbService.setTypingStatus(user.uid, `${user.firstName} ${user.lastName}`, selectedChannel.id, false);
      
      await dbService.sendMessage(message);
      setNewMessageText("");
      setSelectedFile(null);
      setReplyToMessage(null);
    } catch (err) {
      console.warn("Failed to send message:", err);
    }
  };

  // Create Channel (Admin only can trigger UI anyway, but let's secure it)
  const handleCreateChannel = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || user.role !== "admin") return;
    if (!newChannelName.trim()) return;

    const id = newChannelName.toLowerCase().replace(/[^a-z0-9]/g, "-");
    const channel: Channel = {
      id,
      name: newChannelName.trim(),
      description: newChannelDesc.trim(),
      isPrivate: newChannelPrivate,
      allowedRoles: newChannelPrivate ? ["admin", "coordinator"] : [],
      createdBy: user.uid,
      createdAt: new Date().toISOString()
    };

    try {
      await dbService.createChannel(channel);
      
      // Ensure we don't add duplicate channel IDs to local state
      const existingIndex = channels.findIndex(c => c.id === channel.id);
      if (existingIndex >= 0) {
        const updated = [...channels];
        updated[existingIndex] = channel;
        setChannels(updated);
      } else {
        setChannels([...channels, channel]);
      }
      
      setSelectedChannel(channel);
      setNewChannelName("");
      setNewChannelDesc("");
      setNewChannelPrivate(false);
      setShowNewChannelModal(false);
      await dbService.logAction(user.uid, `${user.firstName} ${user.lastName}`, user.role, "CREATION_CANAL", `Création du canal de discussion #${channel.name}`);
    } catch (err) {
      console.warn("Failed to create channel:", err);
    }
  };

  // Add Reaction
  const handleAddReaction = React.useCallback(async (messageId: string, emoji: string) => {
    if (!user) return;
    try {
      await dbService.addReaction(messageId, emoji, user.uid);
    } catch (err) {
      console.warn("Error adding reaction:", err);
    }
  }, [user]);

  // Handle setting reply message
  const handleReplyTo = React.useCallback((msg: Message) => {
    setNewMessageText("");
    setReplyToMessage(msg);
  }, []);

  // Handle Simulated file upload
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const extension = file.name.split(".").pop() || "bin";
      const fileUrl = URL.createObjectURL(file);
      setSelectedFile({
        name: file.name,
        size: file.size,
        type: extension,
        url: fileUrl
      });
    }
  };

  // Filter messages based on search query
  const filteredMessages = React.useMemo(() => {
    return messages.filter(m => {
      const query = searchQuery.toLowerCase().trim();
      if (!query) return true;
      return m.content.toLowerCase().includes(query) || m.senderName.toLowerCase().includes(query);
    });
  }, [messages, searchQuery]);

  // Organize parent messages and replies (threads)
  const parentMessages = React.useMemo(() => {
    return filteredMessages.filter(m => !m.parentId);
  }, [filteredMessages]);

  const repliesMap = React.useMemo(() => {
    const map: Record<string, Message[]> = {};
    messages.forEach(m => {
      if (m.parentId) {
        if (!map[m.parentId]) {
          map[m.parentId] = [];
        }
        map[m.parentId].push(m);
      }
    });
    return map;
  }, [messages]);

  const getRepliesForParent = React.useCallback((parentId: string) => {
    return repliesMap[parentId] || [];
  }, [repliesMap]);

  return (
    <div className="row g-0 h-100 shadow-sm border rounded-4 overflow-hidden bg-white" style={{ minHeight: isMobile ? "calc(100vh - 150px)" : "600px" }}>
      {/* 1. Left Sidebar: Channels & Direct Messages List */}
      <div 
        className={`col-12 col-md-4 col-lg-3 border-end bg-white flex-column ${selectedChannel ? 'd-none d-md-flex' : 'd-flex'}`} 
        style={{ 
          height: "100%",
          maxHeight: isMobile ? "calc(100vh - 150px)" : "calc(100vh - 200px)"
        }}
      >
        <div className="p-3 border-bottom d-flex justify-content-between align-items-center bg-white">
          <span className="font-weight-bold text-dark text-uppercase tracking-wider small d-flex align-items-center">
            <i className="fa-solid fa-comments text-primary me-2"></i>Messagerie
          </span>
          {user?.role === "admin" && (
            <button 
              className="btn btn-primary btn-sm rounded-circle p-0 d-flex align-items-center justify-content-center"
              style={{ width: "24px", height: "24px", backgroundColor: "#009FDA", border: "none" }}
              onClick={() => setShowNewChannelModal(true)}
              title="Créer un salon"
              id="btn_open_create_channel"
            >
              <i className="fa-solid fa-plus text-xs"></i>
            </button>
          )}
        </div>

        <div className="flex-grow-1 overflow-y-auto custom-scrollbar p-2">
          {/* --- SECTION 1: SALONS DE DISCUSSION --- */}
          <div 
            className="d-flex justify-content-between align-items-center px-3 py-2 rounded mb-1 cursor-pointer transition-all hover:bg-light" 
            style={{ userSelect: "none" }}
            onClick={() => setIsChannelsCollapsed(!isChannelsCollapsed)}
          >
            <span className="text-secondary font-weight-bold tracking-wider text-uppercase" style={{ fontSize: "10px", letterSpacing: "0.5px" }}>
              <i className={`fa-solid ${isChannelsCollapsed ? "fa-chevron-right" : "fa-chevron-down"} me-2`} style={{ width: "12px", fontSize: "9px" }}></i>
              SALONS ({channels.length})
            </span>
          </div>

          {!isChannelsCollapsed && (
            <div className="mb-3 ps-1">
              {channels.map((chan) => {
                const isSelected = !selectedChannel?.isDM && selectedChannel?.id === chan.id;
                const count = unreadCounts[chan.id] || 0;
                return (
                  <button
                    key={chan.id}
                    className={`nav-link w-100 text-start px-3 py-2 rounded-3 mb-1 border-0 d-flex align-items-center justify-content-between transition-all ${
                      isSelected 
                        ? "bg-primary text-white shadow-sm font-weight-bold" 
                        : "bg-transparent text-secondary hover:bg-light"
                    }`}
                    onClick={() => {
                      setSelectedChannel(chan);
                      markChannelAsRead(chan.id);
                    }}
                    style={{ fontSize: "13px" }}
                    id={`channel_tab_${chan.id}`}
                  >
                    <div className="d-flex align-items-center text-truncate flex-grow-1">
                      <i className={`fa-solid ${chan.isPrivate ? "fa-lock" : "fa-hashtag"} me-2 ${isSelected ? "text-white" : "text-secondary opacity-75"}`} style={{ width: "16px" }}></i>
                      <span className="text-truncate">{chan.name}</span>
                    </div>
                    {count > 0 && (
                      <span className="badge bg-danger text-white rounded-pill text-xxs font-weight-bold ms-2 px-2 py-1 shadow-sm" style={{ fontSize: "9px" }}>
                        {count}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}

          {/* --- SECTION 2: MESSAGES DIRECTS --- */}
          <div 
            className="d-flex justify-content-between align-items-center px-3 py-2 rounded mt-2 mb-1 cursor-pointer transition-all hover:bg-light" 
            style={{ userSelect: "none" }}
            onClick={() => setIsDmsCollapsed(!isDmsCollapsed)}
          >
            <span className="text-secondary font-weight-bold tracking-wider text-uppercase" style={{ fontSize: "10px", letterSpacing: "0.5px" }}>
              <i className={`fa-solid ${isDmsCollapsed ? "fa-chevron-right" : "fa-chevron-down"} me-2`} style={{ width: "12px", fontSize: "9px" }}></i>
              MESSAGES DIRECTS ({usersList.filter(u => u.uid !== user?.uid).length})
            </span>
          </div>

          {!isDmsCollapsed && (
            <div className="mb-2 ps-1">
              {usersList.filter(u => u.uid !== user?.uid).map((u) => {
                const isSelected = !!selectedChannel?.isDM && selectedChannel?.otherUser?.uid === u.uid;
                const statusColor = u.status === "online" ? "bg-success" : "bg-secondary";
                
                // Get DM channel ID to fetch unread count
                const sortedIds = user ? [user.uid, u.uid].sort() : [];
                const dmId = sortedIds.length ? `dm_${sortedIds[0]}_${sortedIds[1]}` : "";
                const count = unreadCounts[dmId] || 0;

                return (
                  <button
                    key={u.uid}
                    className={`nav-link w-100 text-start px-3 py-2 rounded-3 mb-1 border-0 d-flex align-items-center justify-content-between transition-all ${
                      isSelected 
                        ? "bg-primary text-white shadow-sm font-weight-bold" 
                        : "bg-transparent text-secondary hover:bg-light"
                    }`}
                    onClick={() => selectUserDM(u)}
                    style={{ fontSize: "13px" }}
                    id={`dm_tab_${u.uid}`}
                  >
                    <div className="d-flex align-items-center text-truncate gap-2 flex-grow-1">
                      <div className="position-relative d-inline-block">
                        <img 
                          src={u.avatarUrl || `https://api.dicebear.com/7.x/initials/svg?seed=${u.firstName}`} 
                          alt={u.firstName} 
                          className="rounded-circle border-0 bg-light" 
                          style={{ width: "24px", height: "24px", objectFit: "cover" }} 
                          referrerPolicy="no-referrer"
                        />
                        <span 
                          className={`position-absolute bottom-0 end-0 border border-white rounded-circle ${statusColor}`}
                          style={{ width: "8px", height: "8px" }}
                        ></span>
                      </div>
                      <span className="text-truncate">{u.firstName} {u.lastName}</span>
                    </div>
                    {count > 0 && (
                      <span className="badge bg-danger text-white rounded-pill text-xxs font-weight-bold ms-2 px-2 py-1 shadow-sm" style={{ fontSize: "9px" }}>
                        {count}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* 2. Main Chat Conversation area */}
      <div 
        className={`col-12 col-md-8 col-lg-9 flex-column bg-white ${!selectedChannel ? 'd-none d-md-flex' : 'd-flex'}`} 
        style={{ 
          height: "100%",
          maxHeight: isMobile ? "calc(100vh - 150px)" : "calc(100vh - 200px)"
        }}
      >
        {selectedChannel ? (
          <>
            {/* Header / Topic info */}
            <div className="p-3 border-bottom bg-white d-flex flex-wrap justify-content-between align-items-center gap-2">
              <div className="flex-grow-1 text-truncate">
                <h4 className="h6 font-weight-bold text-dark mb-0 d-flex align-items-center gap-2">
                  <button className="btn btn-sm btn-light d-md-none me-1 px-2 py-1" onClick={() => setSelectedChannel(null)}>
                    <i className="fa-solid fa-arrow-left"></i>
                  </button>
                  {selectedChannel.isDM ? (
                    <>
                      <div className="position-relative">
                        <img 
                          src={selectedChannel.otherUser?.avatarUrl || `https://api.dicebear.com/7.x/initials/svg?seed=${selectedChannel.name}`}
                          alt={selectedChannel.name}
                          className="rounded-circle"
                          style={{ width: "24px", height: "24px", objectFit: "cover" }}
                        />
                        <span className={`position-absolute bottom-0 end-0 border border-white rounded-circle ${selectedChannel.otherUser?.status === "online" ? "bg-success" : "bg-secondary"}`} style={{ width: "8px", height: "8px" }}></span>
                      </div>
                      <span>{selectedChannel.name}</span>
                      <span className="badge bg-light text-secondary border font-weight-normal text-xxs px-2 py-0.5 rounded-pill">Chat Direct</span>
                    </>
                  ) : (
                    <>
                      <div className="bg-info bg-opacity-10 text-info rounded d-flex align-items-center justify-content-center" style={{ width: "24px", height: "24px" }}>
                        <i className={`fa-solid ${selectedChannel.isPrivate ? "fa-lock" : "fa-hashtag"} text-xs`}></i>
                      </div>
                      <span>{selectedChannel.name}</span>
                      {selectedChannel.isPrivate && <span className="badge bg-warning bg-opacity-10 text-warning font-weight-normal text-xxs px-2 py-0.5 rounded-pill">Privé</span>}
                    </>
                  )}
                </h4>
                {selectedChannel.description && (
                  <p className="text-secondary small mb-0 text-truncate mt-1 d-none d-md-block" style={{ fontSize: "11px" }}>{selectedChannel.description}</p>
                )}
              </div>

              {/* Message Search & Files Toggle */}
              <div className="d-flex align-items-center gap-2">
                <div className="position-relative" style={{ minWidth: "150px" }}>
                  <span className="position-absolute top-50 start-0 translate-middle-y ms-2 text-secondary opacity-50">
                    <i className="fa-solid fa-magnifying-glass text-xs"></i>
                  </span>
                  <input 
                    type="text" 
                    className="form-control form-control-sm ps-4 rounded-pill border-light bg-light text-xs" 
                    placeholder="Rechercher..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>
                <button 
                  className={`btn btn-sm rounded-circle d-flex align-items-center justify-content-center transition-all ${showFilesPanel ? "btn-primary shadow-sm" : "btn-light text-secondary"}`}
                  style={{ width: "32px", height: "32px", backgroundColor: showFilesPanel ? "#009FDA" : "", border: "none" }}
                  onClick={() => setShowFilesPanel(!showFilesPanel)}
                  title="Fichiers partagés"
                >
                  <i className="fa-solid fa-paperclip"></i>
                </button>
              </div>
            </div>

            {/* Conversation list and Side Panel */}
            <div className="d-flex flex-grow-1 overflow-hidden">
              <div className="d-flex flex-column flex-grow-1 overflow-hidden position-relative">
                <div ref={scrollContainerRef} className="flex-grow-1 overflow-y-auto p-4" style={{ backgroundColor: "#fafafa" }}>
                  {parentMessages.length === 0 ? (
                    <div className="text-center py-5">
                      <div className="text-white bg-secondary bg-opacity-10 d-inline-flex p-3 rounded-circle mb-3">
                        <i className="fa-solid fa-comments fa-2x text-secondary"></i>
                      </div>
                      <h5 className="text-secondary small font-weight-bold">Aucun message pour le moment</h5>
                      <p className="text-secondary small mb-0">Envoyez le premier message ou affinez votre recherche.</p>
                    </div>
                  ) : (
                    parentMessages.map((msg) => (
                      <MessageCard
                        key={msg.id}
                        msg={msg}
                        replies={getRepliesForParent(msg.id)}
                        user={user}
                        onReply={handleReplyTo}
                        onTogglePin={handleTogglePin}
                        onAddReaction={handleAddReaction}
                        onDownloadAttachment={handleDownloadAttachment}
                      />
                    ))
                  )}
                  <div ref={messagesEndRef} />
                </div>

                {/* Message composer input bar */}
                <div className="p-2 border-top bg-white">
                  {/* If replying indicator */}
                  {replyToMessage && (
                    <div className="alert border-0 py-1.5 px-3 mb-2 text-primary bg-primary-subtle d-flex justify-content-between align-items-center small shadow-sm" style={{ borderRadius: "8px", borderLeft: "3px solid #009FDA" }}>
                      <span className="text-truncate" style={{ fontSize: "11px" }}>
                        <i className="fa-solid fa-reply me-2"></i>
                        Rep : <strong>{replyToMessage.senderName}</strong>
                      </span>
                      <button className="btn-close" style={{ fontSize: "8px" }} onClick={() => setReplyToMessage(null)}></button>
                    </div>
                  )}

                  {/* Uploaded File state */}
                  {selectedFile && (
                    <div className="alert border-0 py-1.5 px-3 mb-2 text-success bg-success-subtle d-flex justify-content-between align-items-center small shadow-sm" style={{ borderRadius: "8px", borderLeft: "3px solid #198754" }}>
                      <span className="text-truncate" style={{ fontSize: "11px" }}>
                        <i className="fa-solid fa-paperclip me-2"></i>
                        {selectedFile.name}
                      </span>
                      <button className="btn-close" style={{ fontSize: "8px" }} onClick={() => setSelectedFile(null)}></button>
                    </div>
                  )}

                  {/* Typing Indicator */}
                  {typingUsers.length > 0 && (
                    <div className="px-2 pb-1 text-muted italic animate-pulse" style={{ fontSize: "10px" }}>
                      <i className="fa-solid fa-circle-notch fa-spin me-2 text-primary opacity-50"></i>
                      {typingUsers.length === 1 
                        ? <span className="font-weight-medium">{typingUsers[0].userName} écrit...</span>
                        : <span className="font-weight-medium">{typingUsers.length} personnes écrivent...</span>
                      }
                    </div>
                  )}

                  <form onSubmit={handleSendMessage} className="d-flex gap-2 align-items-center bg-light p-1 rounded-3 border">
                    {/* File Attachment Input Trigger */}
                    <button 
                      type="button" 
                      className="btn btn-link text-secondary p-2 shadow-none border-0 hover:text-primary"
                      onClick={() => fileInputRef.current?.click()}
                      title="Joindre un fichier"
                    >
                      <i className="fa-solid fa-paperclip" style={{ fontSize: "18px" }}></i>
                    </button>
                    <input 
                      type="file" 
                      ref={fileInputRef} 
                      className="d-none" 
                      onChange={handleFileChange}
                    />

                    <input 
                      type="text" 
                      className="form-control flex-grow-1 shadow-none text-dark bg-transparent border-0 py-1.5" 
                      style={{ fontSize: "13.5px", outline: "none" }}
                      placeholder={`Écrire dans #${selectedChannel.name}...`}
                      value={newMessageText}
                      onChange={(e) => {
                        setNewMessageText(e.target.value);
                        handleTyping();
                      }}
                      id="chat_input_text"
                    />

                    <button 
                      type="submit" 
                      className={`btn btn-primary rounded-3 d-flex align-items-center justify-content-center p-0 transition-all ${(!newMessageText.trim() && !selectedFile) ? "opacity-50" : "shadow-sm"}`}
                      style={{ 
                        backgroundColor: "#009FDA", 
                        border: "none", 
                        width: "32px", 
                        height: "32px",
                        minWidth: "32px"
                      }}
                      disabled={!newMessageText.trim() && !selectedFile}
                      id="chat_send_btn"
                    >
                      <i className="fa-solid fa-paper-plane" style={{ fontSize: "14px" }}></i>
                    </button>
                  </form>
                </div>
              </div>

              {/* 3. Right Sidebar: Shared Files Panel */}
              {showFilesPanel && (
                <div className="border-start bg-white d-flex flex-column shadow-sm animate-in fade-in slide-in-from-right duration-200" style={{ width: "280px" }}>
                  <div className="p-3 border-bottom d-flex justify-content-between align-items-center bg-light bg-opacity-50">
                    <span className="font-weight-bold text-dark text-uppercase tracking-wider" style={{ fontSize: "10px" }}>
                      <i className="fa-solid fa-folder-open text-primary me-2"></i>
                      Fichiers partagés ({sharedFiles.length})
                    </span>
                    <button 
                      className="btn-close" 
                      style={{ fontSize: "8px" }} 
                      onClick={() => setShowFilesPanel(false)}
                    ></button>
                  </div>
                  
                  <div className="flex-grow-1 overflow-y-auto custom-scrollbar p-3">
                    {sharedFiles.length === 0 ? (
                      <div className="text-center py-5 px-3">
                        <div className="bg-light rounded-circle d-inline-flex p-3 mb-3">
                          <i className="fa-solid fa-file-circle-exclamation fa-2x text-muted opacity-25"></i>
                        </div>
                        <p className="text-secondary small mb-0">Aucun fichier n'a encore été partagé dans ce salon.</p>
                      </div>
                    ) : (
                      sharedFiles.map((file, idx) => (
                        <div 
                          key={idx} 
                          className="p-2 border rounded-3 mb-3 bg-white d-flex align-items-center gap-2 transition-all hover:border-primary hover:shadow-sm group"
                        >
                          <div className="bg-danger bg-opacity-10 text-danger rounded d-flex align-items-center justify-content-center" style={{ width: "36px", height: "36px", minWidth: "36px" }}>
                            <i className="fa-solid fa-file-pdf"></i>
                          </div>
                          <div className="flex-grow-1 text-truncate">
                            <p className="small mb-0 text-dark text-truncate font-weight-bold" style={{ fontSize: "11px" }}>{file.name}</p>
                            <span className="text-secondary" style={{ fontSize: "9px" }}>{(file.size / (1024 * 1024)).toFixed(1)} MB</span>
                          </div>
                          <button 
                            className="btn btn-link text-info p-1 opacity-0 group-hover:opacity-100 transition-all" 
                            onClick={() => handleDownloadAttachment(file)}
                            title="Télécharger"
                          >
                            <i className="fa-solid fa-download"></i>
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
          </>
        ) : (
          <div className="flex-grow-1 d-flex flex-column align-items-center justify-content-center bg-white text-center p-5">
            <div className="mb-4 bg-light rounded-circle d-flex align-items-center justify-content-center" style={{ width: "100px", height: "100px" }}>
              <i className="fa-solid fa-comments fa-3x text-secondary opacity-25"></i>
            </div>
            <h5 className="font-weight-bold text-dark">Votre centre de messagerie</h5>
            <p className="text-secondary small max-w-sm">
              Sélectionnez un salon de discussion ou un collègue dans la barre latérale pour commencer à échanger en temps réel.
            </p>
          </div>
        )}
      </div>

      {/* --- POPUP MODAL: CREATE CHANNEL (Admin only) --- */}
      {showNewChannelModal && (
        <div className="position-fixed top-0 start-0 w-full h-full bg-dark bg-opacity-50 d-flex align-items-center justify-content-center px-3" style={{ zIndex: 1050 }}>
          <div className="card border-0 p-4 w-full" style={{ maxWidth: "450px", borderRadius: "16px" }}>
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h5 className="font-weight-bold text-dark m-0"><i className="fa-solid fa-plus-circle text-info me-2"></i>Créer un nouveau salon</h5>
              <button className="btn-close" onClick={() => setShowNewChannelModal(false)}></button>
            </div>
            
            <form onSubmit={handleCreateChannel}>
              <div className="mb-3">
                <label className="form-label text-dark small font-weight-bold">Nom du salon</label>
                <input 
                  type="text" 
                  className="form-control" 
                  placeholder="ex: logistique-sud"
                  value={newChannelName}
                  onChange={(e) => setNewChannelName(e.target.value)}
                  required
                />
              </div>

              <div className="mb-3">
                <label className="form-label text-dark small font-weight-bold">Description</label>
                <textarea 
                  className="form-control" 
                  rows={2}
                  placeholder="Objectif métier ou zone du salon..."
                  value={newChannelDesc}
                  onChange={(e) => setNewChannelDesc(e.target.value)}
                />
              </div>

              <div className="mb-4 form-check form-switch">
                <input 
                  className="form-check-input" 
                  type="checkbox" 
                  id="channel_private_switch"
                  checked={newChannelPrivate}
                  onChange={(e) => setNewChannelPrivate(e.target.checked)}
                />
                <label className="form-check-label text-dark small font-weight-bold" htmlFor="channel_private_switch">
                  Rendre ce salon privé (Admin & Coordinateurs uniquement)
                </label>
              </div>

              <div className="d-flex gap-2 justify-content-end">
                <button type="button" className="btn btn-light" onClick={() => setShowNewChannelModal(false)}>Annuler</button>
                <button type="submit" className="btn btn-info text-white" style={{ backgroundColor: "#009FDA" }}>Créer le salon</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
