import React from 'react';
import { Message as MessageType } from '../../types';

interface MessageProps {
  message: MessageType;
  isOwn: boolean;
}

const Message: React.FC<MessageProps> = ({ message, isOwn }) => {
  const renderMessageContent = () => {
    switch (message.messageType) {
      case 'image':
        return (
          <div className="image-message">
            <img 
              src={message.thumbnailUrl || message.fileUrl} 
              alt={message.content || 'Image'}
              onClick={() => window.open(message.fileUrl, '_blank')}
              style={{ 
                maxWidth: '300px', 
                maxHeight: '300px', 
                cursor: 'pointer',
                borderRadius: '10px'
              }}
            />
            {message.content && (
              <div className="image-caption">{message.content}</div>
            )}
          </div>
        );

      case 'file':
        return (
          <div className="file-message">
            <div className="file-info">
              <div className="file-name">📄 {message.fileName}</div>
              {message.fileSize && (
                <div className="file-size">
                  {(message.fileSize / 1024 / 1024).toFixed(2)} MB
                </div>
              )}
            </div>
            {message.fileUrl && (
              <a 
                href={message.fileUrl} 
                target="_blank" 
                rel="noopener noreferrer"
                className="download-link"
              >
                Download
              </a>
            )}
          </div>
        );

      case 'video':
        return (
          <div className="video-message">
            {message.fileUrl && (
              <video 
                controls 
                style={{ maxWidth: '300px', maxHeight: '300px' }}
              >
                <source src={message.fileUrl} type="video/mp4" />
                Your browser does not support the video tag.
              </video>
            )}
            {message.content && (
              <div className="video-caption">{message.content}</div>
            )}
          </div>
        );

      case 'audio':
        return (
          <div className="audio-message">
            {message.fileUrl && (
              <audio controls>
                <source src={message.fileUrl} type="audio/mpeg" />
                Your browser does not support the audio tag.
              </audio>
            )}
            {message.content && (
              <div className="audio-caption">{message.content}</div>
            )}
          </div>
        );

      default:
        return <div className="text-content">{message.content}</div>;
    }
  };

  return (
    <div className={`message ${isOwn ? 'own-message' : 'other-message'}`}>
      <div className="message-sender">
        {!isOwn && (
          <span className="sender-name">{message.sender.username}</span>
        )}
      </div>
      <div className="message-content">
        {renderMessageContent()}
      </div>
      <div className="message-time">
        {new Date(message.createdAt).toLocaleTimeString()}
        {message.isEdited && (
          <span className="edited-indicator"> (edited)</span>
        )}
      </div>
    </div>
  );
};

export default Message;