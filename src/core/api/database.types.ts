// INITIAL VERSION, written by hand from supabase/migrations/20261219120000_core__bootstrap.sql.
// Run `npm run types:gen -- <dev-project-id>` to replace it with the file the Supabase CLI generates.
// Nothing imports this file before M5.

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  public: {
    Tables: {
      audit_log: {
        Row: {
          id: number;
          at: string;
          actor: string | null;
          action: string;
          entity: string;
          entity_id: string | null;
          old_row: Json | null;
          new_row: Json | null;
        };
        Insert: never;
        Update: never;
        Relationships: [];
      };
      articles: {
        Row: {
          id: string;
          slug: string;
          title_fa: string;
          summary_fa: string;
          body_fa: string;
          title_en: string;
          summary_en: string;
          body_en: string;
          published: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          slug?: string;
          title_fa?: string;
          summary_fa?: string;
          body_fa?: string;
          title_en?: string;
          summary_en?: string;
          body_en?: string;
          published?: boolean;
        };
        Update: {
          slug?: string;
          title_fa?: string;
          summary_fa?: string;
          body_fa?: string;
          title_en?: string;
          summary_en?: string;
          body_en?: string;
          published?: boolean;
        };
        Relationships: [];
      };
      paper_trades: {
        Row: {
          id: string;
          user_id: string;
          symbol: string;
          direction: 'buy' | 'sell';
          volume: number;
          entry_price: number;
          stop_loss: number | null;
          take_profit: number | null;
          status: 'open' | 'closed';
          exit_price: number | null;
          pnl: number | null;
          close_reason: string | null;
          opened_at: string;
          closed_at: string | null;
        };
        Insert: {
          symbol?: string;
          direction?: 'buy' | 'sell';
          volume?: number;
          entry_price?: number;
          stop_loss?: number | null;
          take_profit?: number | null;
          status?: 'open' | 'closed';
          exit_price?: number | null;
          pnl?: number | null;
          close_reason?: string | null;
        };
        Update: {
          symbol?: string;
          direction?: 'buy' | 'sell';
          volume?: number;
          entry_price?: number;
          stop_loss?: number | null;
          take_profit?: number | null;
          status?: 'open' | 'closed';
          exit_price?: number | null;
          pnl?: number | null;
          close_reason?: string | null;
        };
        Relationships: [];
      };
      journal_entries: {
        Row: {
          id: string;
          user_id: string;
          title: string;
          body: string;
          created_at: string;
          updated_at: string;
          symbol: string | null;
          direction: 'buy' | 'sell' | null;
          volume: number | null;
          entry_price: number | null;
          exit_price: number | null;
          stop_loss: number | null;
          take_profit: number | null;
          pnl: number | null;
          commission: number | null;
          swap: number | null;
          traded_at: string | null;
          followed_plan: boolean | null;
          emotion: 'calm' | 'confident' | 'fear' | 'greed' | 'revenge' | 'tired' | null;
        };
        Insert: {
          title: string;
          body?: string;
          symbol?: string | null;
          direction?: 'buy' | 'sell' | null;
          volume?: number | null;
          entry_price?: number | null;
          exit_price?: number | null;
          stop_loss?: number | null;
          take_profit?: number | null;
          pnl?: number | null;
          commission?: number | null;
          swap?: number | null;
          traded_at?: string | null;
          followed_plan?: boolean | null;
          emotion?: 'calm' | 'confident' | 'fear' | 'greed' | 'revenge' | 'tired' | null;
        };
        Update: {
          title?: string;
          body?: string;
          symbol?: string | null;
          direction?: 'buy' | 'sell' | null;
          volume?: number | null;
          entry_price?: number | null;
          exit_price?: number | null;
          stop_loss?: number | null;
          take_profit?: number | null;
          pnl?: number | null;
          commission?: number | null;
          swap?: number | null;
          traded_at?: string | null;
          followed_plan?: boolean | null;
          emotion?: 'calm' | 'confident' | 'fear' | 'greed' | 'revenge' | 'tired' | null;
        };
        Relationships: [];
      };
      module_state: {
        Row: {
          module_id: string;
          status: 'enabled' | 'disabled' | 'updating';
          message: Json | null;
          eta: string | null;
          updated_by: string | null;
          updated_at: string;
        };
        Insert: never;
        Update: { status?: 'enabled' | 'disabled' | 'updating'; message?: Json | null; eta?: string | null };
        Relationships: [];
      };
      profiles: {
        Row: { id: string; display_name: string | null; preferences: Json; created_at: string };
        Insert: never;
        Update: { display_name?: string | null; preferences?: Json };
        Relationships: [];
      };
      system_alerts: {
        Row: {
          id: string;
          user_id: string;
          module_id: string;
          severity: 'info' | 'warning' | 'critical';
          message_key: string;
          params: Json;
          dedupe_key: string | null;
          created_at: string;
          read_at: string | null;
        };
        Insert: {
          id?: string;
          user_id?: string;
          module_id: string;
          severity: 'info' | 'warning' | 'critical';
          message_key: string;
          params?: Json;
          dedupe_key?: string | null;
          created_at?: string;
          read_at?: string | null;
        };
        Update: { read_at?: string | null };
        Relationships: [];
      };
      user_roles: {
        Row: { user_id: string; role: 'admin' | 'owner' };
        Insert: never;
        Update: never;
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      has_role: { Args: { required: string }; Returns: boolean };
      module_is_enabled: { Args: { mid: string }; Returns: boolean };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
