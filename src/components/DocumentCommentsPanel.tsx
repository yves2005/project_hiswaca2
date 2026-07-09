/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from "react";
import { DocumentMeta, DocumentComment, UserProfile } from "../types";
import { dbService } from "../services/db";
import { useAuth } from "../hooks/useAuth";
import { toast } from "sonner";

interface DocumentCommentsPanelProps {
  document: DocumentMeta;
  onClose: () => void;
}

export default function DocumentCommentsPanel({ document, onClose }: DocumentCommentsPanelProps) {
  const { user } = useAuth();
  const [comments, setComments] = useState<DocumentComment[]>([]);
  const [newComment, setNewComment] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const unsubscribe = dbService.subscribeToDocumentComments(document.id, (fetched) => {
      setComments(fetched);
    });
    return () => unsubscribe();
  }, [document.id]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTo({
        top: scrollRef.current.scrollHeight,
        behavior: "smooth"
      });
    }
  }, [comments]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedComment = newComment.trim();
    if (!trimmedComment || !user || isSubmitting) return;

    setIsSubmitting(true);
    const comment: DocumentComment = {
      id: "comment_" + Date.now() + "_" + Math.random().toString(36).substr(2, 9),
      docId: document.id,
      authorId: user.uid,
      authorName: `${user.firstName} ${user.lastName}`,
      authorAvatar: user.avatarUrl || `https://ui-avatars.com/api/?name=${user.firstName}+${user.lastName}&background=random`,
      content: trimmedComment,
      createdAt: new Date().toISOString()
    };

    // 1. Optimistic Update
    setComments(prev => [...prev, comment]);
    setNewComment("");

    try {
      console.log("Submitting comment to Firestore...", comment);
      // 2. Persistent Save
      await dbService.addDocumentComment(comment);
      console.log("Comment submitted successfully to Firestore");
    } catch (err: any) {
      console.error("CRITICAL ERROR: Failed to add comment:", err);
      console.error("Error Code:", err?.code);
      console.error("Error Name:", err?.name);
      
      // 3. Rollback optimistic update if failed
      setComments(prev => prev.filter(c => c.id !== comment.id));
      setNewComment(trimmedComment); // Restore text
      
      let errorMessage = "Impossible d'envoyer le commentaire.";
      
      if (err?.code === "permission-denied" || err?.message?.includes("permission-denied")) {
        errorMessage = "Erreur de permissions Firestore. Les règles de sécurité bloquent l'accès.";
      } else if (err?.message) {
        errorMessage = `Erreur: ${err.message}`;
      }
        
      toast.error(errorMessage);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="d-flex flex-column h-100 bg-white border-start shadow-sm position-relative overflow-hidden" style={{ width: "100%", maxWidth: "400px" }}>
      <div className="p-3 border-bottom d-flex justify-content-between align-items-center bg-light bg-opacity-50">
        <div>
          <h6 className="mb-0 font-weight-bold text-dark">
            <i className="fa-solid fa-comments text-primary me-2"></i>Commentaires
          </h6>
          <p className="text-xxs text-secondary mb-0 text-truncate" style={{ maxWidth: "250px" }}>{document.name}</p>
        </div>
        <button onClick={onClose} className="btn btn-sm btn-outline-secondary rounded-circle border-0" style={{ width: "32px", height: "32px", padding: 0 }}>
          <i className="fa-solid fa-xmark"></i>
        </button>
      </div>

      <div ref={scrollRef} className="flex-grow-1 overflow-y-auto p-3 d-flex flex-column gap-3 no-scrollbar" style={{ scrollBehavior: 'smooth' }}>
        {comments.length === 0 ? (
          <div className="text-center py-5 opacity-50 my-auto">
            <div className="bg-light rounded-circle d-inline-flex p-3 mb-3">
              <i className="fa-regular fa-comments fa-2x text-muted"></i>
            </div>
            <p className="small mb-1 font-weight-bold">Aucun commentaire</p>
            <p className="text-xxs px-4">Soyez le premier à réagir à ce document pour aider vos collaborateurs.</p>
          </div>
        ) : (
          comments.map((comment) => (
            <div key={comment.id} className="d-flex gap-2 animate__animated animate__fadeInUp animate__faster">
              <img 
                src={comment.authorAvatar} 
                alt={comment.authorName} 
                className="rounded-circle shadow-sm border border-white" 
                style={{ width: "32px", height: "32px", objectFit: "cover", flexShrink: 0 }}
                referrerPolicy="no-referrer"
              />
              <div className="flex-grow-1" style={{ minWidth: 0 }}>
                <div className="bg-light px-3 py-2 rounded-4 border-0 shadow-xs" style={{ backgroundColor: "#F1F5F9" }}>
                  <div className="d-flex justify-content-between align-items-center mb-1 gap-2">
                    <span className="text-xxs font-weight-bold text-dark text-truncate">{comment.authorName}</span>
                    <span className="text-xxxs text-muted flex-shrink-0">{new Date(comment.createdAt).toLocaleDateString()}</span>
                  </div>
                  <p className="text-xs mb-0 text-secondary" style={{ wordBreak: "break-word" }}>{comment.content}</p>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      <div className="p-3 border-top bg-white shadow-sm mt-auto">
        <form onSubmit={handleSubmit}>
          <div className="input-group shadow-sm rounded-pill overflow-hidden border">
            <input
              type="text"
              className="form-control form-control-sm border-0 bg-white ps-3 text-xs"
              placeholder="Votre message..."
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
              disabled={isSubmitting}
              autoFocus
              style={{ height: "40px" }}
            />
            <button 
              type="submit" 
              className="btn btn-primary btn-sm px-3 d-flex align-items-center justify-content-center"
              disabled={!newComment.trim() || isSubmitting}
              style={{ width: "50px", height: "40px", backgroundColor: "#009FDA", border: "none" }}
            >
              {isSubmitting ? (
                <span className="spinner-border spinner-border-sm" style={{ width: "14px", height: "14px" }}></span>
              ) : (
                <i className="fa-solid fa-paper-plane fa-sm"></i>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
