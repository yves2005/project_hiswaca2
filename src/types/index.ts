/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type UserRole = 'admin' | 'coordinator' | 'supervisor' | 'field_investigator';

export type UserStatus = 'online' | 'offline' | 'busy';

export interface UserProfile {
  uid: string;
  email: string;
  firstName: string;
  lastName: string;
  role: UserRole;
  teamId: string;
  phone: string;
  location: string;
  status: UserStatus;
  avatarUrl: string;
  createdAt: string; // ISO date string
  lastActive: string; // ISO date string
  mustChangePassword?: boolean;
  isCertified?: boolean;
  certificationScore?: number;
  certifiedAt?: string;
  bio?: string;
  isTwoFactorEnabled?: boolean;
  twoFactorSecret?: string;
  bookmarkedAnnouncements?: string[];
  preferences?: {
    emailNotifications: boolean;
    pushNotifications: boolean;
    browserNotifications?: boolean;
    language: 'fr' | 'en' | 'pt';
    density: 'compact' | 'comfortable';
  };
}

export interface Channel {
  id: string;
  name: string;
  description: string;
  isPrivate: boolean;
  allowedRoles: UserRole[];
  createdBy: string;
  createdAt: string;
}

export interface MessageAttachment {
  name: string;
  url: string;
  type: string; // e.g. 'image', 'pdf', 'document', 'csv', 'zip'
  size: number;
}

export interface MessageReaction {
  emoji: string;
  userIds: string[]; // List of UIDs of users who reacted with this emoji
}

export interface Message {
  id: string;
  channelId: string; // Can be a channel ID (e.g. 'general') or private conversation ID (e.g. 'uid1_uid2')
  senderId: string;
  senderName: string;
  senderAvatar: string;
  content: string;
  attachments: MessageAttachment[];
  reactions: MessageReaction[];
  parentId: string | null; // For thread replies
  isPinned: boolean;
  createdAt: string; // ISO date string
  readBy?: string[]; // List of UIDs of users who have read this message
}

export interface Announcement {
  id: string;
  title: string;
  content: string;
  authorId: string;
  authorName: string;
  authorAvatar: string;
  attachments: MessageAttachment[];
  isPinned: boolean;
  expiresAt: string | null; // ISO date string or null
  createdAt: string; // ISO date string
  updatedAt?: string; // ISO date string if modified
  category?: 'general' | 'security' | 'methodology' | 'technical';
  language?: 'fr' | 'en' | 'pt';
  acknowledgedBy?: string[];
}

export interface DocumentVersion {
  id: string;
  versionNumber: number;
  fileUrl: string;
  fileSize: number;
  fileType: string;
  uploadedAt: string;
  uploadedBy: string;
  authorName: string;
  changeLog?: string;
}

export interface DocumentMeta {
  id: string;
  name: string;
  category: string; // e.g., 'Logistique', 'Terrain', 'Formation', 'Rapports'
  fileUrl: string;
  fileSize: number;
  fileType: string;
  authorId: string;
  authorName: string;
  teamId: string;
  createdAt: string; // ISO date string
  commentsCount: number;
  description?: string;
  versions?: DocumentVersion[];
  currentVersionNumber?: number;
}

export interface CalendarEvent {
  id: string;
  title: string;
  description: string;
  startDate: string; // ISO date string
  endDate: string; // ISO date string
  location: string;
  participants: string[]; // List of emails or names
  createdBy: string;
  createdAt: string;
  category?: string; // e.g. 'briefing', 'collecte', 'formation', 'logistique', 'reunion', 'autre'
}

export interface ActivityLog {
  id: string;
  userId: string;
  userName: string;
  userRole: UserRole;
  action: string; // e.g., 'LOGIN', 'DELETE_DOCUMENT', 'POST_ANNOUNCEMENT'
  details: string;
  createdAt: string;
}

export interface SurveyRecord {
  id: string;
  district: string;
  zone: 'Nord' | 'Sud' | 'Est' | 'Ouest';
  investigatorId: string;
  investigatorName: string;
  householdsTargeted: number;
  householdsSurveyed: number;
  refusalsCount: number;
  status: 'pending' | 'validated' | 'rejected';
  notes?: string;
  createdAt: string;
}

export interface DocumentComment {
  id: string;
  docId: string;
  authorId: string;
  authorName: string;
  authorAvatar: string;
  content: string;
  createdAt: string;
}

export interface TypingStatus {
  userId: string;
  userName: string;
  channelId: string;
  isTyping: boolean;
  lastUpdated: string;
}
