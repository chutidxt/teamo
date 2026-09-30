export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  graphql_public: {
    Tables: {
      [_ in never]: never
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      graphql: {
        Args: {
          extensions?: Json
          operationName?: string
          query?: string
          variables?: Json
        }
        Returns: Json
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
  public: {
    Tables: {
      applications: {
        Row: {
          accepted_at: string | null
          application_id: string
          application_status: Database["public"]["Enums"]["application_status"]
          applied_at: string
          message: string
          project_position_id: string
          updated_at: string
          user_id: string
        }
        Insert: {
          accepted_at?: string | null
          application_id?: string
          application_status?: Database["public"]["Enums"]["application_status"]
          applied_at?: string
          message: string
          project_position_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          accepted_at?: string | null
          application_id?: string
          application_status?: Database["public"]["Enums"]["application_status"]
          applied_at?: string
          message?: string
          project_position_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "applications_project_position_id_fkey"
            columns: ["project_position_id"]
            isOneToOne: false
            referencedRelation: "project_positions"
            referencedColumns: ["project_position_id"]
          },
          {
            foreignKeyName: "applications_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["user_id"]
          },
        ]
      }
      departments: {
        Row: {
          created_at: string
          department_id: string
          department_name: string
          faculty_name: string
        }
        Insert: {
          created_at?: string
          department_id?: string
          department_name: string
          faculty_name: string
        }
        Update: {
          created_at?: string
          department_id?: string
          department_name?: string
          faculty_name?: string
        }
        Relationships: []
      }
      positions: {
        Row: {
          created_at: string
          position_id: string
          position_name: string
        }
        Insert: {
          created_at?: string
          position_id?: string
          position_name: string
        }
        Update: {
          created_at?: string
          position_id?: string
          position_name?: string
        }
        Relationships: []
      }
      project_position_skills: {
        Row: {
          created_at: string
          project_position_id: string
          skill_id: string
        }
        Insert: {
          created_at?: string
          project_position_id: string
          skill_id: string
        }
        Update: {
          created_at?: string
          project_position_id?: string
          skill_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "project_position_skills_project_position_id_fkey"
            columns: ["project_position_id"]
            isOneToOne: false
            referencedRelation: "project_positions"
            referencedColumns: ["project_position_id"]
          },
          {
            foreignKeyName: "project_position_skills_skill_id_fkey"
            columns: ["skill_id"]
            isOneToOne: false
            referencedRelation: "skills"
            referencedColumns: ["skill_id"]
          },
        ]
      }
      project_positions: {
        Row: {
          created_at: string
          position_id: string
          position_status: Database["public"]["Enums"]["position_status"]
          project_id: string
          project_position_id: string
          required_count: number
          updated_at: string
        }
        Insert: {
          created_at?: string
          position_id: string
          position_status?: Database["public"]["Enums"]["position_status"]
          project_id: string
          project_position_id?: string
          required_count: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          position_id?: string
          position_status?: Database["public"]["Enums"]["position_status"]
          project_id?: string
          project_position_id?: string
          required_count?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "project_positions_position_id_fkey"
            columns: ["position_id"]
            isOneToOne: false
            referencedRelation: "positions"
            referencedColumns: ["position_id"]
          },
          {
            foreignKeyName: "project_positions_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["project_id"]
          },
        ]
      }
      project_types: {
        Row: {
          created_at: string
          project_type_id: string
          type_name: string
        }
        Insert: {
          created_at?: string
          project_type_id?: string
          type_name: string
        }
        Update: {
          created_at?: string
          project_type_id?: string
          type_name?: string
        }
        Relationships: []
      }
      projects: {
        Row: {
          created_at: string
          deadline: string
          description: string
          max_members: number
          owner_id: string
          project_id: string
          project_status: Database["public"]["Enums"]["project_status"]
          project_type_id: string
          title: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          deadline: string
          description: string
          max_members: number
          owner_id: string
          project_id?: string
          project_status?: Database["public"]["Enums"]["project_status"]
          project_type_id: string
          title: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          deadline?: string
          description?: string
          max_members?: number
          owner_id?: string
          project_id?: string
          project_status?: Database["public"]["Enums"]["project_status"]
          project_type_id?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "projects_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "projects_project_type_id_fkey"
            columns: ["project_type_id"]
            isOneToOne: false
            referencedRelation: "project_types"
            referencedColumns: ["project_type_id"]
          },
        ]
      }
      skills: {
        Row: {
          created_at: string
          skill_id: string
          skill_name: string
        }
        Insert: {
          created_at?: string
          skill_id?: string
          skill_name: string
        }
        Update: {
          created_at?: string
          skill_id?: string
          skill_name?: string
        }
        Relationships: []
      }
      user_skills: {
        Row: {
          created_at: string
          skill_id: string
          skill_level: Database["public"]["Enums"]["skill_level"]
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          skill_id: string
          skill_level: Database["public"]["Enums"]["skill_level"]
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          skill_id?: string
          skill_level?: Database["public"]["Enums"]["skill_level"]
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_skills_skill_id_fkey"
            columns: ["skill_id"]
            isOneToOne: false
            referencedRelation: "skills"
            referencedColumns: ["skill_id"]
          },
          {
            foreignKeyName: "user_skills_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["user_id"]
          },
        ]
      }
      users: {
        Row: {
          bio: string | null
          contact_info: string | null
          created_at: string
          department_id: string
          email: string
          first_name: string
          last_name: string
          student_id: string
          updated_at: string
          user_id: string
        }
        Insert: {
          bio?: string | null
          contact_info?: string | null
          created_at?: string
          department_id: string
          email: string
          first_name: string
          last_name: string
          student_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          bio?: string | null
          contact_info?: string | null
          created_at?: string
          department_id?: string
          email?: string
          first_name?: string
          last_name?: string
          student_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "users_department_id_fkey"
            columns: ["department_id"]
            isOneToOne: false
            referencedRelation: "departments"
            referencedColumns: ["department_id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      cancel_application: {
        Args: { target_application_id: string }
        Returns: undefined
      }
      create_project: {
        Args: { position_data: Json; project_data: Json }
        Returns: string
      }
      decide_application: {
        Args: {
          decision: Database["public"]["Enums"]["application_status"]
          target_application_id: string
        }
        Returns: undefined
      }
      position_counts: {
        Args: never
        Returns: {
          accepted_count: number
          project_position_id: string
        }[]
      }
      save_profile: {
        Args: { profile_data: Json; skill_data: Json }
        Returns: undefined
      }
      save_project: {
        Args: {
          position_data: Json
          project_data: Json
          target_project_id: string
        }
        Returns: string
      }
      team_members: {
        Args: { target_project_id: string }
        Returns: {
          contact_info: string
          first_name: string
          last_name: string
          position_name: string
          user_id: string
        }[]
      }
    }
    Enums: {
      application_status: "PENDING" | "ACCEPTED" | "REJECTED" | "CANCELLED"
      position_status: "OPEN" | "FULL" | "CLOSED"
      project_status:
        | "DRAFT"
        | "OPEN"
        | "FULL"
        | "CLOSED"
        | "COMPLETED"
        | "CANCELLED"
      skill_level: "BEGINNER" | "INTERMEDIATE" | "ADVANCED"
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
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {
      application_status: ["PENDING", "ACCEPTED", "REJECTED", "CANCELLED"],
      position_status: ["OPEN", "FULL", "CLOSED"],
      project_status: [
        "DRAFT",
        "OPEN",
        "FULL",
        "CLOSED",
        "COMPLETED",
        "CANCELLED",
      ],
      skill_level: ["BEGINNER", "INTERMEDIATE", "ADVANCED"],
    },
  },
} as const
