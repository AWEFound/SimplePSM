export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      check_ins: {
        Row: {
          company_id: string
          created_at: string
          gps_lat: number | null
          gps_lng: number | null
          id: string
          match_confidence: number | null
          notes: string | null
          occurred_at: string
          snapshot_url: string | null
          staff_id: string
          status: Database["public"]["Enums"]["checkin_status"]
          type: Database["public"]["Enums"]["checkin_type"]
          verification_status: string | null
        }
        Insert: {
          company_id: string
          created_at?: string
          gps_lat?: number | null
          gps_lng?: number | null
          id?: string
          match_confidence?: number | null
          notes?: string | null
          occurred_at?: string
          snapshot_url?: string | null
          staff_id: string
          status?: Database["public"]["Enums"]["checkin_status"]
          type?: Database["public"]["Enums"]["checkin_type"]
          verification_status?: string | null
        }
        Update: {
          company_id?: string
          created_at?: string
          gps_lat?: number | null
          gps_lng?: number | null
          id?: string
          match_confidence?: number | null
          notes?: string | null
          occurred_at?: string
          snapshot_url?: string | null
          staff_id?: string
          status?: Database["public"]["Enums"]["checkin_status"]
          type?: Database["public"]["Enums"]["checkin_type"]
          verification_status?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "check_ins_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "check_ins_staff_id_fkey"
            columns: ["staff_id"]
            isOneToOne: false
            referencedRelation: "staff"
            referencedColumns: ["id"]
          },
        ]
      }
      companies: {
        Row: {
          billing_cycle: string
          created_at: string
          id: string
          name: string
          plan: string
          subscription_status: string
          work_end_time: string | null
          work_start_time: string | null
        }
        Insert: {
          billing_cycle?: string
          created_at?: string
          id?: string
          name: string
          plan?: string
          subscription_status?: string
          work_end_time?: string | null
          work_start_time?: string | null
        }
        Update: {
          billing_cycle?: string
          created_at?: string
          id?: string
          name?: string
          plan?: string
          subscription_status?: string
          work_end_time?: string | null
          work_start_time?: string | null
        }
        Relationships: []
      }
      departments: {
        Row: {
          company_id: string
          created_at: string
          id: string
          name: string
        }
        Insert: {
          company_id: string
          created_at?: string
          id?: string
          name: string
        }
        Update: {
          company_id?: string
          created_at?: string
          id?: string
          name?: string
        }
        Relationships: [
          {
            foreignKeyName: "departments_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          company_id: string | null
          created_at: string
          email: string | null
          full_name: string | null
          id: string
          referral_code: string | null
          referred_by: string | null
        }
        Insert: {
          avatar_url?: string | null
          company_id?: string | null
          created_at?: string
          email?: string | null
          full_name?: string | null
          id: string
          referral_code?: string | null
          referred_by?: string | null
        }
        Update: {
          avatar_url?: string | null
          company_id?: string | null
          created_at?: string
          email?: string | null
          full_name?: string | null
          id?: string
          referral_code?: string | null
          referred_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "profiles_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "profiles_referred_by_fkey"
            columns: ["referred_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      reports: {
        Row: {
          company_id: string
          generated_at: string
          id: string
          kind: string
          pdf_url: string | null
          period: string
          xlsx_url: string | null
        }
        Insert: {
          company_id: string
          generated_at?: string
          id?: string
          kind: string
          pdf_url?: string | null
          period: string
          xlsx_url?: string | null
        }
        Update: {
          company_id?: string
          generated_at?: string
          id?: string
          kind?: string
          pdf_url?: string | null
          period?: string
          xlsx_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "reports_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      staff: {
        Row: {
          company_id: string
          created_at: string
          department_id: string | null
          email: string | null
          employee_code: string | null
          full_name: string
          id: string
          phone: string | null
          photo_url: string | null
          status: string
          user_id: string | null
        }
        Insert: {
          company_id: string
          created_at?: string
          department_id?: string | null
          email?: string | null
          employee_code?: string | null
          full_name: string
          id?: string
          phone?: string | null
          photo_url?: string | null
          status?: string
          user_id?: string | null
        }
        Update: {
          company_id?: string
          created_at?: string
          department_id?: string | null
          email?: string | null
          employee_code?: string | null
          full_name?: string
          id?: string
          phone?: string | null
          photo_url?: string | null
          status?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "staff_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "staff_department_id_fkey"
            columns: ["department_id"]
            isOneToOne: false
            referencedRelation: "departments"
            referencedColumns: ["id"]
          },
        ]
      }
      tasks: {
        Row: {
          company_id: string | null
          created_at: string
          description: string | null
          due_date: string | null
          id: string
          staff_id: string
          status: string
          title: string
        }
        Insert: {
          company_id?: string | null
          created_at?: string
          description?: string | null
          due_date?: string | null
          id?: string
          staff_id: string
          status?: string
          title: string
        }
        Update: {
          company_id?: string | null
          created_at?: string
          description?: string | null
          due_date?: string | null
          id?: string
          staff_id?: string
          status?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "tasks_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tasks_staff_id_fkey"
            columns: ["staff_id"]
            isOneToOne: false
            referencedRelation: "staff"
            referencedColumns: ["id"]
          },
        ]
      }
      telegram_settings: {
        Row: {
          alert_group_id: string | null
          company_id: string
          hr_group_id: string | null
          notify_absences: boolean
          notify_daily_summary: boolean
          notify_monthly_report: boolean
          notify_realtime: boolean
          updated_at: string
        }
        Insert: {
          alert_group_id?: string | null
          company_id: string
          hr_group_id?: string | null
          notify_absences?: boolean
          notify_daily_summary?: boolean
          notify_monthly_report?: boolean
          notify_realtime?: boolean
          updated_at?: string
        }
        Update: {
          alert_group_id?: string | null
          company_id?: string
          hr_group_id?: string | null
          notify_absences?: boolean
          notify_daily_summary?: boolean
          notify_monthly_report?: boolean
          notify_realtime?: boolean
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "telegram_settings_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: true
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          company_id: string | null
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          company_id?: string | null
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          company_id?: string | null
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_roles_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      wallet_transactions: {
        Row: {
          amount: number
          created_at: string
          id: string
          metadata: Json | null
          status: Database["public"]["Enums"]["wallet_tx_status"]
          type: Database["public"]["Enums"]["wallet_tx_type"]
          wallet_id: string
        }
        Insert: {
          amount: number
          created_at?: string
          id?: string
          metadata?: Json | null
          status?: Database["public"]["Enums"]["wallet_tx_status"]
          type: Database["public"]["Enums"]["wallet_tx_type"]
          wallet_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          id?: string
          metadata?: Json | null
          status?: Database["public"]["Enums"]["wallet_tx_status"]
          type?: Database["public"]["Enums"]["wallet_tx_type"]
          wallet_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "wallet_transactions_wallet_id_fkey"
            columns: ["wallet_id"]
            isOneToOne: false
            referencedRelation: "wallets"
            referencedColumns: ["user_id"]
          },
        ]
      }
      wallets: {
        Row: {
          balance: number
          created_at: string
          user_id: string
        }
        Insert: {
          balance?: number
          created_at?: string
          user_id: string
        }
        Update: {
          balance?: number
          created_at?: string
          user_id?: string
        }
        Relationships: []
      }
      withdrawals: {
        Row: {
          amount: number
          created_at: string
          id: string
          method: Database["public"]["Enums"]["withdrawal_method"]
          payout_details: Json
          status: Database["public"]["Enums"]["wallet_tx_status"]
          transaction_id: string | null
          user_id: string
        }
        Insert: {
          amount: number
          created_at?: string
          id?: string
          method: Database["public"]["Enums"]["withdrawal_method"]
          payout_details: Json
          status?: Database["public"]["Enums"]["wallet_tx_status"]
          transaction_id?: string | null
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          id?: string
          method?: Database["public"]["Enums"]["withdrawal_method"]
          payout_details?: Json
          status?: Database["public"]["Enums"]["wallet_tx_status"]
          transaction_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "withdrawals_transaction_id_fkey"
            columns: ["transaction_id"]
            isOneToOne: false
            referencedRelation: "wallet_transactions"
            referencedColumns: ["id"]
          },
        ]
      }
      work_activities: {
        Row: {
          category: string
          company_id: string
          created_at: string
          description: string | null
          hours_spent: number
          id: string
          logged_date: string
          staff_id: string
          title: string
        }
        Insert: {
          category?: string
          company_id: string
          created_at?: string
          description?: string | null
          hours_spent?: number
          id?: string
          logged_date?: string
          staff_id: string
          title: string
        }
        Update: {
          category?: string
          company_id?: string
          created_at?: string
          description?: string | null
          hours_spent?: number
          id?: string
          logged_date?: string
          staff_id?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "work_activities_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "work_activities_staff_id_fkey"
            columns: ["staff_id"]
            isOneToOne: false
            referencedRelation: "staff"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      create_company_and_admin: {
        Args: { company_name: string; full_name: string }
        Returns: string
      }
      current_company_id: { Args: never; Returns: string }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      join_company: {
        Args: { full_name: string; invite_company_id: string }
        Returns: undefined
      }
      process_referral_bonus: {
        Args: { p_new_user_id: string; p_subscription_amount: number }
        Returns: undefined
      }
      request_withdrawal: {
        Args: { p_amount: number; p_details: Json; p_method: string }
        Returns: string
      }
    }
    Enums: {
      app_role: "admin" | "hr" | "staff" | "super_admin"
      checkin_status: "on_time" | "late" | "absent" | "early"
      checkin_type: "in" | "out"
      wallet_tx_status: "pending" | "completed" | "failed"
      wallet_tx_type: "referral_bonus" | "withdrawal" | "subscription_credit"
      withdrawal_method: "bank_account" | "crypto"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "hr", "staff", "super_admin"],
      checkin_status: ["on_time", "late", "absent", "early"],
      checkin_type: ["in", "out"],
      wallet_tx_status: ["pending", "completed", "failed"],
      wallet_tx_type: ["referral_bonus", "withdrawal", "subscription_credit"],
      withdrawal_method: ["bank_account", "crypto"],
    },
  },
} as const

