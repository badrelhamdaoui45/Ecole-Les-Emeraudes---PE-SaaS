import React, { useState, useEffect } from 'react';
import { Plus, Trash2, FileText, Video, Sparkles, Loader2, Folder, ArrowLeft, Save, GraduationCap, Calculator, Calendar, Image as ImageIcon, Upload } from 'lucide-react';
import { getClasses, saveClass, deleteClass, getSessions, saveSession, deleteSession, getStudents, saveStudent, deleteStudent, getActivities, saveActivity, deleteActivity } from '../services/store';
import { ClassGroup, Session, Student, Activity } from '../types';
import { generateSessionContent } from '../services/gemini';

const Dashboard: React.FC = () => {
  const [classes, setClasses] = useState<ClassGroup[]>([]);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [activities, setActivities] = useState<Activity[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'classes' | 'sessions' | 'grades' | 'activities'>('classes');
  
  // Navigation state for Sessions/Grades tab
  const [selectedClassId, setSelectedClassId] = useState<string | null>(null);
  
  // Students State
  const [students, setStudents] = useState<Student[]>([]);
  const [isLoadingStudents, setIsLoadingStudents] = useState(false);

  // Modals state
  const [isClassModalOpen, setIsClassModalOpen] = useState(false);
  const [isSessionModalOpen, setIsSessionModalOpen] = useState(false);
  const [isActivityModalOpen, setIsActivityModalOpen] = useState(false);

  // Form states
  const [newClass, setNewClass] = useState<Partial<ClassGroup>>({});
  const [newSession, setNewSession] = useState<Partial<Session>>({});
  const [newActivity, setNewActivity] = useState<Partial<Activity>>({});

  // File Upload State for Activity
  const [activityImageFile, setActivityImageFile] = useState<File | null>(null);
  const [activityPdfFile, setActivityPdfFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);

  // AI Loading State
  const [isGenerating, setIsGenerating] = useState(false);

  const fetchData = async () => {
    setIsLoading(true);
    const [fetchedClasses, fetchedSessions, fetchedActivities] = await Promise.all([
      getClasses(),
      getSessions(),
      getActivities()
    ]);
    setClasses(fetchedClasses);
    setSessions(fetchedSessions);
    setActivities(fetchedActivities);
    setIsLoading(false);
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Reset drill-down when changing tabs
  useEffect(() => {
    setSelectedClassId(null);
    setStudents([]);
  }, [activeTab]);

  // Fetch students when entering a class in Grades tab
  useEffect(() => {
    if (activeTab === 'grades' && selectedClassId) {
      const fetchStudentsData = async () => {
        setIsLoadingStudents(true);
        const data = await getStudents(selectedClassId);
        setStudents(data);
        setIsLoadingStudents(false);
      };
      fetchStudentsData();
    }
  }, [activeTab, selectedClassId]);

  const handleCreateClass = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newClass.name) return;
    
    const created = await saveClass({
      name: newClass.name,
      description: newClass.description || '',
    });

    if (created) {
      setClasses([...classes, created]);
      setIsClassModalOpen(false);
      setNewClass({});
    } else {
        alert('Failed to create class');
    }
  };

  const handleDeleteClass = async (id: string) => {
    const success = await deleteClass(id);
    if (success) {
        setClasses(classes.filter(c => c.id !== id));
        // Also remove sessions locally to update UI immediately, though DB handles cascade
        setSessions(sessions.filter(s => s.classId !== id));
    }
  };

  const handleOpenSessionModal = () => {
      // Pre-select the class if we are currently viewing it
      if (selectedClassId) {
          setNewSession({ ...newSession, classId: selectedClassId });
      }
      setIsSessionModalOpen(true);
  };

  const handleCreateSession = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSession.title || !newSession.classId || !newSession.videoUrl) return;
    
    const created = await saveSession({
      classId: newSession.classId,
      title: newSession.title,
      description: newSession.description || '',
      videoUrl: newSession.videoUrl,
      pdfUrl: newSession.pdfUrl || '',
      aiNotes: newSession.aiNotes || '',
      date: new Date().toISOString().split('T')[0],
    });

    if (created) {
        setSessions([created, ...sessions]);
        setIsSessionModalOpen(false);
        setNewSession({});
    } else {
        alert('Failed to create session');
    }
  };

  const handleDeleteSession = async (id: string) => {
      const success = await deleteSession(id);
      if (success) {
          setSessions(sessions.filter(s => s.id !== id));
      }
  };

  // Helper to convert file to Base64
  const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = error => reject(error);
    });
  };

  const handleCreateActivity = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Explicit validation check
    if (!newActivity.title || !newActivity.date) {
        alert("Please fill in the required fields: Title and Date.");
        return;
    }
    
    setIsUploading(true);
    
    try {
        let imageUrl = '';
        let pdfUrl = '';

        // Process Image
        if (activityImageFile) {
            if (activityImageFile.size > 500 * 1024) { // 500KB limit for DB performance
                alert("Image file is too large. Please use an image under 500KB.");
                setIsUploading(false);
                return;
            }
            imageUrl = await fileToBase64(activityImageFile);
        }

        // Process PDF
        if (activityPdfFile) {
             if (activityPdfFile.size > 2 * 1024 * 1024) { // 2MB limit
                alert("PDF file is too large. Please use a PDF under 2MB.");
                setIsUploading(false);
                return;
            }
            pdfUrl = await fileToBase64(activityPdfFile);
        }

        const created = await saveActivity({
            title: newActivity.title,
            date: newActivity.date,
            description: newActivity.description || '',
            imageUrl: imageUrl || newActivity.imageUrl || '', // Fallback to existing if any
            pdfUrl: pdfUrl || newActivity.pdfUrl || ''
        });

        if (created) {
            setActivities([...activities, created]);
            setIsActivityModalOpen(false);
            setNewActivity({});
            setActivityImageFile(null);
            setActivityPdfFile(null);
        } else {
            // Error is handled in store.ts with console.error, but let's alert generic failure if not caught there
            // Note: saveActivity now alerts specific DB errors.
        }
    } catch (error) {
        console.error("Error processing files", error);
        alert("An unexpected error occurred while processing files.");
    } finally {
        setIsUploading(false);
    }
  };

  const handleDeleteActivity = async (id: string) => {
      const success = await deleteActivity(id);
      if (success) {
          setActivities(activities.filter(a => a.id !== id));
      }
  };

  const handleAIGenerate = async (field: 'description' | 'aiNotes', topic: string) => {
    if (!topic) return alert("Please enter a title/topic first.");
    setIsGenerating(true);
    const content = await generateSessionContent(topic, field === 'description' ? 'description' : 'quiz');
    setNewSession(prev => ({ ...prev, [field]: content }));
    setIsGenerating(false);
  };

  // Convert Dropbox share links to direct stream links
  const getEmbedUrl = (url: string) => {
    if (!url) return '';
    try {
        if (url.includes('dropbox.com')) {
            return url.replace('www.dropbox.com', 'dl.dropboxusercontent.com').replace('?dl=0', '');
        }
        return url;
    } catch (e) {
        return url;
    }
  };

  // --- Student Grades Logic ---

  const handleAddStudentRow = () => {
    if (!selectedClassId) return;
    const tempId = `temp-${Date.now()}`;
    const newStudent: Student = {
      id: tempId,
      classId: selectedClassId,
      name: '',
      note1: 0,
      note2: 0,
      note3: 0
    };
    setStudents([...students, newStudent]);
  };

  const handleUpdateStudentLocal = (id: string, field: keyof Student, value: string | number) => {
    setStudents(prev => prev.map(s => {
      if (s.id === id) {
        return { ...s, [field]: value };
      }
      return s;
    }));
  };

  const handleSaveStudent = async (student: Student) => {
    if (!student.name) return alert("Student name is required");
    
    const saved = await saveStudent(student);
    if (saved) {
      // Update local state with real ID from DB if it was a temp row
      setStudents(prev => prev.map(s => s.id === student.id ? saved : s));
    } else {
      alert("Failed to save student");
    }
  };

  const handleDeleteStudent = async (id: string) => {
    if (id.startsWith('temp-')) {
      setStudents(prev => prev.filter(s => s.id !== id));
      return;
    }
    
    const success = await deleteStudent(id);
    if (success) {
      setStudents(prev => prev.filter(s => s.id !== id));
    } else {
      alert("Failed to delete student");
    }
  };

  const calculateAverage = (s: Student) => {
    const sum = (Number(s.note1) || 0) + (Number(s.note2) || 0) + (Number(s.note3) || 0);
    return (sum / 3).toFixed(2);
  };

  // Helper to filter sessions for the current view
  const displayedSessions = selectedClassId 
    ? sessions.filter(s => s.classId === selectedClassId)
    : sessions;

  if (isLoading) {
      return (
          <div className="min-h-screen bg-slate-50 flex items-center justify-center">
              <div className="text-center">
                  <Loader2 className="w-8 h-8 animate-spin text-brand-600 mx-auto mb-2" />
                  <p className="text-slate-500">Loading Dashboard...</p>
              </div>
          </div>
      );
  }

  return (
    <div className="min-h-screen bg-slate-50 p-4 sm:p-8">
      <div className="max-w-6xl mx-auto">
        <header className="mb-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-slate-900">Teacher Dashboard</h1>
            <p className="text-slate-600 mt-1">Manage your classes, sessions, activities and student grades.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => setIsClassModalOpen(true)}
              className="inline-flex items-center px-4 py-2 bg-white border border-slate-300 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50 shadow-sm"
            >
              <Plus className="w-4 h-4 mr-2" />
              Add Class
            </button>
            <button
              onClick={handleOpenSessionModal}
              className="inline-flex items-center px-4 py-2 bg-brand-600 border border-transparent rounded-lg text-sm font-medium text-white hover:bg-brand-700 shadow-sm"
            >
              <Plus className="w-4 h-4 mr-2" />
              Add Session
            </button>
             <button
              onClick={() => {
                  setIsActivityModalOpen(true);
                  setNewActivity({});
                  setActivityImageFile(null);
                  setActivityPdfFile(null);
              }}
              className="inline-flex items-center px-4 py-2 bg-slate-800 border border-transparent rounded-lg text-sm font-medium text-white hover:bg-slate-900 shadow-sm"
            >
              <Plus className="w-4 h-4 mr-2" />
              Add Activity
            </button>
          </div>
        </header>

        {/* Tabs */}
        <div className="border-b border-slate-200 mb-8 overflow-x-auto">
          <nav className="-mb-px flex space-x-8">
            <button
              onClick={() => setActiveTab('classes')}
              className={`${activeTab === 'classes' ? 'border-brand-500 text-brand-600' : 'border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300'} whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm`}
            >
              Manage Classes ({classes.length})
            </button>
            <button
              onClick={() => setActiveTab('sessions')}
              className={`${activeTab === 'sessions' ? 'border-brand-500 text-brand-600' : 'border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300'} whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm`}
            >
              Manage Sessions ({sessions.length})
            </button>
            <button
              onClick={() => setActiveTab('grades')}
              className={`${activeTab === 'grades' ? 'border-brand-500 text-brand-600' : 'border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300'} whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm flex items-center`}
            >
              <Calculator className="w-4 h-4 mr-2" />
              Student Grades
            </button>
             <button
              onClick={() => setActiveTab('activities')}
              className={`${activeTab === 'activities' ? 'border-brand-500 text-brand-600' : 'border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300'} whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm flex items-center`}
            >
              <Calendar className="w-4 h-4 mr-2" />
              Activities CMS
            </button>
          </nav>
        </div>

        {/* Content */}
        {activeTab === 'classes' && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {classes.map(cls => (
              <div key={cls.id} className="bg-white overflow-hidden shadow rounded-lg border border-slate-200">
                <div className="px-4 py-5 sm:p-6">
                  <div className="flex justify-between items-start">
                    <div>
                        <h3 className="text-lg font-medium leading-6 text-slate-900">{cls.name}</h3>
                    </div>
                    <button 
                        type="button"
                        onClick={() => handleDeleteClass(cls.id)} 
                        className="text-slate-400 hover:text-red-500"
                        title="Delete Class"
                    >
                        <Trash2 className="h-5 w-5" />
                    </button>
                  </div>
                  <p className="mt-2 max-w-xl text-sm text-slate-500">{cls.description}</p>
                </div>
              </div>
            ))}
            {classes.length === 0 && (
                <div className="col-span-full text-center py-12 text-slate-500">
                    No classes found. Create one to get started.
                </div>
            )}
          </div>
        )}

        {activeTab === 'sessions' && (
          <div className="space-y-6">
             {/* Sessions Tab: Class Selector View */}
             {!selectedClassId && (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                   {classes.map(cls => {
                      const count = sessions.filter(s => s.classId === cls.id).length;
                      return (
                        <div 
                          key={cls.id} 
                          onClick={() => setSelectedClassId(cls.id)}
                          className="bg-white p-6 rounded-lg shadow-sm border border-slate-200 cursor-pointer hover:border-brand-500 hover:shadow-md transition-all group"
                        >
                          <div className="flex items-center gap-4">
                            <div className="p-3 bg-brand-50 rounded-lg group-hover:bg-brand-100 transition-colors">
                              <Folder className="w-6 h-6 text-brand-600" />
                            </div>
                            <div>
                              <h3 className="text-lg font-semibold text-slate-900">{cls.name}</h3>
                              <p className="text-sm text-slate-500">{count} {count === 1 ? 'Session' : 'Sessions'}</p>
                            </div>
                          </div>
                        </div>
                      );
                   })}
                   {classes.length === 0 && (
                     <div className="col-span-full text-center py-12 text-slate-500">
                        No classes found. Please add a class first to manage sessions.
                     </div>
                   )}
                </div>
             )}

             {/* Sessions Tab: Drill-down View */}
             {selectedClassId && (
                <div className="space-y-6">
                   <div className="flex items-center gap-4">
                      <button 
                        onClick={() => setSelectedClassId(null)}
                        className="flex items-center text-sm text-slate-500 hover:text-brand-600 transition-colors"
                      >
                         <ArrowLeft className="w-4 h-4 mr-1" />
                         Back to All Classes
                      </button>
                      <h2 className="text-xl font-bold text-slate-900">
                        {classes.find(c => c.id === selectedClassId)?.name}
                      </h2>
                   </div>

                   {displayedSessions.map(session => {
                      const sessionClass = classes.find(c => c.id === session.classId);
                      const embedUrl = getEmbedUrl(session.videoUrl);
                      
                      return (
                          <div key={session.id} className="bg-white shadow sm:rounded-lg overflow-hidden border border-slate-200">
                              <div className="px-4 py-5 sm:px-6 flex justify-between">
                                  <div>
                                      <h3 className="text-lg leading-6 font-medium text-slate-900">{session.title}</h3>
                                      <p className="mt-1 max-w-2xl text-sm text-slate-500">
                                          {sessionClass?.name || 'Unknown Class'} • {session.date}
                                      </p>
                                  </div>
                                  <button 
                                      type="button"
                                      onClick={() => handleDeleteSession(session.id)} 
                                      className="text-slate-400 hover:text-red-500"
                                      title="Delete Session"
                                  >
                                      <Trash2 className="h-5 w-5" />
                                  </button>
                              </div>
                              <div className="border-t border-slate-200 px-4 py-5 sm:px-6">
                                  <dl className="grid grid-cols-1 gap-x-4 gap-y-6 sm:grid-cols-2">
                                      <div className="sm:col-span-1">
                                          <dt className="text-sm font-medium text-slate-500 flex items-center gap-2">
                                              <Video className="w-4 h-4" /> Video Link
                                          </dt>
                                          <dd className="mt-1 text-sm text-slate-900 truncate">
                                              <a href={session.videoUrl} target="_blank" rel="noreferrer" className="text-brand-600 hover:underline">{session.videoUrl}</a>
                                          </dd>
                                      </div>
                                      <div className="sm:col-span-1">
                                          <dt className="text-sm font-medium text-slate-500 flex items-center gap-2">
                                              <FileText className="w-4 h-4" /> PDF Material
                                          </dt>
                                          <dd className="mt-1 text-sm text-slate-900 truncate">
                                              {session.pdfUrl ? (
                                                  <a href={session.pdfUrl} target="_blank" rel="noreferrer" className="text-brand-600 hover:underline">Download PDF</a>
                                              ) : 'None'}
                                          </dd>
                                      </div>
                                      
                                      {/* Video Player */}
                                      <div className="sm:col-span-2">
                                         <div className="rounded-lg overflow-hidden bg-black aspect-video shadow-sm">
                                            <video 
                                                controls 
                                                className="w-full h-full"
                                            >
                                                <source src={embedUrl} type="video/mp4" />
                                                Your browser does not support the video tag.
                                            </video>
                                         </div>
                                      </div>

                                      <div className="sm:col-span-2">
                                          <dt className="text-sm font-medium text-slate-500">Description</dt>
                                          <dd className="mt-1 text-sm text-slate-900 whitespace-pre-line">{session.description}</dd>
                                      </div>
                                      {session.aiNotes && (
                                          <div className="sm:col-span-2 bg-amber-50 p-4 rounded-md border border-amber-200">
                                              <dt className="text-sm font-medium text-amber-800 flex items-center gap-2">
                                                  <Sparkles className="w-4 h-4" /> AI Exam Notes / Quiz
                                              </dt>
                                              <dd className="mt-1 text-sm text-amber-900 whitespace-pre-line">{session.aiNotes}</dd>
                                          </div>
                                      )}
                                  </dl>
                              </div>
                          </div>
                      );
                   })}
                   {displayedSessions.length === 0 && (
                      <div className="text-center py-12 text-slate-500 bg-white rounded-lg border border-slate-200 border-dashed">
                          No sessions created for this class yet. Click "Add Session" to get started.
                      </div>
                   )}
                </div>
             )}
          </div>
        )}

        {activeTab === 'grades' && (
          <div className="space-y-6">
            {!selectedClassId && (
               <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {classes.map(cls => (
                    <div 
                      key={cls.id} 
                      onClick={() => setSelectedClassId(cls.id)}
                      className="bg-white p-6 rounded-lg shadow-sm border border-slate-200 cursor-pointer hover:border-brand-500 hover:shadow-md transition-all group"
                    >
                      <div className="flex items-center gap-4">
                        <div className="p-3 bg-brand-50 rounded-lg group-hover:bg-brand-100 transition-colors">
                          <GraduationCap className="w-6 h-6 text-brand-600" />
                        </div>
                        <div>
                          <h3 className="text-lg font-semibold text-slate-900">{cls.name}</h3>
                          <p className="text-sm text-slate-500">View Gradebook</p>
                        </div>
                      </div>
                    </div>
                  ))}
                  {classes.length === 0 && (
                    <div className="col-span-full text-center py-12 text-slate-500">
                       No classes found. Please add a class first.
                    </div>
                  )}
               </div>
            )}

            {selectedClassId && (
               <div className="bg-white shadow rounded-lg border border-slate-200 overflow-hidden">
                  <div className="px-6 py-4 border-b border-slate-200 flex flex-col sm:flex-row justify-between items-center gap-4 bg-slate-50">
                     <div className="flex items-center gap-4">
                       <button 
                          onClick={() => setSelectedClassId(null)}
                          className="flex items-center text-sm text-slate-500 hover:text-brand-600 transition-colors"
                       >
                         <ArrowLeft className="w-4 h-4 mr-1" />
                         Back
                       </button>
                       <h2 className="text-xl font-bold text-slate-900">
                          {classes.find(c => c.id === selectedClassId)?.name} - Gradebook
                       </h2>
                     </div>
                     <button
                        onClick={handleAddStudentRow}
                        className="inline-flex items-center px-4 py-2 bg-brand-600 border border-transparent rounded-lg text-sm font-medium text-white hover:bg-brand-700 shadow-sm"
                     >
                        <Plus className="w-4 h-4 mr-2" />
                        Add Student
                     </button>
                  </div>

                  <div className="overflow-x-auto">
                    {isLoadingStudents ? (
                       <div className="text-center py-12">
                          <Loader2 className="w-8 h-8 animate-spin text-brand-600 mx-auto" />
                          <p className="mt-2 text-slate-500">Loading students...</p>
                       </div>
                    ) : (
                      <table className="min-w-full divide-y divide-slate-200">
                         <thead className="bg-slate-50">
                            <tr>
                               <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Student Name</th>
                               <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider w-24">Note 1</th>
                               <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider w-24">Note 2</th>
                               <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider w-24">Note 3</th>
                               <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider w-24">Average</th>
                               <th scope="col" className="px-6 py-3 text-right text-xs font-medium text-slate-500 uppercase tracking-wider w-32">Actions</th>
                            </tr>
                         </thead>
                         <tbody className="bg-white divide-y divide-slate-200">
                            {students.map((student) => (
                               <tr key={student.id} className="hover:bg-slate-50">
                                  <td className="px-6 py-4 whitespace-nowrap">
                                     <input 
                                        type="text" 
                                        value={student.name}
                                        onChange={(e) => handleUpdateStudentLocal(student.id, 'name', e.target.value)}
                                        className="w-full border-0 border-b border-transparent focus:border-brand-500 focus:ring-0 bg-transparent text-sm text-slate-900 placeholder-slate-400"
                                        placeholder="Enter name..."
                                     />
                                  </td>
                                  <td className="px-6 py-4 whitespace-nowrap">
                                     <input 
                                        type="number" 
                                        value={student.note1}
                                        onChange={(e) => handleUpdateStudentLocal(student.id, 'note1', Number(e.target.value))}
                                        className="w-full border rounded border-slate-300 focus:border-brand-500 focus:ring-1 focus:ring-brand-500 p-1 text-sm text-slate-900 text-center"
                                     />
                                  </td>
                                  <td className="px-6 py-4 whitespace-nowrap">
                                     <input 
                                        type="number" 
                                        value={student.note2}
                                        onChange={(e) => handleUpdateStudentLocal(student.id, 'note2', Number(e.target.value))}
                                        className="w-full border rounded border-slate-300 focus:border-brand-500 focus:ring-1 focus:ring-brand-500 p-1 text-sm text-slate-900 text-center"
                                     />
                                  </td>
                                  <td className="px-6 py-4 whitespace-nowrap">
                                     <input 
                                        type="number" 
                                        value={student.note3}
                                        onChange={(e) => handleUpdateStudentLocal(student.id, 'note3', Number(e.target.value))}
                                        className="w-full border rounded border-slate-300 focus:border-brand-500 focus:ring-1 focus:ring-brand-500 p-1 text-sm text-slate-900 text-center"
                                     />
                                  </td>
                                  <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-900 font-semibold text-center">
                                     {calculateAverage(student)}
                                  </td>
                                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                                     <div className="flex justify-end gap-2">
                                        <button 
                                          onClick={() => handleSaveStudent(student)}
                                          className="text-brand-600 hover:text-brand-900 p-1 rounded hover:bg-brand-50"
                                          title="Save Changes"
                                        >
                                           <Save className="w-5 h-5" />
                                        </button>
                                        <button 
                                          onClick={() => handleDeleteStudent(student.id)}
                                          className="text-slate-400 hover:text-red-600 p-1 rounded hover:bg-red-50"
                                          title="Delete Student"
                                        >
                                           <Trash2 className="w-5 h-5" />
                                        </button>
                                     </div>
                                  </td>
                               </tr>
                            ))}
                            {students.length === 0 && (
                               <tr>
                                  <td colSpan={6} className="px-6 py-12 text-center text-slate-500 text-sm">
                                     No students in this class. Click "Add Student" to start grading.
                                  </td>
                               </tr>
                            )}
                         </tbody>
                      </table>
                    )}
                  </div>
               </div>
            )}
          </div>
        )}

        {/* Activities Tab Content */}
        {activeTab === 'activities' && (
            <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {activities.map(activity => (
                        <div key={activity.id} className="bg-white rounded-lg shadow-sm border border-slate-200 overflow-hidden flex flex-col">
                            {activity.imageUrl && (
                                <div className="h-48 w-full bg-slate-100 overflow-hidden relative">
                                    <img 
                                        src={activity.imageUrl} 
                                        alt={activity.title} 
                                        className="w-full h-full object-cover"
                                    />
                                    <div className="absolute top-2 right-2 bg-white/90 px-2 py-1 rounded text-xs font-bold text-slate-800 shadow">
                                        {activity.date}
                                    </div>
                                </div>
                            )}
                            {!activity.imageUrl && (
                                 <div className="h-48 w-full bg-slate-100 flex items-center justify-center text-slate-400">
                                     <ImageIcon className="w-12 h-12" />
                                 </div>
                            )}
                            <div className="p-4 flex-1 flex flex-col">
                                <h3 className="text-lg font-bold text-slate-900 mb-1">{activity.title}</h3>
                                <p className="text-xs text-slate-500 mb-3 flex items-center">
                                    <Calendar className="w-3 h-3 mr-1" /> {activity.date}
                                </p>
                                <p className="text-sm text-slate-600 line-clamp-3 mb-4 flex-1">
                                    {activity.description}
                                </p>
                                
                                <div className="flex justify-between items-center pt-3 border-t border-slate-100">
                                    {activity.pdfUrl ? (
                                        <a href={activity.pdfUrl} target="_blank" rel="noreferrer" className="text-brand-600 text-xs hover:underline flex items-center">
                                            <FileText className="w-3 h-3 mr-1" /> PDF Info
                                        </a>
                                    ) : (
                                        <span className="text-xs text-slate-400">No PDF</span>
                                    )}
                                    <button 
                                        onClick={() => handleDeleteActivity(activity.id)}
                                        className="text-red-500 hover:text-red-700 p-1 hover:bg-red-50 rounded"
                                    >
                                        <Trash2 className="w-4 h-4" />
                                    </button>
                                </div>
                            </div>
                        </div>
                    ))}
                    {activities.length === 0 && (
                        <div className="col-span-full text-center py-12 text-slate-500 bg-white rounded-lg border border-dashed border-slate-200">
                            No upcoming activities scheduled. Click "Add Activity" to create one.
                        </div>
                    )}
                </div>
            </div>
        )}

      </div>

      {/* Create Class Modal */}
      {isClassModalOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto" aria-labelledby="modal-title" role="dialog" aria-modal="true">
          <div className="flex items-end justify-center min-h-screen pt-4 px-4 pb-20 text-center sm:block sm:p-0">
            <div className="fixed inset-0 bg-slate-500 bg-opacity-75 transition-opacity" aria-hidden="true" onClick={() => setIsClassModalOpen(false)}></div>
            <span className="hidden sm:inline-block sm:align-middle sm:h-screen" aria-hidden="true">&#8203;</span>
            <div className="inline-block align-bottom bg-white rounded-lg px-4 pt-5 pb-4 text-left overflow-hidden shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-lg sm:w-full sm:p-6">
              <h3 className="text-lg leading-6 font-medium text-slate-900" id="modal-title">Create New Class</h3>
              <form onSubmit={handleCreateClass} className="mt-4 space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700">Class Name</label>
                  <input type="text" required className="mt-1 block w-full rounded-md border-slate-300 shadow-sm focus:border-brand-500 focus:ring-brand-500 sm:text-sm p-2 border" placeholder="e.g. 5th Grade Basketball" value={newClass.name || ''} onChange={e => setNewClass({...newClass, name: e.target.value})} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700">Description</label>
                  <textarea className="mt-1 block w-full rounded-md border-slate-300 shadow-sm focus:border-brand-500 focus:ring-brand-500 sm:text-sm p-2 border" rows={3} value={newClass.description || ''} onChange={e => setNewClass({...newClass, description: e.target.value})}></textarea>
                </div>
                <div className="mt-5 sm:mt-6 flex gap-2">
                  <button type="button" className="w-full inline-flex justify-center rounded-md border border-slate-300 shadow-sm px-4 py-2 bg-white text-base font-medium text-slate-700 hover:bg-slate-50 focus:outline-none sm:text-sm" onClick={() => setIsClassModalOpen(false)}>Cancel</button>
                  <button type="submit" className="w-full inline-flex justify-center rounded-md border border-transparent shadow-sm px-4 py-2 bg-brand-600 text-base font-medium text-white hover:bg-brand-700 focus:outline-none sm:text-sm">Create</button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Create Session Modal */}
      {isSessionModalOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto" aria-labelledby="modal-title" role="dialog" aria-modal="true">
          <div className="flex items-end justify-center min-h-screen pt-4 px-4 pb-20 text-center sm:block sm:p-0">
            <div className="fixed inset-0 bg-slate-500 bg-opacity-75 transition-opacity" aria-hidden="true" onClick={() => setIsSessionModalOpen(false)}></div>
            <span className="hidden sm:inline-block sm:align-middle sm:h-screen" aria-hidden="true">&#8203;</span>
            <div className="inline-block align-bottom bg-white rounded-lg px-4 pt-5 pb-4 text-left overflow-hidden shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-2xl sm:w-full sm:p-6">
              <h3 className="text-lg leading-6 font-medium text-slate-900" id="modal-title">Create New Session</h3>
              <form onSubmit={handleCreateSession} className="mt-4 space-y-4">
                <div className="grid grid-cols-2 gap-4">
                    <div className="col-span-2 sm:col-span-1">
                        <label className="block text-sm font-medium text-slate-700">Assign to Class</label>
                        <select required className="mt-1 block w-full rounded-md border-slate-300 shadow-sm focus:border-brand-500 focus:ring-brand-500 sm:text-sm p-2 border" value={newSession.classId || ''} onChange={e => setNewSession({...newSession, classId: e.target.value})}>
                            <option value="">Select a class...</option>
                            {classes.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                        </select>
                    </div>
                    <div className="col-span-2 sm:col-span-1">
                        <label className="block text-sm font-medium text-slate-700">Title / Topic</label>
                        <input type="text" required className="mt-1 block w-full rounded-md border-slate-300 shadow-sm focus:border-brand-500 focus:ring-brand-500 sm:text-sm p-2 border" placeholder="e.g. Volleyball Serves" value={newSession.title || ''} onChange={e => setNewSession({...newSession, title: e.target.value})} />
                    </div>
                </div>

                <div>
                    <label className="block text-sm font-medium text-slate-700">Dropbox Video URL</label>
                    <input type="url" required className="mt-1 block w-full rounded-md border-slate-300 shadow-sm focus:border-brand-500 focus:ring-brand-500 sm:text-sm p-2 border" placeholder="https://dropbox.com/..." value={newSession.videoUrl || ''} onChange={e => setNewSession({...newSession, videoUrl: e.target.value})} />
                </div>

                <div>
                    <label className="block text-sm font-medium text-slate-700">PDF Document URL (Optional)</label>
                    <input type="url" className="mt-1 block w-full rounded-md border-slate-300 shadow-sm focus:border-brand-500 focus:ring-brand-500 sm:text-sm p-2 border" placeholder="Link to PDF..." value={newSession.pdfUrl || ''} onChange={e => setNewSession({...newSession, pdfUrl: e.target.value})} />
                </div>

                <div>
                  <div className="flex justify-between items-center mb-1">
                     <label className="block text-sm font-medium text-slate-700">Description</label>
                     <button 
                        type="button"
                        onClick={() => handleAIGenerate('description', newSession.title || '')}
                        disabled={isGenerating}
                        className="text-xs flex items-center text-brand-600 hover:text-brand-800 disabled:opacity-50"
                     >
                        {isGenerating ? <Loader2 className="w-3 h-3 animate-spin mr-1"/> : <Sparkles className="w-3 h-3 mr-1"/>}
                        Generate with AI
                     </button>
                  </div>
                  <textarea className="mt-1 block w-full rounded-md border-slate-300 shadow-sm focus:border-brand-500 focus:ring-brand-500 sm:text-sm p-2 border" rows={3} value={newSession.description || ''} onChange={e => setNewSession({...newSession, description: e.target.value})}></textarea>
                </div>

                <div>
                  <div className="flex justify-between items-center mb-1">
                     <label className="block text-sm font-medium text-slate-700">Exam Notes / Quiz Questions</label>
                     <button 
                        type="button"
                        onClick={() => handleAIGenerate('aiNotes', newSession.title || '')}
                        disabled={isGenerating}
                        className="text-xs flex items-center text-brand-600 hover:text-brand-800 disabled:opacity-50"
                     >
                        {isGenerating ? <Loader2 className="w-3 h-3 animate-spin mr-1"/> : <Sparkles className="w-3 h-3 mr-1"/>}
                        Generate Quiz
                     </button>
                  </div>
                  <textarea className="mt-1 block w-full rounded-md border-slate-300 shadow-sm focus:border-brand-500 focus:ring-brand-500 sm:text-sm p-2 border" rows={3} value={newSession.aiNotes || ''} onChange={e => setNewSession({...newSession, aiNotes: e.target.value})}></textarea>
                </div>

                <div className="mt-5 sm:mt-6 flex gap-2">
                  <button type="button" className="w-full inline-flex justify-center rounded-md border border-slate-300 shadow-sm px-4 py-2 bg-white text-base font-medium text-slate-700 hover:bg-slate-50 focus:outline-none sm:text-sm" onClick={() => setIsSessionModalOpen(false)}>Cancel</button>
                  <button type="submit" className="w-full inline-flex justify-center rounded-md border border-transparent shadow-sm px-4 py-2 bg-brand-600 text-base font-medium text-white hover:bg-brand-700 focus:outline-none sm:text-sm">Save Session</button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Create Activity Modal */}
      {isActivityModalOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto" aria-labelledby="modal-title" role="dialog" aria-modal="true">
          <div className="flex items-end justify-center min-h-screen pt-4 px-4 pb-20 text-center sm:block sm:p-0">
            <div className="fixed inset-0 bg-slate-500 bg-opacity-75 transition-opacity" aria-hidden="true" onClick={() => setIsActivityModalOpen(false)}></div>
            <span className="hidden sm:inline-block sm:align-middle sm:h-screen" aria-hidden="true">&#8203;</span>
            <div className="inline-block align-bottom bg-white rounded-lg px-4 pt-5 pb-4 text-left overflow-hidden shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-lg sm:w-full sm:p-6">
              <h3 className="text-lg leading-6 font-medium text-slate-900" id="modal-title">Add Upcoming Activity</h3>
              <form onSubmit={handleCreateActivity} className="mt-4 space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700">Event Title <span className="text-red-500">*</span></label>
                  <input type="text" required className="mt-1 block w-full rounded-md border-slate-300 shadow-sm focus:border-brand-500 focus:ring-brand-500 sm:text-sm p-2 border" placeholder="e.g. Inter-School Tournament" value={newActivity.title || ''} onChange={e => setNewActivity({...newActivity, title: e.target.value})} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700">Date <span className="text-red-500">*</span></label>
                  <input type="date" required className="mt-1 block w-full rounded-md border-slate-300 shadow-sm focus:border-brand-500 focus:ring-brand-500 sm:text-sm p-2 border" value={newActivity.date || ''} onChange={e => setNewActivity({...newActivity, date: e.target.value})} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700">Description</label>
                  <textarea className="mt-1 block w-full rounded-md border-slate-300 shadow-sm focus:border-brand-500 focus:ring-brand-500 sm:text-sm p-2 border" rows={3} value={newActivity.description || ''} onChange={e => setNewActivity({...newActivity, description: e.target.value})}></textarea>
                </div>
                 <div>
                    <label className="block text-sm font-medium text-slate-700 flex items-center justify-between">
                        Event Image 
                        <span className="text-xs text-slate-400 font-normal">Max 500KB</span>
                    </label>
                    <div className="mt-1 flex items-center gap-2">
                        <label className="cursor-pointer inline-flex items-center px-4 py-2 bg-white border border-slate-300 rounded-md shadow-sm text-sm font-medium text-slate-700 hover:bg-slate-50">
                            <Upload className="w-4 h-4 mr-2" />
                            Choose Image
                            <input 
                                type="file" 
                                className="hidden" 
                                accept="image/*"
                                onChange={(e) => setActivityImageFile(e.target.files?.[0] || null)}
                            />
                        </label>
                        <span className="text-sm text-slate-500 truncate">
                            {activityImageFile ? activityImageFile.name : 'No file selected'}
                        </span>
                    </div>
                </div>
                 <div>
                    <label className="block text-sm font-medium text-slate-700 flex items-center justify-between">
                        PDF Info Document 
                        <span className="text-xs text-slate-400 font-normal">Max 2MB</span>
                    </label>
                     <div className="mt-1 flex items-center gap-2">
                        <label className="cursor-pointer inline-flex items-center px-4 py-2 bg-white border border-slate-300 rounded-md shadow-sm text-sm font-medium text-slate-700 hover:bg-slate-50">
                            <Upload className="w-4 h-4 mr-2" />
                            Choose PDF
                            <input 
                                type="file" 
                                className="hidden" 
                                accept="application/pdf"
                                onChange={(e) => setActivityPdfFile(e.target.files?.[0] || null)}
                            />
                        </label>
                        <span className="text-sm text-slate-500 truncate">
                            {activityPdfFile ? activityPdfFile.name : 'No file selected'}
                        </span>
                    </div>
                </div>

                <div className="mt-5 sm:mt-6 flex gap-2">
                  <button type="button" className="w-full inline-flex justify-center rounded-md border border-slate-300 shadow-sm px-4 py-2 bg-white text-base font-medium text-slate-700 hover:bg-slate-50 focus:outline-none sm:text-sm" onClick={() => setIsActivityModalOpen(false)}>Cancel</button>
                  <button 
                    type="submit" 
                    disabled={isUploading}
                    className="w-full inline-flex justify-center rounded-md border border-transparent shadow-sm px-4 py-2 bg-brand-600 text-base font-medium text-white hover:bg-brand-700 focus:outline-none sm:text-sm disabled:opacity-70 disabled:cursor-not-allowed"
                   >
                      {isUploading ? (
                          <>
                            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                            Uploading...
                          </>
                      ) : 'Save Activity'}
                   </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;