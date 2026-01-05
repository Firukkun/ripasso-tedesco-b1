
import React, { useState, useCallback, useMemo, useRef } from 'react';
import ThemeSelector from './components/ThemeSelector';
import ImageDisplay from './components/ImageDisplay';
import ChatInterface from './components/ChatInterface';
import { generateImageForTheme, getTutorResponse, generateSpeech } from './services/geminiService';
import type { ChatMessage, GeneratedImage } from './types';
import { Sender } from './types';

declare global {
  interface Window {
    webkitAudioContext: typeof AudioContext;
  }
}

function decode(base64: string) {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

async function decodeAudioData(
  data: Uint8Array,
  ctx: AudioContext,
  sampleRate: number,
  numChannels: number,
): Promise<AudioBuffer> {
  const dataInt16 = new Int16Array(data.buffer);
  const frameCount = dataInt16.length / numChannels;
  const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);

  for (let channel = 0; channel < numChannels; channel++) {
    const channelData = buffer.getChannelData(channel);
    for (let i = 0; i < frameCount; i++) {
      channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
    }
  }
  return buffer;
}


const App: React.FC = () => {
  const [selectedTheme, setSelectedTheme] = useState<string | null>(null);
  const [imageData, setImageData] = useState<GeneratedImage | null>(null);
  const [isGeneratingImage, setIsGeneratingImage] = useState<boolean>(false);
  const [imageError, setImageError] = useState<string | null>(null);

  const [chatHistory, setChatHistory] = useState<ChatMessage[]>([]);
  const [userInput, setUserInput] = useState<string>('');
  const [isTutorReplying, setIsTutorReplying] = useState<boolean>(false);
  const [audioLoadingMessageId, setAudioLoadingMessageId] = useState<string | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);


  const imageUrl = useMemo(() => {
    if (!imageData) return null;
    return `data:${imageData.mimeType};base64,${imageData.base64}`;
  }, [imageData]);

  const handleThemeSelect = useCallback(async (theme: string) => {
    if (theme === selectedTheme) return;

    setSelectedTheme(theme);
    setIsGeneratingImage(true);
    setImageData(null);
    setImageError(null);
    setChatHistory([]);
    setUserInput('');

    try {
      const generatedImage = await generateImageForTheme(theme);
      setImageData(generatedImage);
      setChatHistory([
        {
          id: `msg-${Date.now()}`,
          sender: Sender.Tutor,
          text: `Sehr gut! Du hast das Thema '${theme}' gewählt. Bitte beschreibe dieses Bild. Was kannst du darauf sehen?`,
        },
      ]);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Ein unbekannter Fehler ist aufgetreten.";
      setImageError(errorMessage);
    } finally {
      setIsGeneratingImage(false);
    }
  }, [selectedTheme]);

  const handleSendMessage = useCallback(async () => {
    if (!userInput.trim()) return;

    const newUserMessage: ChatMessage = { id: `msg-${Date.now()}`, sender: Sender.User, text: userInput };
    const newHistory = [...chatHistory, newUserMessage];
    setChatHistory(newHistory);
    setUserInput('');
    setIsTutorReplying(true);

    try {
      if (!imageData) {
        throw new Error("Noch kein Bild zum Beschreiben.");
      }
      const tutorResponse = await getTutorResponse(newHistory, imageData);
      setChatHistory(prevHistory => [
        ...prevHistory,
        { id: `msg-${Date.now()}-tutor`, sender: Sender.Tutor, text: tutorResponse },
      ]);
    } catch (error) {
       setChatHistory(prevHistory => [
        ...prevHistory,
        { id: `msg-${Date.now()}-error`, sender: Sender.Tutor, text: "Tut mir leid, es gab einen Fehler. Bitte versuche es noch einmal." },
      ]);
    } finally {
      setIsTutorReplying(false);
    }
  }, [userInput, chatHistory, imageData]);
  
  const handlePlayAudio = useCallback(async (message: ChatMessage) => {
    if (audioLoadingMessageId) return;

    if (!audioCtxRef.current) {
        audioCtxRef.current = new (window.AudioContext || window.webkitAudioContext)({sampleRate: 24000});
    }
    const audioCtx = audioCtxRef.current;

    setAudioLoadingMessageId(message.id);
    try {
      const base64Audio = await generateSpeech(message.text);
      const audioBuffer = await decodeAudioData(
        decode(base64Audio),
        audioCtx,
        24000,
        1,
      );
      const source = audioCtx.createBufferSource();
      source.buffer = audioBuffer;
      source.connect(audioCtx.destination);
      source.start();
      
      source.onended = () => {
        setAudioLoadingMessageId(null);
      };

    } catch (error) {
        console.error("Failed to play audio", error);
        setAudioLoadingMessageId(null);
    }
  }, [audioLoadingMessageId]);
  
  const isInteractionDisabled = !imageUrl || isGeneratingImage;

  return (
    <div className="min-h-screen flex flex-col items-center p-4 sm:p-6 lg:p-8 text-gray-900 dark:text-gray-100 font-sans bg-gray-50 dark:bg-gray-900 transition-colors">
      <header className="text-center mb-8">
        <h1 className="text-4xl sm:text-5xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-gray-800 via-red-600 to-yellow-500 dark:from-white dark:via-red-500 dark:to-yellow-400">
          Deutsch B1 Tutor
        </h1>
        <p className="mt-3 text-lg text-gray-600 dark:text-gray-300 max-w-2xl">
          Esercitati per il Goethe-Zertifikat B1. Descrivi le immagini in tedesco e ricevi correzioni puntuali.
        </p>
      </header>

      <main className="w-full max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-8 flex-grow">
        <div className="flex flex-col gap-6">
          <ThemeSelector onThemeSelect={handleThemeSelect} disabled={isGeneratingImage} />
          <ImageDisplay imageUrl={imageUrl} isLoading={isGeneratingImage} error={imageError} />
        </div>
        <div className="flex flex-col h-full min-h-[500px]">
          <h2 className="text-sm font-semibold text-gray-500 dark:text-gray-400 mb-2 uppercase tracking-wider">
            Dialogo in Tedesco
          </h2>
          <div className="flex-grow shadow-2xl rounded-xl">
             <ChatInterface
                messages={chatHistory}
                userInput={userInput}
                onUserInput={setUserInput}
                onSendMessage={handleSendMessage}
                isTutorReplying={isTutorReplying}
                isInteractionDisabled={isInteractionDisabled}
                onPlayAudio={handlePlayAudio}
                audioLoadingMessageId={audioLoadingMessageId}
            />
          </div>
        </div>
      </main>

       <footer className="mt-12 py-6 text-center text-sm text-gray-500 dark:text-gray-400 border-t border-gray-200 dark:border-gray-800 w-full max-w-4xl">
        <p>Potenziato da Gemini API • Ottimizzato per studenti italiani di tedesco.</p>
      </footer>
    </div>
  );
};

export default App;
