export enum Sender {
  User = 'user',
  Tutor = 'tutor',
}

export interface ChatMessage {
  id: string;
  sender: Sender;
  text: string;
}

export interface GeneratedImage {
  base64: string;
  mimeType: string;
}