
import React from 'react';
import LoadingSpinner from './LoadingSpinner';

interface ImageDisplayProps {
  imageUrl: string | null;
  isLoading: boolean;
  error: string | null;
}

const ImageDisplay: React.FC<ImageDisplayProps> = ({ imageUrl, isLoading, error }) => {
  return (
    <div className="w-full aspect-video bg-gray-200 dark:bg-gray-700 rounded-lg flex items-center justify-center text-gray-500 dark:text-gray-400 overflow-hidden shadow-lg border-2 border-transparent focus-within:border-indigo-500 transition-all">
      {isLoading && (
        <div className="flex flex-col items-center gap-2">
          <LoadingSpinner className="w-10 h-10 text-indigo-500" />
          <p className="font-medium">Bild wird generiert...</p>
        </div>
      )}
      {error && !isLoading && <p className="text-red-500 p-4 text-center">{error}</p>}
      {!isLoading && !error && imageUrl && (
        <img src={imageUrl} alt="Bild zum Beschreiben" className="w-full h-full object-contain" />
      )}
      {!isLoading && !error && !imageUrl && (
        <div className="text-center p-6">
          <p className="mb-2">Scegli un tema per visualizzare l'immagine.</p>
          <p className="text-xs">L'immagine verrà generata automaticamente.</p>
        </div>
      )}
    </div>
  );
};

export default ImageDisplay;
