'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useChatState } from '../../galaxy/hooks/useChatState';
import MarkdownMessage from './MarkdownMessage';

const defaultQuestions = [
    'What is the purpose of this station?',
    'Tell me about the history of the galaxy.',
    'What are the different types of stars?',
    'Explain the concept of a black hole.',
];

export function ChatPanel() {
  const { state, dispatch, handleSendMessage } = useChatState();
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const [isInputFocused, setIsInputFocused] = useState(false);

  useEffect(() => {
    const textarea = textareaRef.current;
    if (textarea) {
      textarea.style.height = 'auto';
      textarea.style.height = textarea.scrollHeight + 'px';
    }
  }, [state.inputText]);

  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [state.chatHistory]);

  const handleKeyPress = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  return (
    <div className="relative h-full w-full bg-black bg-opacity-30 backdrop-filter backdrop-blur-lg rounded-3xl shadow-2xl p-6 flex flex-col border border-gray-700 border-opacity-80">
      <div className="flex-grow overflow-y-auto pr-4">
        {state.chatHistory.map((message: { role: string; text: string }, index: number) => (
          <div key={index} className={`mb-3 rounded-xl text-center w-fit max-w-[80%] ${message.role === 'user' ? 'ml-auto bg-blue-600 bg-opacity-50' : 'mr-auto bg-gray-700 bg-opacity-50'} px-4 py-3 shadow-lg`}>
            <div className="whitespace-pre-wrap">
              <MarkdownMessage content={message.text} />
            </div>
          </div>
        ))}
        {state.isLoading && (
          <div className="mb-4 rounded-xl mr-auto bg-gray-700 bg-opacity-70 p-4 shadow-lg">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 bg-white rounded-full animate-pulse"></div>
              <span className="text-sm text-gray-300">Processing...</span>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      <div className="mt-6 flex flex-row items-end w-full space-x-4">
        <div className="relative flex-grow">
          <textarea
            ref={textareaRef}
            value={state.inputText}
            onChange={(e) => dispatch({ type: 'SET_INPUT_TEXT', payload: e.target.value })}
            onKeyDown={handleKeyPress}
            onFocus={() => setIsInputFocused(true)}
            onBlur={() => setIsInputFocused(false)}
            className="w-full px-5 pt-4 pr-16 rounded-xl bg-gray-700 bg-opacity-20 text-white text-base md:text-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:ring-opacity-50 resize-none border border-gray-600 border-opacity-50"
            rows={1}
            style={{ minHeight: '4rem', maxHeight: '16rem' }}
            placeholder={isInputFocused ? '' : defaultQuestions[state.dynamicPlaceholderIndex]}
          />
        </div>
        <button
          onClick={handleSendMessage}
          disabled={!state.inputText.trim() || state.isLoading}
          className={`p-4 bg-gray-700 text-white rounded-xl shadow-lg transition-all duration-300 ease-in-out ${state.inputText.trim() ? 'bg-opacity-40 hover:bg-opacity-50' : 'bg-opacity-20'} disabled:opacity-50 disabled:cursor-not-allowed transform hover:scale-105 flex items-center justify-center`}
          style={{ height: '4rem', minWidth: '4rem' }}
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" />
          </svg>
        </button>
      </div>
    </div>
  );
}

export default ChatPanel;
