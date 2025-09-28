export interface SalesRecord {
  [key: string]: string | number;
}

export enum MessageAuthor {
  USER = 'user',
  MODEL = 'model',
  SYSTEM = 'system',
}

export interface ChatMessage {
  author: MessageAuthor;
  text: string;
}

export enum AgentStatus {
  OFF = 'OFF',
  IDLE = 'IDLE',
  THINKING = 'THINKING',
  ERROR = 'ERROR',
}

export interface AnomalyDetails {
    merchantName: string;
    previousQuantity: number;
    currentQuantity: number;
    changeDescription: string;
    details: string;
    recipientEmail?: string;
}