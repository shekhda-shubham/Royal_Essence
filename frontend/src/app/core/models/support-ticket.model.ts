/**
 * Support ticket model interface
 */
export interface SupportTicket {
  _id: string;
  userEmail?: string;
  userName?: string;
  message: string;
  status?: 'pending' | 'solved' | 'not_solved' | 'closed' | null;
  createdAt?: string;
  updatedAt?: string;
}

