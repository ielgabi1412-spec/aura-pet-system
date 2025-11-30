import React, { createContext, useContext } from 'react';
import { Client, Plan, Appointment, Group, User, GoogleCalendarEvent, Notification } from '../types';

interface DataContextProps {
  currentUser: User | null;
  clients: Client[];
  plans: Plan[];
  appointments: Appointment[];
  groups: Group[];
  googleCalendarEvents: GoogleCalendarEvent[];
  notifications: Notification[];
  isGoogleSyncEnabled: boolean;
  isDataLoading: boolean;
  showToast: (message: string, type?: 'success' | 'info') => void;
  onSaveUser: (user: Partial<User> & { password?: string }) => Promise<boolean>;
  onSaveClient: (client: Omit<Client, 'user_id' | 'created_at' | 'id'> & { id?: string }) => Promise<void>;
  onDeleteClient: (clientId: string) => Promise<void>;
  onSaveAppointment: (appointment: (Omit<Appointment, 'user_id' | 'id'> & { id?: string; }) | (Omit<Appointment, 'user_id' | 'id'> & { id?: string; })[]) => Promise<Appointment[]>;
  onDeleteAppointment: (appointmentId: string, seriesId?: string, allFuture?: boolean) => Promise<void>;
  onSavePlan: (plan: Omit<Plan, 'user_id' | 'id'> & { id?: string }) => Promise<void>;
  onDeletePlan: (planId: string) => Promise<void>;
  onSaveGroup: (group: Omit<Group, 'user_id' | 'id'> & { id?: string }) => Promise<void>;
  onDeleteGroup: (groupId: string) => Promise<void>;
  onDeleteCurrentUser: () => Promise<void>;
  onToggleGoogleSync: (enabled: boolean) => void;

  // Functions for Customer Portal
  onClientDataUpdateFromPortal?: (clientData: Client) => Promise<boolean>;
  onClientTravelPeriodAdd?: (clientId: string, startDate: Date, endDate: Date, notes?: string) => Promise<boolean>;
  onRequestPlanChange?: (clientId: string, requestDetails: any) => Promise<boolean>;
}

const DataContext = createContext<DataContextProps | undefined>(undefined);

export const DataProvider = DataContext.Provider;

export const useData = (): DataContextProps => {
  const context = useContext(DataContext);
  if (!context) {
    throw new Error('useData must be used within a DataProvider');
  }
  return context;
};