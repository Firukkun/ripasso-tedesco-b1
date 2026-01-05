
import React, { useRef, useEffect, useState } from 'react';
import type { ChatMessage as ChatMessageType } from '../types';
import ChatMessage from './ChatMessage';
import LoadingSpinner from './LoadingSpinner';

interface SpeechRecognition extends EventTarget {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onend: (() => void) | null;
  onresult: ((event: SpeechRecognitionEvent) => void) | null;
  start: () => void;
  stop: () => void;
}

interface SpeechRecognitionEvent extends Event {
  readonly resultIndex: number;
  readonly results: SpeechRecognitionResultList;
}

interface SpeechRecognitionResultList {
  readonly length: number;
  item(index: number): SpeechRecognitionResult;
  [index: number]: SpeechRecognitionResult;
}

interface SpeechRecognitionResult {
  readonly isFinal: boolean;
  readonly length: number;
  item(index: number): SpeechRecognitionAlternative;
  [index: number]: SpeechRecognitionAlternative;
}

interface SpeechRecognitionAlternative {
  readonly transcript: string;
  readonly confidence: number;
}

declare global {
  interface Window {
    SpeechRecognition: { new (): SpeechRecognition };
    webkitSpeechRecognition: { new (): SpeechRecognition };
  }
}


interface ChatInterfaceProps {
  messages: ChatMessageType[];
  userInput: string;
  onUserInput: (input: string) => void;
  onSendMessage: () => void;
  isTutorReplying: boolean;
  isInteractionDisabled: boolean;
  onPlayAudio: (message: ChatMessageType) => void;
  audioLoadingMessageId: string | null;
}

const SendIcon: React.FC<{ className?: string }> = ({ className }) => (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className={className}>
        <path d="M3.478 2.404a.75.75 0 0 0-.926.941l2.432 7.905H13.5a.75.75 0 0 1 0 1.5H4.984l-2.432 7.905a.75.75 0 0 0 .926.94 60.519 60.519 0 0 0 18.445-8.986.75.75 0 0 0 0-1.218A60.517 60.517 0 0 0 3.478 2.404Z" />
    </svg>
);

const MicrophoneIcon: React.FC<{ className?: string }> = ({ className }) => (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className={className}>
        <path d="M12 1.75a3.25 3.25 0 0 0-3.25 3.25v7.5A3.25 3.25 0 0 0 12 15.75a3.25 3.25 0 0 0 3.25-3.25v-7.5A3.25 3.25 0 0 0 12 1.75Z" />
        <path d="M10.75 19.5c0 .414.336.75.75.75h1a.75.75 0 0 0 .75-.75v-2.121a7.002 7.002 0 0 0 5.428-6.129.75.75 0 0 0-1.482-.258A5.502 5.502 0 0 1 12 16.5a5.502 5.502 0 0 1-5.446-4.758.75.75 0 0 0-1.482.258A7.002 7.002 0 0 0 10.75 17.379V19.5Z" />
    </svg>
);

const ChatInterface: React.FC<ChatInterfaceProps> = ({
  messages,
  userInput,
  onUserInput,
  onSendMessage,
  isTutorReplying,
  isInteractionDisabled,
  onPlayAudio,
  audioLoadingMessageId,
}) => {
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<SpeechRecognition | null>(null);
  const [isListening, setIsListening] = useState(false);
  const initialUserText = useRef('');

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isTutorReplying]);

  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = 'de-DE';

    recognition.onresult = (event) => {
      let interim_transcript = '';
      let final_transcript = '';

      for (let i = event.resultIndex; i < event.results.length; ++i) {
        if (event.results[i].isFinal) {
          final_transcript += event.results[i][0].transcript;
        } else {
          interim_transcript += event.results[i][0].transcript;
        }
      }
      onUserInput(initialUserText.current + final_transcript + interim_transcript);
    };

    recognition.onend = () => setIsListening(false);
    
    recognitionRef.current = recognition;
  }, [onUserInput]);
  
  const handleToggleListening = () => {
    const recognition = recognitionRef.current;
    if (!recognition) return;

    if (isListening) {
      recognition.stop();
      setIsListening(false);
    } else {
      initialUserText.current = userInput.trim() ? userInput.trim() + ' ' : '';
      recognition.start();
      setIsListening(true);
    }
  };


  const handleKeyPress = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && !isTutorReplying && userInput.trim()) {
      onSendMessage();
    }
  };

  return (
    <div className="flex flex-col h-full bg-white dark:bg-gray-800 rounded-lg shadow-lg overflow-hidden">
      <div className="flex-1 p-4 space-y-4 overflow-y-auto">
        {messages.map((msg, index) => (
          <ChatMessage 
            key={msg.id || index} 
            message={msg} 
            onPlayAudio={onPlayAudio}
            isAudioLoading={audioLoadingMessageId === msg.id}
          />
        ))}
        {isTutorReplying && (
            <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-full bg-indigo-500 text-white flex items-center justify-center font-bold text-xs flex-shrink-0">
                    DE
                </div>
                <div className="max-w-xs md:max-w-md lg:max-w-lg px-4 py-3 rounded-2xl bg-gray-200 dark:bg-gray-600 text-gray-900 dark:text-gray-100 rounded-tl-none flex items-center">
                    <LoadingSpinner className="w-4 h-4" />
                </div>
            </div>
        )}
        <div ref={messagesEndRef} />
      </div>
      <div className="border-t border-gray-200 dark:border-gray-700 p-4">
        <div className="relative">
          <input
            type="text"
            value={userInput}
            onChange={(e) => onUserInput(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder={isInteractionDisabled ? "Scegli un tema per iniziare..." : "Descrivi la foto in tedesco..."}
            disabled={isInteractionDisabled || isTutorReplying}
            className="w-full pl-4 pr-24 py-2 border border-gray-300 dark:border-gray-600 rounded-full focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-gray-50 dark:bg-gray-700 disabled:opacity-60"
          />
          <div className="absolute right-1 top-1/2 -translate-y-1/2 flex items-center">
             <button
                onClick={handleToggleListening}
                disabled={isInteractionDisabled || isTutorReplying}
                className={`p-2 rounded-full hover:bg-gray-200 dark:hover:bg-gray-600 focus:outline-none ${isListening ? 'text-red-500' : 'text-gray-500 dark:text-gray-400'}`}
                aria-label={isListening ? "Stop" : "Registra"}
            >
                <MicrophoneIcon className="w-5 h-5" />
            </button>
            <button
              onClick={onSendMessage}
              disabled={isInteractionDisabled || isTutorReplying || !userInput.trim()}
              className="p-2 rounded-full text-white bg-indigo-500 hover:bg-indigo-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:bg-gray-400 disabled:cursor-not-allowed"
            >
              <SendIcon className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ChatInterface;
