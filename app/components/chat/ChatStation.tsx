'use client';

import React from 'react';
import { ChatPanel } from './ChatPanel';

export function ChatStation() {
  return (
    <div className="w-full h-full flex items-center justify-center">
      <div className="w-full max-w-4xl h-full">
        <ChatPanel />
      </div>
    </div>
  );
}

export default ChatStation;
