import React, { useRef, useEffect, useState } from 'react';
import { ChatMessage, MessageAuthor, AgentStatus } from '../types';
import { PaperPlaneIcon, Spinner } from './icons';

interface ChatInterfaceProps {
  messages: ChatMessage[];
  status: AgentStatus;
  onSendMessage: (message: string) => void;
}

const ChatBubble: React.FC<{ message: ChatMessage }> = ({ message }) => {
  const isUser = message.author === MessageAuthor.USER;
  const isSystem = message.author === MessageAuthor.SYSTEM;

  if (isSystem) {
    return (
      <div className="text-center my-3">
        <span className="px-3 py-1 bg-slate-200 text-slate-600 rounded-full text-xs font-medium">{message.text}</span>
      </div>
    );
  }

  return (
    <div className={`flex items-start gap-3 my-4 ${isUser ? 'justify-end' : 'justify-start'}`}>
      {!isUser && (
        <div className="w-8 h-8 rounded-full bg-gradient-to-br from-brand-mauve to-violet-700 flex items-center justify-center text-white font-bold text-sm flex-shrink-0 shadow-lg">
          AI
        </div>
      )}
      <div className={`px-4 py-3 rounded-xl max-w-sm md:max-w-md lg:max-w-lg break-words shadow-md ${isUser ? 'bg-gradient-to-br from-brand-mauve to-violet-700 text-white' : 'bg-slate-200 text-slate-800'}`}>
        {message.text.split('\n').map((line, i) => <p key={i}>{line}</p>)}
      </div>
       {isUser && (
        <div className="w-8 h-8 rounded-full bg-slate-300 flex items-center justify-center text-slate-700 font-bold text-sm flex-shrink-0 shadow-lg">
          U
        </div>
      )}
    </div>
  );
};

const ChatInterface: React.FC<ChatInterfaceProps> = ({ messages, status, onSendMessage }) => {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [inputValue, setInputValue] = useState('');

  useEffect(() => {
    scrollRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (inputValue.trim() && status === AgentStatus.IDLE) {
      onSendMessage(inputValue.trim());
      setInputValue('');
    }
  };

  const isInputDisabled = status !== AgentStatus.IDLE;

  return (
    <div className="flex flex-col h-full w-full bg-white/60 backdrop-blur-xl rounded-2xl shadow-lg border border-slate-200/80 overflow-hidden">
      <div className="flex-1 overflow-y-auto p-4">
        {messages.map((msg, index) => (
          <ChatBubble key={index} message={msg} />
        ))}
        {status === AgentStatus.THINKING && (
          <div className="flex items-start gap-3 my-4 justify-start">
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-brand-mauve to-violet-700 flex items-center justify-center text-white font-bold text-sm flex-shrink-0 shadow-lg">
              AI
            </div>
            <div className="px-4 py-3 rounded-xl bg-slate-200 text-slate-800 shadow-md flex items-center justify-center">
              <Spinner className="w-5 h-5 text-purple-500" />
            </div>
          </div>
        )}
        <div ref={scrollRef} />
      </div>

      <div className="p-4 bg-white/50 border-t border-slate-200">
        <form onSubmit={handleSubmit} className="flex items-center gap-3">
          <input
            type="text"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            placeholder={isInputDisabled ? "AI is processing..." : "Ask a question about the data..."}
            disabled={isInputDisabled}
            className="flex-1 w-full px-4 py-2 text-slate-800 bg-white/80 border border-slate-300 rounded-full focus:outline-none focus:ring-2 focus:ring-purple-500 disabled:bg-slate-100 placeholder:text-slate-400 transition-all"
            aria-label="Chat input"
          />
          <button
            type="submit"
            disabled={isInputDisabled || !inputValue.trim()}
            className="flex-shrink-0 w-10 h-10 rounded-full bg-gradient-to-br from-brand-mauve to-violet-700 text-white flex items-center justify-center hover:scale-110 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-white focus:ring-purple-500 disabled:from-slate-300 disabled:to-slate-400 disabled:scale-100 disabled:cursor-not-allowed transition-transform"
            aria-label="Send message"
          >
            <PaperPlaneIcon className="w-5 h-5" />
          </button>
        </form>
      </div>
    </div>
  );
};

export default ChatInterface;