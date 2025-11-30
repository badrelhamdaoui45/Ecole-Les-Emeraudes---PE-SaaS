import { supabase } from './supabase';
import { ClassGroup, Session, Student, Activity } from '../types';

// Map DB snake_case to TS camelCase
const mapClassFromDB = (data: any): ClassGroup => ({
  id: data.id,
  name: data.name,
  description: data.description || '',
});

const mapSessionFromDB = (data: any): Session => ({
  id: data.id,
  classId: data.class_id,
  title: data.title,
  description: data.description || '',
  videoUrl: data.video_url || '',
  pdfUrl: data.pdf_url,
  date: data.date,
  aiNotes: data.ai_notes,
});

const mapStudentFromDB = (data: any): Student => ({
  id: data.id,
  classId: data.class_id,
  name: data.name || '',
  note1: Number(data.note1) || 0,
  note2: Number(data.note2) || 0,
  note3: Number(data.note3) || 0,
});

const mapActivityFromDB = (data: any): Activity => ({
  id: data.id,
  title: data.title,
  date: data.date,
  description: data.description || '',
  imageUrl: data.image_url || '',
  pdfUrl: data.pdf_url || '',
});

// Helper to check for missing table errors
const isTableMissingError = (error: any) => {
  return error.code === '42P01' || error.code === 'PGRST205';
};

export const getClasses = async (): Promise<ClassGroup[]> => {
  const { data, error } = await supabase
    .from('classes')
    .select('*')
    .order('created_at', { ascending: true });
  
  if (error) {
    if (isTableMissingError(error)) {
        console.warn('Supabase: "classes" table missing. Please run the SQL setup script.');
        return [];
    }
    console.error('Error fetching classes:', JSON.stringify(error, null, 2));
    return [];
  }
  return (data || []).map(mapClassFromDB);
};

export const saveClass = async (newClass: Partial<ClassGroup>): Promise<ClassGroup | null> => {
  const { data, error } = await supabase
    .from('classes')
    .insert([{ 
      name: newClass.name, 
      description: newClass.description 
    }])
    .select()
    .single();

  if (error) {
    console.error('Error creating class:', JSON.stringify(error, null, 2));
    return null;
  }
  return mapClassFromDB(data);
};

export const deleteClass = async (id: string): Promise<boolean> => {
    const { error } = await supabase
      .from('classes')
      .delete()
      .eq('id', id);
    
    if (error) {
        console.error('Error deleting class:', JSON.stringify(error, null, 2));
        return false;
    }
    return true;
};

export const getSessions = async (): Promise<Session[]> => {
  const { data, error } = await supabase
    .from('sessions')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    if (isTableMissingError(error)) {
        console.warn('Supabase: "sessions" table missing. Please run the SQL setup script.');
        return [];
    }
    console.error('Error fetching sessions:', JSON.stringify(error, null, 2));
    return [];
  }
  return (data || []).map(mapSessionFromDB);
};

export const saveSession = async (newSession: Partial<Session>): Promise<Session | null> => {
  const { data, error } = await supabase
    .from('sessions')
    .insert([{
      class_id: newSession.classId,
      title: newSession.title,
      description: newSession.description,
      video_url: newSession.videoUrl,
      pdf_url: newSession.pdfUrl,
      date: newSession.date,
      ai_notes: newSession.aiNotes
    }])
    .select()
    .single();

  if (error) {
    console.error('Error saving session:', JSON.stringify(error, null, 2));
    return null;
  }
  return mapSessionFromDB(data);
};

export const deleteSession = async (id: string): Promise<boolean> => {
  const { error } = await supabase
    .from('sessions')
    .delete()
    .eq('id', id);

  if (error) {
    console.error('Error deleting session:', JSON.stringify(error, null, 2));
    return false;
  }
  return true;
};

export const getStudents = async (classId: string): Promise<Student[]> => {
  const { data, error } = await supabase
    .from('students')
    .select('*')
    .eq('class_id', classId)
    .order('name', { ascending: true });

  if (error) {
    if (isTableMissingError(error)) {
      console.warn('Supabase: "students" table missing. Please run the SQL setup script.');
      return [];
    }
    console.error('Error fetching students:', JSON.stringify(error, null, 2));
    return [];
  }
  return (data || []).map(mapStudentFromDB);
};

export const saveStudent = async (student: Partial<Student>): Promise<Student | null> => {
  const payload: any = {
    class_id: student.classId,
    name: student.name,
    note1: student.note1 ?? 0,
    note2: student.note2 ?? 0,
    note3: student.note3 ?? 0,
  };
  
  // Only include ID if it's a valid UUID (not a temp ID)
  if (student.id && !student.id.startsWith('temp-')) {
    payload.id = student.id;
  }

  const { data, error } = await supabase
    .from('students')
    .upsert([payload])
    .select()
    .single();

  if (error) {
    console.error('Error saving student:', JSON.stringify(error, null, 2));
    return null;
  }
  return mapStudentFromDB(data);
};

export const deleteStudent = async (id: string): Promise<boolean> => {
    const { error } = await supabase
      .from('students')
      .delete()
      .eq('id', id);
    
    if (error) {
        console.error('Error deleting student:', JSON.stringify(error, null, 2));
        return false;
    }
    return true;
};

export const getActivities = async (): Promise<Activity[]> => {
  const { data, error } = await supabase
    .from('activities')
    .select('*')
    .order('date', { ascending: true });

  if (error) {
    if (isTableMissingError(error)) {
        console.warn('Supabase: "activities" table missing. Please run the SQL setup script.');
        return [];
    }
    console.error('Error fetching activities:', JSON.stringify(error, null, 2));
    return [];
  }
  return (data || []).map(mapActivityFromDB);
};

export const getActivity = async (id: string): Promise<Activity | null> => {
  const { data, error } = await supabase
    .from('activities')
    .select('*')
    .eq('id', id)
    .single();

  if (error) {
    console.error('Error fetching activity:', JSON.stringify(error, null, 2));
    return null;
  }
  return mapActivityFromDB(data);
};

export const saveActivity = async (activity: Partial<Activity>): Promise<Activity | null> => {
  const { data, error } = await supabase
    .from('activities')
    .insert([{
      title: activity.title,
      date: activity.date,
      description: activity.description,
      image_url: activity.imageUrl,
      pdf_url: activity.pdfUrl
    }])
    .select()
    .single();

  if (error) {
    console.error('Error saving activity:', JSON.stringify(error, null, 2));
    // Alert usage here is unusual for a store service, but helpful for debugging in this specific context
    if (error.code === '42P01') {
        alert("Database Error: 'activities' table missing. Please run the SQL setup script.");
    } else if (error.code === '42501') {
        alert("Permission Denied: RLS policy is blocking the insert. Please check Supabase settings.");
    } else {
        alert(`Database Error: ${error.message || 'Unknown error'}`);
    }
    return null;
  }
  return mapActivityFromDB(data);
};

export const deleteActivity = async (id: string): Promise<boolean> => {
  const { error } = await supabase
    .from('activities')
    .delete()
    .eq('id', id);

  if (error) {
    console.error('Error deleting activity:', JSON.stringify(error, null, 2));
    return false;
  }
  return true;
};