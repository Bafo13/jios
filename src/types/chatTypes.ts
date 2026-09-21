export type ChatMessageType = 'text' | 'voice' | 'system' | 'ai_prompt' | 'ai_response';
export type AiAction = 'none' | 'task_created' | 'snag_created' | 'material_requested' | 'escalated';

export interface ChatChannel {
  id: string;
  org_id: string;
  project_id: string | null;
  type: string; // 'direct' | 'group' | 'project'
  name: string | null;
  participants: string[];
  created_at: string;
  updated_at: string;
}

export interface ChatMessage {
  id: string;
  channel_id: string;
  sender_id: string | null; // null for system/AI
  message_type: ChatMessageType;
  content: string;
  file_url: string | null;
  ai_metadata: any | null; // e.g. { confidence, action_taken }
  created_at: string;
  
  // Relations
  profiles?: {
    id: string;
    first_name: string;
    last_name: string;
    role: string;
  };
}

export interface AiConversation {
  id: string;
  project_id: string | null;
  org_id: string;
  user_id: string;
  question_text: string;
  response_text: string | null;
  confidence_score: number | null;
  action_taken: AiAction | null;
  source_cited: string | null;
  boss_busy_session_id: string | null;
  created_at: string;
}

export interface AiProjectConfig {
  id: string;
  project_id: string;
  org_id: string;
  system_prompt: string | null;
  approval_limit_amount: number;
  escalation_rules: any;
  knowledge_items: any;
  boss_busy_active: boolean;
  boss_busy_session_id: string | null;
  boss_busy_activated_at: string | null;
  updated_at: string;
  updated_by: string | null;
}
