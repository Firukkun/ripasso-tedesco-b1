import React from 'react';

interface MarkdownRendererProps {
  text: string;
}

const MarkdownRenderer: React.FC<MarkdownRendererProps> = ({ text }) => {
  // Regex to find text between **...**
  const parts = text.split(/(\*\*.*?\*\*)/g);

  return (
    <p>
      {parts.map((part, index) => {
        if (part.startsWith('**') && part.endsWith('**')) {
          // It's a bold part, remove the asterisks and render as <strong>
          return <strong key={index}>{part.slice(2, -2)}</strong>;
        }
        // It's a normal text part
        return <span key={index}>{part}</span>;
      })}
    </p>
  );
};

export default MarkdownRenderer;
