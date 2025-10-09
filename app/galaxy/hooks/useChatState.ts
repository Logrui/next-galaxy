'use client';

import { useReducer, useCallback } from 'react';

const initialState = {
  chatHistory: [],
  inputText: '',
  isLoading: false,
  isStreaming: false,
  showWelcomeMessage: true,
  isWindowExpanded: false,
  dynamicPlaceholderIndex: 0,
  showDynamicPlaceholderText: true,
};

type ChatAction = 
    | { type: 'SET_INPUT_TEXT'; payload: string }
    | { type: 'ADD_TO_CHAT_HISTORY'; payload: any[] }
    | { type: 'SET_IS_LOADING'; payload: boolean }
    | { type: 'SET_IS_STREAMING'; payload: boolean }
    | { type: 'SHOW_WELCOME_MESSAGE'; payload: boolean }
    | { type: 'SET_WINDOW_EXPANDED'; payload: boolean }
    | { type: 'SET_DYNAMIC_PLACEHOLDER_INDEX'; payload: number }
    | { type: 'SET_SHOW_DYNAMIC_PLACEHOLDER_TEXT'; payload: boolean }
    | { type: 'START_NEW_CHAT' };

interface ChatState {
    chatHistory: any[];
    inputText: string;
    isLoading: boolean;
    isStreaming: boolean;
    showWelcomeMessage: boolean;
    isWindowExpanded: boolean;
    dynamicPlaceholderIndex: number;
    showDynamicPlaceholderText: boolean;
}

function chatReducer(state: ChatState, action: ChatAction): ChatState {
  switch (action.type) {
    case 'SET_INPUT_TEXT':
      return { ...state, inputText: action.payload };
    case 'ADD_TO_CHAT_HISTORY':
      return { ...state, chatHistory: [...state.chatHistory, ...action.payload] };
    case 'SET_IS_LOADING':
      return { ...state, isLoading: action.payload };
    case 'SET_IS_STREAMING':
      return { ...state, isStreaming: action.payload };
    case 'SHOW_WELCOME_MESSAGE':
      return { ...state, showWelcomeMessage: action.payload };
    case 'SET_WINDOW_EXPANDED':
      return { ...state, isWindowExpanded: action.payload };
    case 'SET_DYNAMIC_PLACEHOLDER_INDEX':
        return { ...state, dynamicPlaceholderIndex: action.payload };
    case 'SET_SHOW_DYNAMIC_PLACEHOLDER_TEXT':
        return { ...state, showDynamicPlaceholderText: action.payload };
    case 'START_NEW_CHAT':
        return {
            ...state,
            chatHistory: [],
            inputText: '',
            showWelcomeMessage: true,
        };
    default:
      return state;
  }
}

export function useChatState() {
  const [state, dispatch] = useReducer(chatReducer, initialState);

  const handleSendMessage = useCallback(() => {
    if (state.inputText.trim() === '') return;

    const userMessage = { role: 'user', text: state.inputText };
    dispatch({ type: 'ADD_TO_CHAT_HISTORY', payload: [userMessage] });
    dispatch({ type: 'SET_INPUT_TEXT', payload: '' });
    dispatch({ type: 'SET_IS_LOADING', payload: true });
    dispatch({ type: 'SHOW_WELCOME_MESSAGE', payload: false });

    // Simulate a bot response
    setTimeout(() => {
      const botMessage = { role: 'bot', text: `This is a simulated response to: "${state.inputText}"` };
      dispatch({ type: 'ADD_TO_CHAT_HISTORY', payload: [botMessage] });
      dispatch({ type: 'SET_IS_LOADING', payload: false });
    }, 1500);
  }, [state.inputText]);

  return { state, dispatch, handleSendMessage };
}
