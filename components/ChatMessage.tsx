import React from 'react';
import { MessageRole, ChatMessage } from '../types';
import LoadingSpinner from './LoadingSpinner';

interface ChatMessageProps {
  message: ChatMessage;
  onSuggestTopicClick?: (topic: string) => void; // New prop for handling suggested topic clicks
}

const ChatMessage: React.FC<ChatMessageProps> = ({ message, onSuggestTopicClick }) => {
  const isUser = message.role === MessageRole.USER;
  const messageClasses = isUser
    ? 'bg-blue-500 text-white self-end rounded-br-none shadow-md' // Added shadow-md
    : 'bg-gray-100 text-gray-800 self-start rounded-bl-none shadow-md'; // Changed bg-gray-200 to bg-gray-100 and added shadow-md
  const roleLabel = isUser ? 'You' : 'Jay (AI Assistant)';
  const avatarBg = isUser ? 'bg-blue-500' : 'bg-purple-500';

  return (
    <div className={`flex ${isUser ? 'justify-end' : 'justify-start'} mb-4 fade-in-slide-up`}> {/* Added fade-in-slide-up class */}
      {!isUser && (
        <div className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center text-white font-bold text-sm ${avatarBg} mr-2`}>
          AI
        </div>
      )}
      <div className={`relative max-w-[80%] px-4 py-2 rounded-lg shadow ${messageClasses} group`}>
        <div className="font-semibold text-xs mb-1">{roleLabel}</div>
        {message.isThinking ? (
          <LoadingSpinner />
        ) : message.isError ? (
          <p className="text-red-500">Error: {message.content}</p>
        ) : (
          <>
            <div
              className="prose prose-sm max-w-none break-words"
              dangerouslySetInnerHTML={{ __html: window.marked.parse(message.content) }}
            />
            {message.groundingUrls && message.groundingUrls.length > 0 && (
              <div className="mt-2 text-xs text-gray-600">
                <p className="font-semibold">Sources:</p>
                <ul className="list-disc list-inside">
                  {message.groundingUrls.map((url, index) => (
                    <li key={index}>
                      <a
                        href={url.uri}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-blue-600 hover:underline"
                      >
                        {url.title || url.uri}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {message.suggestedTopics && message.suggestedTopics.length > 0 && (
              <div className="mt-3 text-sm text-gray-700">
                <p className="font-semibold mb-1">Explore further:</p>
                <div className="flex flex-wrap gap-2">
                  {message.suggestedTopics.map((topic, index) => (
                    <button
                      key={index}
                      className="px-3 py-1 bg-purple-100 text-purple-800 rounded-full hover:bg-purple-200 text-xs transition-colors duration-200"
                      onClick={() => onSuggestTopicClick?.(topic)}
                    >
                      {topic}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </div>
      {isUser && (
        <div className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center text-white font-bold text-sm ${avatarBg} ml-2`}>
          You
        </div>
      )}
    </div>
  );
};

export default ChatMessage;