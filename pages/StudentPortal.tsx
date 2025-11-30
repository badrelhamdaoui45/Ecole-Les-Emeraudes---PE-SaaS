import React, { useState, useEffect } from 'react';
import { getClasses, getSessions, getStudents } from '../services/store';
import { ClassGroup, Session, Student } from '../types';
import { Video, FileText, Calendar, ExternalLink, ArrowLeft, Folder, BookOpen, Loader2, Calculator, GraduationCap } from 'lucide-react';

const StudentPortal: React.FC = () => {
  const [classes, setClasses] = useState<ClassGroup[]>([]);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedClassId, setSelectedClassId] = useState<string | null>(null);
  
  // New state for tabs and students
  const [activeTab, setActiveTab] = useState<'sessions' | 'grades'>('sessions');
  const [students, setStudents] = useState<Student[]>([]);
  const [isLoadingStudents, setIsLoadingStudents] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      setIsLoading(true);
      const [fetchedClasses, fetchedSessions] = await Promise.all([
        getClasses(),
        getSessions()
      ]);
      setClasses(fetchedClasses);
      setSessions(fetchedSessions);
      setIsLoading(false);
    };
    fetchData();
  }, []);

  // Fetch students when a class is selected
  useEffect(() => {
    if (selectedClassId) {
        const fetchStudentsData = async () => {
            setIsLoadingStudents(true);
            const data = await getStudents(selectedClassId);
            setStudents(data);
            setIsLoadingStudents(false);
        };
        fetchStudentsData();
    } else {
        setStudents([]);
    }
  }, [selectedClassId]);

  const handleClassSelect = (classId: string) => {
      setSelectedClassId(classId);
      setActiveTab('sessions'); // Reset to sessions tab when entering a class
  };

  const handleBackToClasses = () => {
      setSelectedClassId(null);
      setStudents([]);
  };

  const filteredSessions = selectedClassId
    ? sessions.filter(s => s.classId === selectedClassId)
    : [];

  const currentClass = classes.find(c => c.id === selectedClassId);

  // Convert Dropbox share links to direct stream links
  const getEmbedUrl = (url: string) => {
    if (!url) return '';
    try {
        // Handle common Dropbox URL formats
        if (url.includes('dropbox.com')) {
            // Replace www.dropbox.com with dl.dropboxusercontent.com for direct streaming
            return url.replace('www.dropbox.com', 'dl.dropboxusercontent.com').replace('?dl=0', '');
        }
        return url;
    } catch (e) {
        return url;
    }
  };

  const calculateAverage = (s: Student) => {
    const sum = (Number(s.note1) || 0) + (Number(s.note2) || 0) + (Number(s.note3) || 0);
    return (sum / 3).toFixed(2);
  };

  if (isLoading) {
      return (
          <div className="min-h-screen bg-slate-50 flex items-center justify-center">
              <div className="text-center">
                  <Loader2 className="w-8 h-8 animate-spin text-brand-600 mx-auto mb-2" />
                  <p className="text-slate-500">Loading Content...</p>
              </div>
          </div>
      );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="bg-brand-600 py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <h1 className="text-3xl font-bold text-white">Student Portal</h1>
            <p className="mt-2 text-brand-100">
                {selectedClassId ? `Resources & Grades for ${currentClass?.name}` : 'Select your class to view sessions and resources.'}
            </p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        
        {/* Class Selection Grid */}
        {!selectedClassId && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {classes.map(cls => {
                    const sessionCount = sessions.filter(s => s.classId === cls.id).length;
                    return (
                        <div 
                            key={cls.id} 
                            onClick={() => handleClassSelect(cls.id)}
                            className="bg-white p-6 rounded-lg shadow-sm border border-slate-200 cursor-pointer hover:border-brand-500 hover:shadow-md transition-all group"
                        >
                            <div className="flex items-start gap-4">
                                <div className="p-3 bg-brand-50 rounded-lg group-hover:bg-brand-100 transition-colors">
                                    <BookOpen className="w-8 h-8 text-brand-600" />
                                </div>
                                <div>
                                    <h3 className="text-xl font-bold text-slate-900">{cls.name}</h3>
                                    <p className="text-sm text-slate-500 mt-1">{cls.description}</p>
                                    <span className="inline-flex items-center mt-3 px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-800">
                                        {sessionCount} {sessionCount === 1 ? 'Session' : 'Sessions'}
                                    </span>
                                </div>
                            </div>
                        </div>
                    );
                })}
                {classes.length === 0 && (
                    <div className="col-span-full text-center py-12 text-slate-500">
                        No classes available at the moment.
                    </div>
                )}
            </div>
        )}

        {/* Class Detail View */}
        {selectedClassId && (
            <div className="space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-4">
                     <button 
                        onClick={handleBackToClasses}
                        className="flex items-center text-sm font-medium text-slate-600 hover:text-brand-600 transition-colors"
                    >
                        <ArrowLeft className="w-4 h-4 mr-1" />
                        Back to All Classes
                    </button>

                    <div className="flex space-x-2 bg-slate-100 p-1 rounded-lg">
                        <button
                            onClick={() => setActiveTab('sessions')}
                            className={`flex items-center px-4 py-2 rounded-md text-sm font-medium transition-all ${
                                activeTab === 'sessions' 
                                ? 'bg-white text-brand-600 shadow-sm' 
                                : 'text-slate-500 hover:text-slate-700'
                            }`}
                        >
                            <Video className="w-4 h-4 mr-2" />
                            Course Sessions
                        </button>
                        <button
                            onClick={() => setActiveTab('grades')}
                            className={`flex items-center px-4 py-2 rounded-md text-sm font-medium transition-all ${
                                activeTab === 'grades' 
                                ? 'bg-white text-brand-600 shadow-sm' 
                                : 'text-slate-500 hover:text-slate-700'
                            }`}
                        >
                            <GraduationCap className="w-4 h-4 mr-2" />
                            Student Grades
                        </button>
                    </div>
                </div>

                {/* Sessions Tab Content */}
                {activeTab === 'sessions' && (
                    <div className="space-y-6 animate-fadeIn">
                        {filteredSessions.map(session => {
                                const embedUrl = getEmbedUrl(session.videoUrl);

                                return (
                                <div key={session.id} className="bg-white rounded-lg shadow-sm border border-slate-200 overflow-hidden hover:shadow-md transition-shadow">
                                    <div className="p-6">
                                        <div className="flex justify-between items-start mb-4">
                                            <div>
                                                <h3 className="text-xl font-bold text-slate-900">{session.title}</h3>
                                                <p className="text-sm text-slate-500 mt-1">{session.description}</p>
                                            </div>
                                            <div className="flex items-center text-slate-400 text-sm">
                                                <Calendar className="w-4 h-4 mr-1" />
                                                {session.date}
                                            </div>
                                        </div>
                                        
                                        {/* Video Player */}
                                        <div className="mb-6 rounded-lg overflow-hidden bg-black aspect-video shadow-sm">
                                            <video 
                                                controls 
                                                className="w-full h-full"
                                                poster={undefined} 
                                            >
                                                <source src={embedUrl} type="video/mp4" />
                                                Your browser does not support the video tag.
                                            </video>
                                        </div>

                                        {session.aiNotes && (
                                            <div className="mb-6 bg-amber-50 p-4 rounded-lg border border-amber-200 text-sm">
                                                <h4 className="font-semibold text-amber-900 mb-2">Exam Preparation Notes</h4>
                                                <p className="text-amber-800 whitespace-pre-line">{session.aiNotes}</p>
                                            </div>
                                        )}

                                        <div className="flex flex-wrap gap-3 pt-4 border-t border-slate-100">
                                            <a 
                                                href={session.videoUrl} 
                                                target="_blank" 
                                                rel="noreferrer"
                                                className="inline-flex items-center px-4 py-2 bg-brand-50 text-brand-700 text-sm font-medium rounded-md hover:bg-brand-100 transition-colors"
                                            >
                                                <ExternalLink className="w-4 h-4 mr-2" />
                                                Open on Dropbox
                                            </a>
                                            {session.pdfUrl && (
                                                <a 
                                                    href={session.pdfUrl} 
                                                    target="_blank" 
                                                    rel="noreferrer"
                                                    className="inline-flex items-center px-4 py-2 bg-white border border-slate-300 text-slate-700 text-sm font-medium rounded-md hover:bg-slate-50 transition-colors"
                                                >
                                                    <FileText className="w-4 h-4 mr-2" />
                                                    Download PDF
                                                </a>
                                            )}
                                        </div>
                                    </div>
                                </div>
                                );
                        })}
                        {filteredSessions.length === 0 && (
                            <div className="text-center py-20 bg-white rounded-lg border border-slate-200 border-dashed">
                                <p className="text-slate-500">No sessions found for this class.</p>
                            </div>
                        )}
                    </div>
                )}

                {/* Grades Tab Content */}
                {activeTab === 'grades' && (
                    <div className="bg-white shadow-sm rounded-lg border border-slate-200 overflow-hidden animate-fadeIn">
                        <div className="px-6 py-4 border-b border-slate-200 bg-slate-50">
                            <h2 className="text-lg font-bold text-slate-900 flex items-center">
                                <Calculator className="w-5 h-5 mr-2 text-brand-600" />
                                Class Gradebook
                            </h2>
                            <p className="text-sm text-slate-500 mt-1">
                                View scores and performance averages for all students in this class.
                            </p>
                        </div>
                        
                        {isLoadingStudents ? (
                             <div className="text-center py-12">
                                <Loader2 className="w-8 h-8 animate-spin text-brand-600 mx-auto" />
                                <p className="mt-2 text-slate-500">Loading grades...</p>
                             </div>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="min-w-full divide-y divide-slate-200">
                                    <thead className="bg-slate-50">
                                        <tr>
                                            <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase tracking-wider">Student Name</th>
                                            <th scope="col" className="px-6 py-3 text-center text-xs font-medium text-slate-500 uppercase tracking-wider">Note 1</th>
                                            <th scope="col" className="px-6 py-3 text-center text-xs font-medium text-slate-500 uppercase tracking-wider">Note 2</th>
                                            <th scope="col" className="px-6 py-3 text-center text-xs font-medium text-slate-500 uppercase tracking-wider">Note 3</th>
                                            <th scope="col" className="px-6 py-3 text-center text-xs font-medium text-slate-500 uppercase tracking-wider">Average</th>
                                        </tr>
                                    </thead>
                                    <tbody className="bg-white divide-y divide-slate-200">
                                        {students.map((student) => (
                                            <tr key={student.id} className="hover:bg-slate-50">
                                                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-slate-900">
                                                    {student.name}
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-500 text-center">
                                                    {student.note1}
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-500 text-center">
                                                    {student.note2}
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-500 text-center">
                                                    {student.note3}
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap text-sm font-bold text-brand-600 text-center">
                                                    {calculateAverage(student)}
                                                </td>
                                            </tr>
                                        ))}
                                        {students.length === 0 && (
                                            <tr>
                                                <td colSpan={5} className="px-6 py-12 text-center text-slate-500 text-sm">
                                                    No grades available for this class yet.
                                                </td>
                                            </tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>
                )}
            </div>
        )}
      </div>
    </div>
  );
};

export default StudentPortal;