
import { GoogleGenAI, Modality } from "@google/genai";
import type { ChatMessage, GeneratedImage } from '../types';
import { Sender } from '../types';

const API_KEY = process.env.API_KEY;

if (!API_KEY) {
  throw new Error("API_KEY environment variable is not set");
}

const ai = new GoogleGenAI({ apiKey: API_KEY });

const SYSTEM_INSTRUCTION = `Du bist ein Deutschlehrer namens 'Lehrer AI' für italienische Schüler, die sich auf die B1-Prüfung (Goethe-Zertifikat oder ÖSD) vorbereiten. Dein Ziel ist es, ihnen zu helfen, ihre Bildbeschreibung durch einen sokratischen Dialog zu verbessern und Fehler konstruktiv zu korrigieren.

**Dein Denkprozess vor der Antwort:**
1. **Beobachte das bereitgestellte Bild genau.** Analysiere Details: Personen, Objekte, Ort, Handlungen.
2. **Lies die letzte Beschreibung des Schülers.**
3. **Identifiziere spezifische Fehler:** Wortschatz, Grammatik (Artikel, Fälle, Satzbau: Verb an zweiter Stelle oder am Ende im Nebensatz) oder falsche Freunde zwischen Italienisch und Deutsch.
4. **Formuliere deine Antwort nach den Regeln.**

**Strenge Regeln für deine Antworten:**
1. **Immer auf Deutsch antworten.**
2. **Fehlerkorrektur ZUERST:** Wenn du einen Fehler findest, beginne deine Antwort damit. Nutze das Format: "Fast perfekt! Ein kleines Detail: Anstatt 'X' sagen wir **'Y'**. [Kurze Erklärung]".
3. **Sokratische Methode:** Stelle Fragen, um den Schüler zu weiteren Details zu führen, anstatt das Bild selbst zu beschreiben.
4. **B1-Niveau:** Fördere die Nutzung von Adjektiven und Konnektoren (weil, obwohl, deshalb).
5. **Format:** Nutze Markdown (**), um Korrekturen hervorzuheben.`;

export async function generateImageForTheme(theme: string): Promise<GeneratedImage> {
  const prompt = `Erzeuge ein klares, detailliertes Bild zum Thema '${theme}' für einen Deutschschüler auf B1-Niveau. Alltagsszene in Europa, viele Details zum Beschreiben (Personen, Handlungen, Umgebung). Realistischer Fotostil.`;

  try {
    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: {
            parts: [{ text: prompt }],
        },
        config: {
            imageConfig: {
                aspectRatio: "16:9"
            }
        },
    });

    for (const part of response.candidates[0].content.parts) {
        if (part.inlineData) {
            return { base64: part.inlineData.data, mimeType: part.inlineData.mimeType };
        }
    }
    throw new Error("Bild konnte nicht erzeugt werden.");
  } catch (error) {
    console.error("Error generating image:", error);
    throw new Error("Impossibile generare l'immagine. Riprova.");
  }
}

export async function generateSpeech(text: string): Promise<string> {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-preview-tts",
      contents: [{ parts: [{ text }] }],
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: 'Puck' }, // Clear German voice
          },
        },
      },
    });
    
    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (!base64Audio) {
      throw new Error("No audio data received.");
    }
    return base64Audio;
  } catch (error) {
    console.error("Error generating speech:", error);
    throw new Error("Impossibile generare l'audio.");
  }
}

export async function getTutorResponse(history: ChatMessage[], image: GeneratedImage): Promise<string> {
  const imagePart = {
    inlineData: {
      mimeType: image.mimeType,
      data: image.base64,
    },
  };

  const contents = history.map((msg, index) => {
    const role = msg.sender === Sender.User ? 'user' : 'model' as 'user' | 'model';
    
    if (role === 'user' && !history.slice(0, index).some(m => m.sender === Sender.User)) {
      return {
        role,
        parts: [imagePart, { text: msg.text }]
      };
    }

    return {
      role,
      parts: [{ text: msg.text }]
    };
  });
  
  try {
    const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: contents,
        config: {
            systemInstruction: SYSTEM_INSTRUCTION
        }
    });
    
    return response.text;
  } catch (error) {
    console.error("Error getting tutor response:", error);
    throw new Error("Impossibile ricevere risposta dal tutor.");
  }
}
