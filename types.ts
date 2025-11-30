export enum PlanFrequency {
  SINGLE = 'Avulso',
  WEEKLY = 'Semanal',
  MONTHLY = 'Mensal',
  CUSTOM = 'Personalizado',
}

export enum AppointmentStatus {
  PENDING = 'Pendente',
  IN_PROGRESS = 'Em Andamento',
  COMPLETED = 'Concluído',
  CANCELLED = 'Cancelado',
  TRAVELING = 'Viajando',
}

export enum RecurrenceFrequency {
  NONE = 'Avulso',
  DAILY = 'Diariamente (Seg-Sex)',
  WEEKLY = 'Semanalmente',
  CUSTOM = 'Personalizada',
}

export enum ClientStatus {
  ACTIVE = 'Ativo',
  INACTIVE = 'Inativo',
  TRAVELING = 'Viajando',
}

export enum UserRole {
  ADESTRADOR = 'Adestrador',
  GROOMER = 'Groomer',
  PET_SHOP = 'Pet Shop',
  PASSEADOR = 'Passeador',
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  phone?: string;
  // New preferences
  business_name?: string;
  professional_title?: string;
  calendar_default_view?: 'month' | 'week' | 'day';
  appointment_default_duration?: number; // in minutes
  portal_welcome_message?: string;
  // Multi-tenant support
  business_owner_id?: string; // ID of the data owner (usually self, unless staff)
  active_permissions?: StaffPermissions; // Permissions if user is staff
}

export interface Pet {
  id: string;
  name: string;
  nickname?: string; // apelido
  breed: string; // raça
  size: 'Pequeno' | 'Médio' | 'Grande'; // porte/tamanho
  weight: number; // peso
  behavior: string; // comportamento
  age: number; // idade
  birthdate?: string | Date; // data de nascimento
  birthdate_unknown?: boolean; // flag para "não sei"
  notes: string; // observações
}

export interface SessionDuration {
  duration: number; // in minutes
  price: number;
}

export interface PlanCategory {
  id: string;
  user_id: string;
  name: string;
}

export interface Plan {
  id: string;
  user_id: string;
  name: string;
  price: number;
  frequency: PlanFrequency;
  sessions_per_frequency: number;
  notes?: string;
  allow_self_subscription?: boolean;
  pricing_model?: 'frequency' | 'duration';
  session_durations?: SessionDuration[];
  session_duration?: number; // duration in minutes for a single session
  price_per_session?: number; // price for a single session
  category_id?: string | null;
  visible_in_portal?: boolean; // New field for visibility control
}

export interface PlanChangeRequest {
  requested_plan_id: string;
  requested_plan_name: string;
  reason: string;
}

export interface Client {
  id: string;
  user_id: string;
  name: string;
  phone: string;
  email: string;
  plan_id: string | null;
  pets: Pet[];
  notes: string;
  created_at: Date;
  status: ClientStatus;
  discount?: number;
  travel_start_date?: Date;
  travel_end_date?: Date;
  // Customer Portal Fields
  portal_editing_enabled?: boolean;
  portal_username?: string;
  portal_password?: string;
  updated_by_client_at?: Date;
  extra_pets?: number;
  requested_plan_change?: PlanChangeRequest | null;
  address_street?: string;
  address_number?: string;
  address_complement?: string;
  address_neighborhood?: string;
  address_city?: string;
  address_state?: string;
  address_zip_code?: string;
  portal_welcome_message?: string;
}

export interface Group {
  id:string;
  user_id: string;
  name: string;
  client_ids: string[];
}

export interface Appointment {
  id: string;
  user_id: string;
  title: string;
  date: Date;
  client_id?: string;
  pet_id?: string;
  group_id?: string;
  attending_pet_ids?: string[];
  status: AppointmentStatus;
  series_id?: string | null;
  recurrence?: {
    frequency: RecurrenceFrequency;
    end_date?: Date;
    days_of_week?: number[];
  } | null;
  observation?: string;
  gps_track?: string; // JSON string of coordinates
  gps_distance?: number; // in km
  gps_duration?: number; // in seconds
}

export interface GoogleCalendarEvent {
  id: string;
  summary: string;
  description?: string;
  start: {
    dateTime: string; // ISO string
  };
  end: {
    dateTime: string; // ISO string
  };
  source: 'google';
}

export interface HolidayEvent {
  id: string;
  title: string;
  date: Date;
  source: 'holiday';
}

// New Types for Customer Portal Feature
export enum NotificationType {
  PROFILE_UPDATE = 'PROFILE_UPDATE',
  TRAVEL_ADDED = 'TRAVEL_ADDED',
  PLAN_CHANGE_REQUEST = 'PLAN_CHANGE_REQUEST',
  APPOINTMENT_COMPLETED = 'APPOINTMENT_COMPLETED',
}

export interface Notification {
  id: string;
  user_id: string;
  client_id?: string;
  type: NotificationType;
  title: string;
  message: string;
  is_read: boolean;
  created_at: Date;
}

export interface TravelPeriod {
    id: string;
    client_id: string;
    start_date: Date;
    end_date: Date;
    notes?: string;
    created_at: Date;
}
// FIX: Export CalendarEvent type to be used across modules.
export type CalendarEvent = Appointment | GoogleCalendarEvent | HolidayEvent;

export interface StaffPermissions {
  view_clients?: boolean;
  edit_clients?: boolean;
  view_calendar?: boolean;
  edit_calendar?: boolean;
  view_dashboard?: boolean;
  manage_plans?: boolean;
}

export interface StaffMember {
  id: string; // The ID from the 'staff' table
  owner_user_id: string;
  staff_user_id: string; // The user ID from auth.users for the staff
  permissions: StaffPermissions;
  created_at: Date;
  staff_email: string;
  staff_name: string;
  status?: 'pending' | 'active'; // Status do convite
}