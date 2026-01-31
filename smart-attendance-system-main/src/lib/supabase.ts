import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || '';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || '';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export interface Student {
  id: string;
  name: string;
  email: string | null;
  face_encoding: string | null;
  created_at: string;
}

export interface AttendanceRecord {
  id: string;
  student_id: string;
  start_time: string;
  end_time: string | null;
  total_time: string | null;
  alert_time: string | null;
  alertness_percentage: number;
  attendance_status: string;
  created_at: string;
}