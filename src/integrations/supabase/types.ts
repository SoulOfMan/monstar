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
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      admin_allowlist: {
        Row: {
          created_at: string
          email: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
        }
        Update: {
          created_at?: string
          email?: string
        }
        Relationships: []
      }
      community_signups: {
        Row: {
          audience: string | null
          captcha_score: number | null
          country: string | null
          created_at: string
          email: string
          id: string
          name: string
          phone: string | null
          social: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          audience?: string | null
          captcha_score?: number | null
          country?: string | null
          created_at?: string
          email: string
          id?: string
          name: string
          phone?: string | null
          social?: string | null
          updated_at?: string
        }
        Update: {
          audience?: string | null
          captcha_score?: number | null
          country?: string | null
          created_at?: string
          email?: string
          id?: string
          name?: string
          phone?: string | null
          social?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      content_entries: {
        Row: {
          body: string
          created_at: string
          id: string
          image_url: string | null
          kind: string
          label: string | null
          link: string | null
          position: number
          published: boolean
          section: string | null
          steps: string[]
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          body?: string
          created_at?: string
          id?: string
          image_url?: string | null
          kind: string
          label?: string | null
          link?: string | null
          position?: number
          published?: boolean
          section?: string | null
          steps?: string[]
          title: string
          updated_at?: string
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          image_url?: string | null
          kind?: string
          label?: string | null
          link?: string | null
          position?: number
          published?: boolean
          section?: string | null
          steps?: string[]
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      download_codes: {
        Row: {
          attempts: number
          captcha_score: number | null
          code_hash: string
          created_at: string
          email: string
          expires_at: string
          id: string
          last_sent_at: string
          resource_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          captcha_score?: number | null
          code_hash: string
          created_at?: string
          email: string
          expires_at: string
          id?: string
          last_sent_at?: string
          resource_id: string
          updated_at?: string
        }
        Update: {
          attempts?: number
          captcha_score?: number | null
          code_hash?: string
          created_at?: string
          email?: string
          expires_at?: string
          id?: string
          last_sent_at?: string
          resource_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "download_codes_resource_id_fkey"
            columns: ["resource_id"]
            isOneToOne: false
            referencedRelation: "download_resources"
            referencedColumns: ["id"]
          },
        ]
      }
      download_events: {
        Row: {
          captcha_score: number | null
          created_at: string
          email: string
          id: string
          name: string
          resource_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          captcha_score?: number | null
          created_at?: string
          email: string
          id?: string
          name: string
          resource_id: string
          updated_at?: string
        }
        Update: {
          captcha_score?: number | null
          created_at?: string
          email?: string
          id?: string
          name?: string
          resource_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "download_events_resource_id_fkey"
            columns: ["resource_id"]
            isOneToOne: false
            referencedRelation: "download_resources"
            referencedColumns: ["id"]
          },
        ]
      }
      download_files: {
        Row: {
          created_at: string
          resource_id: string
          storage_path: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          resource_id: string
          storage_path: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          resource_id?: string
          storage_path?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "download_files_resource_id_fkey"
            columns: ["resource_id"]
            isOneToOne: true
            referencedRelation: "download_resources"
            referencedColumns: ["id"]
          },
        ]
      }
      download_ratings: {
        Row: {
          captcha_score: number | null
          created_at: string
          id: string
          resource_id: string
          stars: number
          updated_at: string
          voter_hash: string
        }
        ComputedFields: never
        Insert: {
          captcha_score?: number | null
          created_at?: string
          id?: string
          resource_id: string
          stars: number
          updated_at?: string
          voter_hash: string
        }
        Update: {
          captcha_score?: number | null
          created_at?: string
          id?: string
          resource_id?: string
          stars?: number
          updated_at?: string
          voter_hash?: string
        }
        Relationships: [
          {
            foreignKeyName: "download_ratings_resource_id_fkey"
            columns: ["resource_id"]
            isOneToOne: false
            referencedRelation: "download_resources"
            referencedColumns: ["id"]
          },
        ]
      }
      download_resources: {
        Row: {
          category: string
          created_at: string
          description: string
          detail: string
          id: string
          preview_path: string | null
          published: boolean
          rating_count: number
          rating_sum: number
          slug: string
          thumbnail_path: string | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          category: string
          created_at?: string
          description?: string
          detail?: string
          id?: string
          preview_path?: string | null
          published?: boolean
          rating_count?: number
          rating_sum?: number
          slug?: string
          thumbnail_path?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          category?: string
          created_at?: string
          description?: string
          detail?: string
          id?: string
          preview_path?: string | null
          published?: boolean
          rating_count?: number
          rating_sum?: number
          slug?: string
          thumbnail_path?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      fan_pins: {
        Row: {
          city: string | null
          country: string
          country_code: string
          created_at: string
          id: string
          latitude: number
          longitude: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          city?: string | null
          country: string
          country_code: string
          created_at?: string
          id?: string
          latitude: number
          longitude: number
          updated_at?: string
        }
        Update: {
          city?: string | null
          country?: string
          country_code?: string
          created_at?: string
          id?: string
          latitude?: number
          longitude?: number
          updated_at?: string
        }
        Relationships: []
      }
      mix_comparisons: {
        Row: {
          after_path: string | null
          before_path: string | null
          created_at: string
          detail: string
          id: string
          position: number
          published: boolean
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          after_path?: string | null
          before_path?: string | null
          created_at?: string
          detail?: string
          id?: string
          position?: number
          published?: boolean
          title: string
          updated_at?: string
        }
        Update: {
          after_path?: string | null
          before_path?: string | null
          created_at?: string
          detail?: string
          id?: string
          position?: number
          published?: boolean
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      signup_codes: {
        Row: {
          attempts: number
          captcha_score: number | null
          code_hash: string
          created_at: string
          email: string
          expires_at: string
          id: string
          last_sent_at: string
          pin: Json | null
          profile: NonNullable<Json>
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          captcha_score?: number | null
          code_hash: string
          created_at?: string
          email: string
          expires_at: string
          id?: string
          last_sent_at?: string
          pin?: Json | null
          profile: NonNullable<Json>
          updated_at?: string
        }
        Update: {
          attempts?: number
          captcha_score?: number | null
          code_hash?: string
          created_at?: string
          email?: string
          expires_at?: string
          id?: string
          last_sent_at?: string
          pin?: Json | null
          profile?: NonNullable<Json>
          updated_at?: string
        }
        Relationships: []
      }
      site_settings: {
        Row: {
          created_at: string
          key: string
          updated_at: string
          value: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          key: string
          updated_at?: string
          value?: string
        }
        Update: {
          created_at?: string
          key?: string
          updated_at?: string
          value?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      consume_download_code: {
        Args: {
          _email: string
          _hash: string
          _id: string
          _resource_id: string
        }
        Returns: string
      }
      download_slug_for: {
        Args: { p_id: string; p_title: string }
        Returns: string
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      reserve_download_code: {
        Args: {
          _email: string
          _hash: string
          _id: string
          _resource_id: string
          _score?: number
        }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "admin"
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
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
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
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
      app_role: ["admin"],
    },
  },
} as const
