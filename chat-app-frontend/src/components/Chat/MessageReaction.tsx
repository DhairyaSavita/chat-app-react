import React, { useState } from 'react';
import { Reaction as ReactionType } from '../../types';
import { reactionAPI } from '../../utils/api';
import { useAuth } from '../../Contexts/AuthContext';

interface MessageReactionsProps {
  messageId: string;
  reactions: ReactionType[];
  onReactionUpdate: (reactions: ReactionType[]) => void;
}

const commonEmojis = ['👍', '❤️', '😂', '😮', '😢', '🙏'];

const MessageReactions: React.FC<MessageReactionsProps> = ({
  messageId,
  reactions,
  onReactionUpdate
}) => {
  const { user } = useAuth();
  const [showPicker, setShowPicker] = useState(false);

  // Group reactions by emoji
  const reactionsByEmoji = reactions.reduce((acc: Record<string, ReactionType[]>, reaction) => {
    if (!acc[reaction.emoji]) {
      acc[reaction.emoji] = [];
    }
    acc[reaction.emoji].push(reaction);
    return acc;
  }, {});

  const handleReaction = async (emoji: string) => {
    try {
      // Check if user already reacted with this emoji
      const existingReaction = reactions.find(
        (r: ReactionType) => r.user.id === user?.id && r.emoji === emoji
      );

      if (existingReaction) {
        // Remove reaction
        await reactionAPI.removeReaction(messageId, emoji);
        const updatedReactions = reactions.filter((r: ReactionType) => 
          !(r.user.id === user?.id && r.emoji === emoji)
        );
        onReactionUpdate(updatedReactions);
      } else {
        // Add reaction
        const response = await reactionAPI.addReaction(messageId, emoji);
        onReactionUpdate([...reactions, response.data.data.reaction]);
      }
    } catch (error) {
      console.error('Reaction error:', error);
    }
    setShowPicker(false);
  };

  const hasUserReacted = (emoji: string) => {
    return reactions.some((r: ReactionType) => r.user.id === user?.id && r.emoji === emoji);
  };

  return (
    <div className="message-reactions">
      {/* Reaction summary */}
      <div className="reactions-summary">
        {Object.entries(reactionsByEmoji).map(([emoji, emojiReactions]) => (
          <button
            key={emoji}
            className={`reaction-pill ${hasUserReacted(emoji) ? 'user-reacted' : ''}`}
            onClick={() => handleReaction(emoji)}
            title={emojiReactions.map((r: ReactionType) => r.user.username).join(', ')}
          >
            <span className="emoji">{emoji}</span>
            <span className="count">{emojiReactions.length}</span>
          </button>
        ))}
      </div>

      {/* Add reaction button */}
      <button
        className="add-reaction-btn"
        onClick={() => setShowPicker(!showPicker)}
      >
        +
      </button>

      {/* Emoji picker */}
      {showPicker && (
        <div className="emoji-picker">
          {commonEmojis.map(emoji => (
            <button
              key={emoji}
              className="emoji-option"
              onClick={() => handleReaction(emoji)}
            >
              {emoji}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export default MessageReactions;