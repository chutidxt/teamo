
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "public": {
          Tables: {
            "applications": {
                  Row: {
                    "accepted_at": string | null,"application_id": string,"application_status": string,"applied_at": string,"created_at": string,"message": string | null,"project_id": string,"project_position_id": string,"rejection_feedback": string | null,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "accepted_at"?: string | null,"application_id"?: string,"application_status"?: string,"applied_at"?: string,"created_at"?: string,"message"?: string | null,"project_id": string,"project_position_id": string,"rejection_feedback"?: string | null,"updated_at"?: string,"user_id": string
                  }
                  Update: {
                    "accepted_at"?: string | null,"application_id"?: string,"application_status"?: string,"applied_at"?: string,"created_at"?: string,"message"?: string | null,"project_id"?: string,"project_position_id"?: string,"rejection_feedback"?: string | null,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "applications_project_position_id_project_id_fkey"
      columns: ["project_position_id","project_id"]
isOneToOne: false
      referencedRelation: "position_availability"
      referencedColumns: ["project_position_id","project_id"]
    },{
      foreignKeyName: "applications_project_position_id_project_id_fkey"
      columns: ["project_position_id","project_id"]
isOneToOne: false
      referencedRelation: "project_positions"
      referencedColumns: ["project_position_id","project_id"]
    },{
      foreignKeyName: "applications_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "public_profiles"
      referencedColumns: ["user_id"]
    },{
      foreignKeyName: "applications_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["user_id"]
    }
                  ]
                },"departments": {
                  Row: {
                    "created_at": string,"department_id": string,"department_name": string,"faculty_name": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"department_id"?: string,"department_name": string,"faculty_name": string
                  }
                  Update: {
                    "created_at"?: string,"department_id"?: string,"department_name"?: string,"faculty_name"?: string
                  }
                  Relationships: [
                    
                  ]
                },"positions": {
                  Row: {
                    "category": string,"created_at": string,"position_id": string,"position_name": string
                  }
                  ComputedFields: never
                  Insert: {
                    "category"?: string,"created_at"?: string,"position_id"?: string,"position_name": string
                  }
                  Update: {
                    "category"?: string,"created_at"?: string,"position_id"?: string,"position_name"?: string
                  }
                  Relationships: [
                    
                  ]
                },"project_position_skills": {
                  Row: {
                    "created_at": string,"project_position_id": string,"skill_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"project_position_id": string,"skill_id": string
                  }
                  Update: {
                    "created_at"?: string,"project_position_id"?: string,"skill_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "project_position_skills_project_position_id_fkey"
      columns: ["project_position_id"]
isOneToOne: false
      referencedRelation: "position_availability"
      referencedColumns: ["project_position_id"]
    },{
      foreignKeyName: "project_position_skills_project_position_id_fkey"
      columns: ["project_position_id"]
isOneToOne: false
      referencedRelation: "project_positions"
      referencedColumns: ["project_position_id"]
    },{
      foreignKeyName: "project_position_skills_skill_id_fkey"
      columns: ["skill_id"]
isOneToOne: false
      referencedRelation: "skills"
      referencedColumns: ["skill_id"]
    }
                  ]
                },"project_positions": {
                  Row: {
                    "created_at": string,"position_id": string,"position_status": string,"project_id": string,"project_position_id": string,"required_count": number,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"position_id": string,"position_status"?: string,"project_id": string,"project_position_id"?: string,"required_count"?: number,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"position_id"?: string,"position_status"?: string,"project_id"?: string,"project_position_id"?: string,"required_count"?: number,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "project_positions_position_id_fkey"
      columns: ["position_id"]
isOneToOne: false
      referencedRelation: "positions"
      referencedColumns: ["position_id"]
    },{
      foreignKeyName: "project_positions_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "project_summaries"
      referencedColumns: ["project_id"]
    },{
      foreignKeyName: "project_positions_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "projects"
      referencedColumns: ["project_id"]
    }
                  ]
                },"project_types": {
                  Row: {
                    "created_at": string,"project_type_id": string,"type_name": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"project_type_id"?: string,"type_name": string
                  }
                  Update: {
                    "created_at"?: string,"project_type_id"?: string,"type_name"?: string
                  }
                  Relationships: [
                    
                  ]
                },"projects": {
                  Row: {
                    "created_at": string,"created_by": string,"deadline": string | null,"description": string | null,"event_date": string | null,"event_description": string | null,"event_location": string | null,"event_name": string | null,"event_url": string | null,"image_url": string | null,"max_members": number,"organizer": string | null,"prize": string | null,"project_id": string,"project_status": string,"project_type_id": string,"title": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"created_by": string,"deadline"?: string | null,"description"?: string | null,"event_date"?: string | null,"event_description"?: string | null,"event_location"?: string | null,"event_name"?: string | null,"event_url"?: string | null,"image_url"?: string | null,"max_members": number,"organizer"?: string | null,"prize"?: string | null,"project_id"?: string,"project_status"?: string,"project_type_id": string,"title": string,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"created_by"?: string,"deadline"?: string | null,"description"?: string | null,"event_date"?: string | null,"event_description"?: string | null,"event_location"?: string | null,"event_name"?: string | null,"event_url"?: string | null,"image_url"?: string | null,"max_members"?: number,"organizer"?: string | null,"prize"?: string | null,"project_id"?: string,"project_status"?: string,"project_type_id"?: string,"title"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "projects_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "public_profiles"
      referencedColumns: ["user_id"]
    },{
      foreignKeyName: "projects_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["user_id"]
    },{
      foreignKeyName: "projects_project_type_id_fkey"
      columns: ["project_type_id"]
isOneToOne: false
      referencedRelation: "project_types"
      referencedColumns: ["project_type_id"]
    }
                  ]
                },"skills": {
                  Row: {
                    "category": string,"created_at": string,"skill_id": string,"skill_name": string
                  }
                  ComputedFields: never
                  Insert: {
                    "category"?: string,"created_at"?: string,"skill_id"?: string,"skill_name": string
                  }
                  Update: {
                    "category"?: string,"created_at"?: string,"skill_id"?: string,"skill_name"?: string
                  }
                  Relationships: [
                    
                  ]
                },"user_skills": {
                  Row: {
                    "created_at": string,"skill_id": string,"skill_level": string,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"skill_id": string,"skill_level": string,"updated_at"?: string,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"skill_id"?: string,"skill_level"?: string,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "user_skills_skill_id_fkey"
      columns: ["skill_id"]
isOneToOne: false
      referencedRelation: "skills"
      referencedColumns: ["skill_id"]
    },{
      foreignKeyName: "user_skills_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "public_profiles"
      referencedColumns: ["user_id"]
    },{
      foreignKeyName: "user_skills_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["user_id"]
    }
                  ]
                },"users": {
                  Row: {
                    "bio": string | null,"contact_info": string | null,"created_at": string,"department_id": string,"email": string,"first_name": string,"last_name": string,"profile_image_url": string | null,"student_id": string,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "bio"?: string | null,"contact_info"?: string | null,"created_at"?: string,"department_id": string,"email"?: string,"first_name": string,"last_name": string,"profile_image_url"?: string | null,"student_id": string,"updated_at"?: string,"user_id": string
                  }
                  Update: {
                    "bio"?: string | null,"contact_info"?: string | null,"created_at"?: string,"department_id"?: string,"email"?: string,"first_name"?: string,"last_name"?: string,"profile_image_url"?: string | null,"student_id"?: string,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "users_department_id_fkey"
      columns: ["department_id"]
isOneToOne: false
      referencedRelation: "departments"
      referencedColumns: ["department_id"]
    }
                  ]
                }
          }
          Views: {
            "position_availability": {
                  Row: {
                    "accepted_count": number | null,"position_id": string | null,"position_name": string | null,"position_status": string | null,"project_id": string | null,"project_position_id": string | null,"remaining_count": number | null,"required_count": number | null
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "project_positions_position_id_fkey"
      columns: ["position_id"]
isOneToOne: false
      referencedRelation: "positions"
      referencedColumns: ["position_id"]
    },{
      foreignKeyName: "project_positions_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "project_summaries"
      referencedColumns: ["project_id"]
    },{
      foreignKeyName: "project_positions_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "projects"
      referencedColumns: ["project_id"]
    }
                  ]
                },"project_applicant_counts": {
                  Row: {
                    "applicant_count": number | null,"project_id": string | null
                  }
                  ComputedFields: never
                  Relationships: [
                    
                  ]
                },"project_members": {
                  Row: {
                    "accepted_at": string | null,"application_id": string | null,"is_owner": boolean | null,"position_id": string | null,"position_name": string | null,"project_id": string | null,"project_position_id": string | null,"user_id": string | null
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "applications_project_position_id_project_id_fkey"
      columns: ["project_position_id","project_id"]
isOneToOne: false
      referencedRelation: "position_availability"
      referencedColumns: ["project_position_id","project_id"]
    },{
      foreignKeyName: "applications_project_position_id_project_id_fkey"
      columns: ["project_position_id","project_id"]
isOneToOne: false
      referencedRelation: "project_positions"
      referencedColumns: ["project_position_id","project_id"]
    },{
      foreignKeyName: "applications_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "public_profiles"
      referencedColumns: ["user_id"]
    },{
      foreignKeyName: "applications_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["user_id"]
    },{
      foreignKeyName: "project_positions_position_id_fkey"
      columns: ["position_id"]
isOneToOne: false
      referencedRelation: "positions"
      referencedColumns: ["position_id"]
    }
                  ]
                },"project_summaries": {
                  Row: {
                    "created_at": string | null,"created_by": string | null,"deadline": string | null,"description": string | null,"event_date": string | null,"event_description": string | null,"event_location": string | null,"event_name": string | null,"event_url": string | null,"image_url": string | null,"is_past_deadline": boolean | null,"max_members": number | null,"organizer": string | null,"prize": string | null,"project_id": string | null,"project_status": string | null,"project_type_id": string | null,"title": string | null,"type_name": string | null,"updated_at": string | null
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "projects_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "public_profiles"
      referencedColumns: ["user_id"]
    },{
      foreignKeyName: "projects_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "users"
      referencedColumns: ["user_id"]
    },{
      foreignKeyName: "projects_project_type_id_fkey"
      columns: ["project_type_id"]
isOneToOne: false
      referencedRelation: "project_types"
      referencedColumns: ["project_type_id"]
    }
                  ]
                },"public_profiles": {
                  Row: {
                    "department_id": string | null,"department_name": string | null,"faculty_name": string | null,"first_name": string | null,"last_name": string | null,"profile_image_url": string | null,"user_id": string | null
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "users_department_id_fkey"
      columns: ["department_id"]
isOneToOne: false
      referencedRelation: "departments"
      referencedColumns: ["department_id"]
    }
                  ]
                }
          }
          Functions: {
            "accepted_count":
{ Args: { "p_project_position_id": string }; Returns: number
                           },
"bangkok_today":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"cancel_application":
{ Args: { "p_application_id": string }; Returns: {
              "accepted_at": string | null,
"application_id": string,
"application_status": string,
"applied_at": string,
"created_at": string,
"message": string | null,
"project_id": string,
"project_position_id": string,
"rejection_feedback": string | null,
"updated_at": string,
"user_id": string
            }
                          SetofOptions: {
        from: "*"
        to: "applications"
        isOneToOne: true
        isSetofReturn: false
      } },
"check_project_capacity":
{ Args: { "p_project_id": string }; Returns: undefined
                           },
"create_project":
{ Args: { "p_deadline"?: string,"p_description"?: string,"p_event_date"?: string,"p_event_description"?: string,"p_event_location"?: string,"p_event_name"?: string,"p_event_url"?: string,"p_image_url"?: string,"p_max_members": number,"p_organizer"?: string,"p_owner_position_id": string,"p_positions"?: Json,"p_prize"?: string,"p_project_type_id": string,"p_title": string }; Returns: string
                           },
"decide_application":
{ Args: { "p_application_id": string,"p_decision": string,"p_rejection_feedback"?: string }; Returns: {
              "accepted_at": string | null,
"application_id": string,
"application_status": string,
"applied_at": string,
"created_at": string,
"message": string | null,
"project_id": string,
"project_position_id": string,
"rejection_feedback": string | null,
"updated_at": string,
"user_id": string
            }
                          SetofOptions: {
        from: "*"
        to: "applications"
        isOneToOne: true
        isSetofReturn: false
      } },
"has_applied_to_my_project":
{ Args: { "p_user_id": string }; Returns: boolean
                           },
"hook_restrict_signup_domain":
{ Args: { "event": Json }; Returns: Json
                           },
"is_past_deadline":
{ Args: { "p_deadline": string }; Returns: boolean
                           },
"is_project_owner":
{ Args: { "p_project_id": string }; Returns: boolean
                           },
"is_project_position_owner":
{ Args: { "p_project_position_id": string }; Returns: boolean
                           },
"require_profile":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"set_my_skills":
{ Args: { "p_skills": Json }; Returns: undefined
                           },
"set_project_status":
{ Args: { "p_project_id": string,"p_status": string }; Returns: undefined
                           },
"submit_application":
{ Args: { "p_message"?: string,"p_project_position_id": string }; Returns: {
              "accepted_at": string | null,
"application_id": string,
"application_status": string,
"applied_at": string,
"created_at": string,
"message": string | null,
"project_id": string,
"project_position_id": string,
"rejection_feedback": string | null,
"updated_at": string,
"user_id": string
            }
                          SetofOptions: {
        from: "*"
        to: "applications"
        isOneToOne: true
        isSetofReturn: false
      } },
"update_project":
{ Args: { "p_deadline"?: string,"p_description"?: string,"p_event_date"?: string,"p_event_description"?: string,"p_event_location"?: string,"p_event_name"?: string,"p_event_url"?: string,"p_image_url"?: string,"p_max_members": number,"p_organizer"?: string,"p_positions": Json,"p_prize"?: string,"p_project_id": string,"p_project_status": string,"p_project_type_id": string,"p_title": string }; Returns: undefined
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "public": {
          Enums: {
            
          }
        }
} as const
