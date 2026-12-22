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
    PostgrestVersion: "17.2"
  }
  public: {
    Tables: {
      bitacora: {
        Row: {
          accion: string
          detalle: Json | null
          folio: string | null
          id: number
          realizado_en: string
          realizado_por: string | null
          registro_id: string
          tabla: string
        }
        ComputedFields: never
        Insert: {
          accion: string
          detalle?: Json | null
          folio?: string | null
          id?: never
          realizado_en?: string
          realizado_por?: string | null
          registro_id: string
          tabla: string
        }
        Update: {
          accion?: string
          detalle?: Json | null
          folio?: string | null
          id?: never
          realizado_en?: string
          realizado_por?: string | null
          registro_id?: string
          tabla?: string
        }
        Relationships: [
          {
            foreignKeyName: "bitacora_realizado_por_fkey"
            columns: ["realizado_por"]
            isOneToOne: false
            referencedRelation: "perfiles"
            referencedColumns: ["id"]
          },
        ]
      }
      configuracion: {
        Row: {
          actualizado_en: string
          actualizado_por: string | null
          anticipacion_habiles: number
          aviso_version: string
          calendario_desde: string
          calendario_hasta: string
          id: number
          matutino_inicio: string
          matutino_ultimo: string
          max_pendientes_cct: number
          recibir_solicitudes: boolean
          vespertino_inicio: string
          vespertino_ultimo: string
        }
        ComputedFields: never
        Insert: {
          actualizado_en?: string
          actualizado_por?: string | null
          anticipacion_habiles?: number
          aviso_version?: string
          calendario_desde?: string
          calendario_hasta?: string
          id?: number
          matutino_inicio?: string
          matutino_ultimo?: string
          max_pendientes_cct?: number
          recibir_solicitudes?: boolean
          vespertino_inicio?: string
          vespertino_ultimo?: string
        }
        Update: {
          actualizado_en?: string
          actualizado_por?: string | null
          anticipacion_habiles?: number
          aviso_version?: string
          calendario_desde?: string
          calendario_hasta?: string
          id?: number
          matutino_inicio?: string
          matutino_ultimo?: string
          max_pendientes_cct?: number
          recibir_solicitudes?: boolean
          vespertino_inicio?: string
          vespertino_ultimo?: string
        }
        Relationships: [
          {
            foreignKeyName: "configuracion_actualizado_por_fkey"
            columns: ["actualizado_por"]
            isOneToOne: false
            referencedRelation: "perfiles"
            referencedColumns: ["id"]
          },
        ]
      }
      dias: {
        Row: {
          activo: boolean
          actualizado_en: string
          actualizado_por: string | null
          fecha: string
          motivo: string | null
        }
        ComputedFields: never
        Insert: {
          activo: boolean
          actualizado_en?: string
          actualizado_por?: string | null
          fecha: string
          motivo?: string | null
        }
        Update: {
          activo?: boolean
          actualizado_en?: string
          actualizado_por?: string | null
          fecha?: string
          motivo?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "dias_actualizado_por_fkey"
            columns: ["actualizado_por"]
            isOneToOne: false
            referencedRelation: "perfiles"
            referencedColumns: ["id"]
          },
        ]
      }
      historial_visitas: {
        Row: {
          cargado_en: string
          cargado_por: string | null
          cct: string
          escuela: string | null
          fecha: string
          id: number
          nivel: string | null
          taller_id: string
          turno: string | null
        }
        ComputedFields: never
        Insert: {
          cargado_en?: string
          cargado_por?: string | null
          cct: string
          escuela?: string | null
          fecha: string
          id?: never
          nivel?: string | null
          taller_id: string
          turno?: string | null
        }
        Update: {
          cargado_en?: string
          cargado_por?: string | null
          cct?: string
          escuela?: string | null
          fecha?: string
          id?: never
          nivel?: string | null
          taller_id?: string
          turno?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "historial_visitas_cargado_por_fkey"
            columns: ["cargado_por"]
            isOneToOne: false
            referencedRelation: "perfiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "historial_visitas_taller_id_fkey"
            columns: ["taller_id"]
            isOneToOne: false
            referencedRelation: "talleres"
            referencedColumns: ["id"]
          },
        ]
      }
      perfiles: {
        Row: {
          activo: boolean
          correo: string
          creado_en: string
          creado_por: string | null
          id: string
          nombre: string
          rol: string
        }
        ComputedFields: never
        Insert: {
          activo?: boolean
          correo: string
          creado_en?: string
          creado_por?: string | null
          id: string
          nombre: string
          rol?: string
        }
        Update: {
          activo?: boolean
          correo?: string
          creado_en?: string
          creado_por?: string | null
          id?: string
          nombre?: string
          rol?: string
        }
        Relationships: [
          {
            foreignKeyName: "perfiles_creado_por_fkey"
            columns: ["creado_por"]
            isOneToOne: false
            referencedRelation: "perfiles"
            referencedColumns: ["id"]
          },
        ]
      }
      sesiones: {
        Row: {
          es_exhibicion: boolean
          estado: string
          fecha: string
          fecha_anterior: string | null
          hora_anterior: string | null
          hora_fin: string | null
          hora_inicio: string
          id: string
          ninas: number
          ninos: number
          nota: string | null
          nota_en: string | null
          nota_por: string | null
          numero: number
          solicitud_id: string
          total: number
        }
        ComputedFields: never
        Insert: {
          es_exhibicion?: boolean
          estado?: string
          fecha: string
          fecha_anterior?: string | null
          hora_anterior?: string | null
          hora_fin?: string | null
          hora_inicio: string
          id?: string
          ninas: number
          ninos: number
          nota?: string | null
          nota_en?: string | null
          nota_por?: string | null
          numero: number
          solicitud_id: string
          total: number
        }
        Update: {
          es_exhibicion?: boolean
          estado?: string
          fecha?: string
          fecha_anterior?: string | null
          hora_anterior?: string | null
          hora_fin?: string | null
          hora_inicio?: string
          id?: string
          ninas?: number
          ninos?: number
          nota?: string | null
          nota_en?: string | null
          nota_por?: string | null
          numero?: number
          solicitud_id?: string
          total?: number
        }
        Relationships: [
          {
            foreignKeyName: "sesiones_nota_por_fkey"
            columns: ["nota_por"]
            isOneToOne: false
            referencedRelation: "perfiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sesiones_solicitud_id_fkey"
            columns: ["solicitud_id"]
            isOneToOne: false
            referencedRelation: "solicitudes"
            referencedColumns: ["id"]
          },
        ]
      }
      solicitudes: {
        Row: {
          aviso_aceptado_en: string | null
          aviso_version: string | null
          calle_numero: string
          cct: string
          colonia: string
          cruces: string
          director: string
          docentes_h: number
          docentes_m: number
          docentes_mayores_h: number
          docentes_mayores_m: number
          escuela: string
          familia_h: number
          familia_m: number
          familia_mayores_h: number
          familia_mayores_m: number
          fecha_estimada: string | null
          folio: string
          grupos_1: number
          grupos_2: number
          grupos_3: number
          grupos_4: number
          grupos_5: number
          grupos_6: number
          id: string
          municipio: string
          ninas: number
          ninos: number
          nivel: string
          numero_escuela: string | null
          registrado_en: string
          registrado_por: string | null
          regla_omitida: boolean
          situacion: string
          taller_id: string
          telefono: string
          tipo_escuela: string
          tipo_registro: string
          turno: string
          ultima_visita: string | null
        }
        ComputedFields: never
        Insert: {
          aviso_aceptado_en?: string | null
          aviso_version?: string | null
          calle_numero: string
          cct: string
          colonia: string
          cruces: string
          director: string
          docentes_h?: number
          docentes_m?: number
          docentes_mayores_h?: number
          docentes_mayores_m?: number
          escuela: string
          familia_h?: number
          familia_m?: number
          familia_mayores_h?: number
          familia_mayores_m?: number
          fecha_estimada?: string | null
          folio: string
          grupos_1?: number
          grupos_2?: number
          grupos_3?: number
          grupos_4?: number
          grupos_5?: number
          grupos_6?: number
          id?: string
          municipio: string
          ninas?: number
          ninos?: number
          nivel: string
          numero_escuela?: string | null
          registrado_en?: string
          registrado_por?: string | null
          regla_omitida?: boolean
          situacion: string
          taller_id: string
          telefono: string
          tipo_escuela: string
          tipo_registro: string
          turno: string
          ultima_visita?: string | null
        }
        Update: {
          aviso_aceptado_en?: string | null
          aviso_version?: string | null
          calle_numero?: string
          cct?: string
          colonia?: string
          cruces?: string
          director?: string
          docentes_h?: number
          docentes_m?: number
          docentes_mayores_h?: number
          docentes_mayores_m?: number
          escuela?: string
          familia_h?: number
          familia_m?: number
          familia_mayores_h?: number
          familia_mayores_m?: number
          fecha_estimada?: string | null
          folio?: string
          grupos_1?: number
          grupos_2?: number
          grupos_3?: number
          grupos_4?: number
          grupos_5?: number
          grupos_6?: number
          id?: string
          municipio?: string
          ninas?: number
          ninos?: number
          nivel?: string
          numero_escuela?: string | null
          registrado_en?: string
          registrado_por?: string | null
          regla_omitida?: boolean
          situacion?: string
          taller_id?: string
          telefono?: string
          tipo_escuela?: string
          tipo_registro?: string
          turno?: string
          ultima_visita?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "solicitudes_registrado_por_fkey"
            columns: ["registrado_por"]
            isOneToOne: false
            referencedRelation: "perfiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "solicitudes_taller_id_fkey"
            columns: ["taller_id"]
            isOneToOne: false
            referencedRelation: "talleres"
            referencedColumns: ["id"]
          },
        ]
      }
      talleres: {
        Row: {
          activo: boolean
          actualizado_en: string
          actualizado_por: string | null
          descripcion: string
          duracion_min: number | null
          id: string
          imagen: string | null
          nombre: string
          nombre_corto: string
          orden: number
          solo_personal: boolean
        }
        ComputedFields: never
        Insert: {
          activo?: boolean
          actualizado_en?: string
          actualizado_por?: string | null
          descripcion?: string
          duracion_min?: number | null
          id: string
          imagen?: string | null
          nombre: string
          nombre_corto: string
          orden?: number
          solo_personal?: boolean
        }
        Update: {
          activo?: boolean
          actualizado_en?: string
          actualizado_por?: string | null
          descripcion?: string
          duracion_min?: number | null
          id?: string
          imagen?: string | null
          nombre?: string
          nombre_corto?: string
          orden?: number
          solo_personal?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "talleres_actualizado_por_fkey"
            columns: ["actualizado_por"]
            isOneToOne: false
            referencedRelation: "perfiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      agenda: {
        Row: {
          calle_numero: string | null
          cct: string | null
          colonia: string | null
          cruces: string | null
          director: string | null
          docentes_h: number | null
          docentes_m: number | null
          docentes_mayores_h: number | null
          docentes_mayores_m: number | null
          es_exhibicion: boolean | null
          escuela: string | null
          estado: string | null
          familia_h: number | null
          familia_m: number | null
          familia_mayores_h: number | null
          familia_mayores_m: number | null
          fecha: string | null
          fecha_anterior: string | null
          folio: string | null
          grupos_1: number | null
          grupos_2: number | null
          grupos_3: number | null
          grupos_4: number | null
          grupos_5: number | null
          grupos_6: number | null
          hora_anterior: string | null
          hora_fin: string | null
          hora_inicio: string | null
          id: string | null
          municipio: string | null
          ninas: number | null
          ninas_total: number | null
          ninos: number | null
          ninos_total: number | null
          nivel: string | null
          nota: string | null
          nota_en: string | null
          nota_por: string | null
          numero: number | null
          numero_escuela: string | null
          registrado_en: string | null
          registrado_por: string | null
          regla_omitida: boolean | null
          solicitud_id: string | null
          taller_id: string | null
          telefono: string | null
          tipo_escuela: string | null
          tipo_registro: string | null
          total: number | null
          turno: string | null
          ya_paso: boolean | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "sesiones_nota_por_fkey"
            columns: ["nota_por"]
            isOneToOne: false
            referencedRelation: "perfiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sesiones_solicitud_id_fkey"
            columns: ["solicitud_id"]
            isOneToOne: false
            referencedRelation: "solicitudes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "solicitudes_registrado_por_fkey"
            columns: ["registrado_por"]
            isOneToOne: false
            referencedRelation: "perfiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "solicitudes_taller_id_fkey"
            columns: ["taller_id"]
            isOneToOne: false
            referencedRelation: "talleres"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      agendar_de_espera: {
        Args: { p_id: string; p_omitir_regla?: boolean; p_sesiones: Json }
        Returns: Json
      }
      anotar_restablecimiento: { Args: { p_id: string }; Returns: Json }
      cambiar_acceso: {
        Args: { p_activo: boolean; p_id: string }
        Returns: Json
      }
      cambiar_estado_taller: {
        Args: { p_activo: boolean; p_id: string }
        Returns: Json
      }
      cancelar_sesion: { Args: { p_id: string }; Returns: Json }
      cargar_calendario_sep: { Args: { p_filas: Json }; Returns: Json }
      cargar_historial: { Args: { p_filas: Json }; Returns: Json }
      crear_solicitud: {
        Args: { p_datos: Json; p_sesiones: Json }
        Returns: Json
      }
      fechas_disponibles: { Args: { p_turno: string }; Returns: string[] }
      guardar_horario: {
        Args: {
          p_matutino_inicio: string
          p_matutino_ultimo: string
          p_vespertino_inicio: string
          p_vespertino_ultimo: string
        }
        Returns: Json
      }
      guardar_nota: { Args: { p_id: string; p_nota: string }; Returns: Json }
      guardar_taller: { Args: { p_datos: Json; p_id: string }; Returns: Json }
      horario_publico: { Args: Record<PropertyKey, never>; Returns: Json }
      marcar_dia: {
        Args: { p_activo: boolean; p_fecha: string; p_motivo?: string }
        Returns: Json
      }
      reagendar_sesion: {
        Args: {
          p_fecha: string
          p_hora: string
          p_id: string
          p_omitir_regla?: boolean
        }
        Returns: Json
      }
      registrar_actividad: {
        Args: { p_datos: Json; p_omitir_regla?: boolean; p_sesiones: Json }
        Returns: Json
      }
      registrar_administrador: {
        Args: { p_id: string; p_nombre: string }
        Returns: Json
      }
      retirar_de_espera: { Args: { p_id: string }; Returns: Json }
      revisar_regla: {
        Args: { p_cct: string; p_taller: string }
        Returns: Json
      }
      soy_super: { Args: Record<PropertyKey, never>; Returns: boolean }
    }
    Enums: {
      [_ in never]: never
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
    Enums: {},
  },
} as const
