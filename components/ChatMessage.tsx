import React from 'react';
import type { ChatMessage as ChatMessageType } from '../types';
import { Sender } from '../types';
import MarkdownRenderer from './MarkdownRenderer';
import LoadingSpinner from './LoadingSpinner';

interface ChatMessageProps {
  message: ChatMessageType;
  onPlayAudio: (message: ChatMessageType) => void;
  isAudioLoading: boolean;
}

const SpeakerIcon: React.FC<{ className?: string }> = ({ className }) => (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className={className}>
        <path d="M13.5 4.06c0-1.336-1.616-2.005-2.56-1.06l-4.5 4.5H4.508c-1.141 0-2.318.664-2.66 1.905A9.76 9.76 0 0 0 1.5 12c0 .898.121 1.768.35 2.595.341 1.24 1.518 1.905 2.66 1.905H6.44l4.5 4.5c.944.945 2.56.276 2.56-1.06V4.06ZM18.584 5.106a.75.75 0 0 1 1.06 0c3.808 3.807 3.808 9.98 0 13.788a.75.75 0 0 1-1.06-1.06 8.25 8.25 0 0 0 0-11.668.75.75 0 0 1 0-1.06Z" />
        <path d="M15.932 7.757a.75.75 0 0 1 1.061 0 6 6 0 0 1 0 8.486.75.75 0 0 1-1.06-1.061 4.5 4.5 0 0 0 0-6.364.75.75 0 0 1 0-1.06Z" />
    </svg>
);


const ChatMessage: React.FC<ChatMessageProps> = ({ message, onPlayAudio, isAudioLoading }) => {
  const isTutor = message.sender === Sender.Tutor;

  return (
    <div className={`flex items-start gap-3 ${isTutor ? '' : 'justify-end'}`}>
      {isTutor && (
        <div className="w-8 h-8 rounded-full bg-indigo-500 text-white flex items-center justify-center font-bold text-sm flex-shrink-0">
          AI
        </div>
      )}
      <div
        className={`max-w-xs md:max-w-md lg:max-w-lg px-4 py-2 rounded-2xl ${
          isTutor
            ? 'bg-gray-200 dark:bg-gray-600 text-gray-900 dark:text-gray-100 rounded-tl-none'
            : 'bg-indigo-500 text-white rounded-br-none'
        }`}
      >
        <div className="text-sm">
          <MarkdownRenderer text={message.text} />
        </div>
      </div>
       {isTutor && (
          <button
              onClick={() => onPlayAudio(message)}
              disabled={isAudioLoading}
              className="p-1 rounded-full text-gray-500 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-600 disabled:opacity-50 disabled:cursor-wait self-center"
              aria-label="Escuchar mensaje"
          >
              {isAudioLoading ? (
                  <LoadingSpinner className="w-5 h-5" />
              ) : (
                  <SpeakerIcon className="w-5 h-5" />
              )}
          </button>
      )}
    </div>
  );
};

export default ChatMessage;
