import React, { useState, useRef, useEffect, useCallback } from 'react';
import ChatMessage from './ChatMessage';
import { ChatMessage as ChatMessageType, MessageRole } from '../types';
import { generateAgentResponse, initialGreeting } from '../services/geminiService';

const ChatInterface: React.FC = () => {
  const [messages, setMessages] = useState<ChatMessageType[]>([initialGreeting]);
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSendMessage = useCallback(async () => {
    if (input.trim() === '' || isSending) {
      return;
    }

    setIsSending(true);
    const userMessage: ChatMessageType = {
      id: Date.now().toString(),
      role: MessageRole.USER,
      content: input,
    };

    setMessages((prevMessages) => [...prevMessages, userMessage]);
    setInput('');

    const thinkingMessage: ChatMessageType = {
      id: `thinking-${Date.now()}`,
      role: MessageRole.AGENT,
      content: 'Thinking...',
      isThinking: true,
    };
    setMessages((prevMessages) => [...prevMessages, thinkingMessage]);

    try {
      const conversationForAgent = [...messages, userMessage];
      const agentResponse = await generateAgentResponse(conversationForAgent);

      setMessages((prevMessages) => {
        const updatedMessages = prevMessages.map((msg) =>
          msg.id === thinkingMessage.id ? { ...agentResponse, id: thinkingMessage.id } : msg
        );
        return updatedMessages;
      });
    } catch (error) {
      console.error('Failed to get agent response:', error);
      setMessages((prevMessages) =>
        prevMessages.map((msg) =>
          msg.id === thinkingMessage.id
            ? {
                ...msg,
                content: `I'm sorry, but I encountered an error trying to process your request. Please try again. If the problem persists, please contact Jay at jaymacinnes@gmail.com. Error details: ${error instanceof Error ? error.message : String(error)}`,
                isThinking: false,
                isError: true,
              }
            : msg
        )
      );
    } finally {
      setIsSending(false);
    }
  }, [input, isSending, messages]);

  const handleKeyPress = useCallback((e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      handleSendMessage();
    }
  }, [handleSendMessage]);

  const handleSuggestedTopicClick = useCallback((topic: string) => {
    setInput(topic); // Set the input field with the suggested topic
    // Optionally, directly send the message or let the user review it before sending
    // For now, just setting the input. User will click send or press enter.
  }, []);

  return (
    <div className="flex flex-col h-full bg-white rounded-lg shadow-lg">
      <div className="p-4 border-b border-gray-200 flex justify-end bg-gray-50">
        <a
          href="https://www.figma.com/slides/Mho4dt2RgaJ9pbRHU4GcOx/Portfolio?node-id=78-4&t=FCdGddG4qkuU6vAZ-1"
          target="_blank"
          rel="noopener noreferrer"
          className="px-4 py-2 bg-blue-600 text-white rounded-lg shadow-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 text-sm"
        >
          View Portfolio
        </a>
      </div>
      <div className="flex-1 overflow-y-auto p-4 custom-scrollbar">
        {messages.map((msg) => (
          <ChatMessage key={msg.id} message={msg} onSuggestTopicClick={handleSuggestedTopicClick} />
        ))}
        <div ref={messagesEndRef} />
      </div>
      <div className="border-t border-gray-200 p-4 bg-gray-50 flex items-center sticky bottom-0">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyPress={handleKeyPress}
          placeholder="Ask me a question..."
          className="flex-1 p-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 text-gray-800"
          disabled={isSending}
        />
        <button
          onClick={handleSendMessage}
          className="ml-4 px-6 py-3 bg-purple-600 text-white rounded-lg shadow-md hover:bg-purple-700 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
          disabled={isSending || input.trim() === ''}
        >
          {isSending ? (
            <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
          ) : (
            'Send'
          )}
        </button>
      </div>
    </div>
  );
};

export default ChatInterface;