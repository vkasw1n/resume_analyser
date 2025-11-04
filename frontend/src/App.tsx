import { useState, useEffect, useRef } from 'react';
import { Upload, Sparkles, MessageCircle, X, Send, ChevronDown, ChevronUp } from 'lucide-react';

interface Skill {
  name: string;
  strength: number;
}

interface CareerPrediction {
  role: string;
  match: number;
  description: string;
}

interface Message {
  id: number;
  text: string;
  sender: 'user' | 'bot';
  timestamp: Date;
}

function App() {
  const [file, setFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [skills, setSkills] = useState<Skill[]>([]);
  const [predictions, setPredictions] = useState<CareerPrediction[]>([]);
  const [category, setCategory] = useState('');
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputMessage, setInputMessage] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [skillsExpanded, setSkillsExpanded] = useState(true);
  const [careersExpanded, setCareersExpanded] = useState(true);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const droppedFile = e.dataTransfer.files[0];
    if (droppedFile?.type === 'application/pdf') {
      setFile(droppedFile);
      processResume(droppedFile);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile?.type === 'application/pdf') {
      setFile(selectedFile);
      processResume(selectedFile);
    }
  };

  const processResume = async (resumeFile: File) => {
    setIsProcessing(true);
    const formData = new FormData();
    formData.append("file", resumeFile);

    try {
      // Simulate progress for better UX
      const interval = setInterval(() => {
        setUploadProgress(prev => (prev < 90 ? prev + 10 : prev));
      }, 200);

      const res = await fetch("http://localhost:5000/analyze_resume", {
        method: "POST",
        body: formData,
      });

      clearInterval(interval);
      setUploadProgress(100);

      const data = await res.json();

      setSkills(data.skills);
      setPredictions(data.predictions);
      setCategory(data.category);

      setMessages([{
        id: 1,
        text: `I've analyzed your resume! Top skills: ${data.skills.slice(0,3).map(s => s.name).join(", ")}. Top career match: ${data.predictions[0]?.role} (${data.predictions[0]?.match}%). How can I help you today?`,
        sender: 'bot',
        timestamp: new Date()
      }]);
    } catch (err) {
      console.error(err);
    } finally {
      setIsProcessing(false);
      setUploadProgress(0); // Reset for next upload
    }
  };


  const sendMessage = () => {
    if (!inputMessage.trim()) return;

    const newMessage: Message = {
      id: messages.length + 1,
      text: inputMessage,
      sender: 'user',
      timestamp: new Date()
    };

    setMessages(prev => [...prev, newMessage]);
    setInputMessage('');
    setIsTyping(true);

    setTimeout(() => {
      const botResponse: Message = {
        id: messages.length + 2,
        text: generateBotResponse(inputMessage),
        sender: 'bot',
        timestamp: new Date()
      };
      setMessages(prev => [...prev, botResponse]);
      setIsTyping(false);
    }, 1500);
  };

  const generateBotResponse = (userMsg: string) => {
    const msg = userMsg.toLowerCase();
    if (msg.includes('skill')) {
      return `Based on your resume, your strongest skills are ${skills.slice(0, 3).map(s => s.name).join(', ')}. These align perfectly with ${predictions[0]?.role} roles!`;
    } else if (msg.includes('career') || msg.includes('job')) {
      return `I recommend focusing on ${predictions[0]?.role} positions. With your ${skills[0]?.name} and ${skills[1]?.name} skills, you have a ${predictions[0]?.match}% match!`;
    } else if (msg.includes('improve')) {
      return `To strengthen your profile, consider gaining more experience in ${skills[skills.length - 1]?.name} and related technologies in the ${category} domain.`;
    }
    return `Great question! Based on your ${category} background with skills in ${skills.slice(0, 2).map(s => s.name).join(' and ')}, I'd be happy to provide more insights. What specific aspect would you like to explore?`;
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-pink-50 to-purple-100 relative overflow-hidden">
      <div className="floating-particles" />

      <div className="max-w-7xl mx-auto px-4 py-12 relative z-10">
        <header className="text-center mb-12 animate-fade-in">
          <div className="inline-flex items-center gap-3 mb-4">
            <Sparkles className="w-10 h-10 text-purple-600 animate-pulse" />
            <h1 className="text-5xl font-bold bg-gradient-to-r from-purple-600 via-pink-500 to-purple-600 bg-clip-text text-transparent">
              Resume Career AI
            </h1>
            <Sparkles className="w-10 h-10 text-pink-500 animate-pulse" />
          </div>
          <p className="text-gray-700 text-lg">Upload your resume and discover your perfect career path</p>
        </header>

        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className={`upload-zone mb-8 p-12 rounded-3xl border-4 border-dashed transition-all duration-300 ${
            isDragging
              ? 'border-purple-500 bg-purple-100 scale-105 shadow-2xl shadow-purple-500/50'
              : 'border-purple-300 bg-white/80 backdrop-blur-sm hover:border-purple-400 hover:shadow-xl'
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf"
            onChange={handleFileSelect}
            className="hidden"
          />
          <div className="text-center">
            <div className="inline-block p-6 bg-gradient-to-br from-purple-500 to-pink-500 rounded-full mb-4 animate-bounce-slow">
              <Upload className="w-12 h-12 text-white" />
            </div>
            <h3 className="text-2xl font-semibold text-gray-800 mb-2">Drop your resume here</h3>
            <p className="text-gray-600 mb-4">or click to browse (PDF only)</p>
            <button
              onClick={() => fileInputRef.current?.click()}
              className="px-8 py-3 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-full font-semibold hover:shadow-lg hover:shadow-purple-500/50 transition-all duration-300 hover:scale-105"
            >
              Select File
            </button>
          </div>

          {file && (
            <div className="mt-6 p-4 bg-purple-100 rounded-2xl border-2 border-purple-300 animate-glow">
              <p className="text-center text-purple-800 font-semibold">
                📄 {file.name}
              </p>
            </div>
          )}

          {isProcessing && (
            <div className="mt-6">
              <div className="h-3 bg-purple-200 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-purple-600 via-pink-500 to-purple-600 animate-gradient transition-all duration-300"
                  style={{ width: `${uploadProgress}%` }}
                />
              </div>
              <p className="text-center text-purple-700 mt-2 animate-pulse">Processing resume... {uploadProgress}%</p>
            </div>
          )}
        </div>

        {skills.length > 0 && (
          <div className="glass-card rounded-3xl p-8 mb-8 animate-slide-up">
            <div
              className="flex items-center justify-between cursor-pointer"
              onClick={() => setSkillsExpanded(!skillsExpanded)}
            >
              <h2 className="text-3xl font-bold text-purple-800 flex items-center gap-3">
                <span className="neon-text">Extracted Skills</span>
              </h2>
              {skillsExpanded ? <ChevronUp className="text-purple-600" /> : <ChevronDown className="text-purple-600" />}
            </div>

            {skillsExpanded && (
              <div className="mt-6 space-y-4">
                <div className="flex flex-wrap gap-3">
                  {skills.map((skill, index) => (
                    <div
                      key={index}
                      className="skill-tag group"
                      style={{ animationDelay: `${index * 0.1}s` }}
                    >
                      <span className="font-semibold">{skill.name}</span>
                      <span className="ml-2 text-sm opacity-90">{skill.strength}%</span>
                    </div>
                  ))}
                </div>

                <div className="mt-8 space-y-3">
                  {skills.map((skill, index) => (
                    <div key={index} className="skill-bar-container">
                      <div className="flex justify-between mb-1">
                        <span className="text-sm font-medium text-gray-700">{skill.name}</span>
                        {/* FIX APPLIED HERE: Displaying actual strength */}
                        <span className="text-sm font-semibold text-purple-600">{skill.strength}%</span>
                      </div>
                      <div className="h-3 bg-purple-100 rounded-full overflow-hidden">
                        <div
                          className="skill-bar h-full bg-gradient-to-r from-purple-600 via-pink-500 to-purple-600"
                          style={{ '--skill-width': `${skill.strength}%` } as React.CSSProperties}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {predictions.length > 0 && (
          <div className="glass-card rounded-3xl p-8 mb-8 animate-slide-up" style={{ animationDelay: '0.2s' }}>
            <div
              className="flex items-center justify-between cursor-pointer"
              onClick={() => setCareersExpanded(!careersExpanded)}
            >
              <div>
                <h2 className="text-3xl font-bold text-purple-800 flex items-center gap-3">
                  <span className="neon-text">Career Predictions</span>
                </h2>
                <p className="text-gray-600 mt-2">
                  Resume Category: <span className="font-semibold text-purple-700">{category}</span>
                </p>
                <p className="text-gray-700 mt-1 font-medium">
                  Top suggestion: <span className="text-purple-700 font-bold">{predictions[0].role}</span>
                  <span className="text-pink-600"> ({predictions[0].match}% skill match)</span>
                </p>
              </div>
              {careersExpanded ? <ChevronUp className="text-purple-600" /> : <ChevronDown className="text-purple-600" />}
            </div>

            {careersExpanded && (
              <div className="grid md:grid-cols-3 gap-6 mt-8">
                {predictions.map((pred, index) => (
                  <div
                    key={index}
                    className="career-card"
                    style={{ animationDelay: `${index * 0.15}s` }}
                  >
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="text-xl font-bold text-gray-800">{pred.role}</h3>
                      <div className="match-badge">
                        {/* FIX APPLIED HERE: Displaying actual match percentage */}
                        <span className="font-bold text-purple-700">{pred.match}</span>%
                      </div>
                    </div>
                    <p className="text-gray-600 text-sm mb-4">{pred.description}</p>
                    <div className="h-2 bg-purple-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-purple-600 to-pink-600 rounded-full transition-all duration-1000"
                        style={{ width: `${pred.match}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      <button
        onClick={() => setIsChatOpen(!isChatOpen)}
        className="fixed bottom-6 right-6 p-4 bg-gradient-to-br from-purple-600 to-pink-600 text-white rounded-full shadow-2xl hover:shadow-purple-500/50 transition-all duration-300 hover:scale-110 z-50 chat-float"
      >
        {isChatOpen ? <X className="w-6 h-6" /> : <MessageCircle className="w-6 h-6" />}
      </button>

      {isChatOpen && (
        <div className="fixed bottom-24 right-6 w-96 h-[500px] bg-white/95 backdrop-blur-lg rounded-3xl shadow-2xl border border-purple-200 flex flex-col z-50 animate-scale-in">
          <div className="bg-gradient-to-r from-purple-600 to-pink-600 p-4 rounded-t-3xl">
            <h3 className="text-white font-bold text-lg">Career AI Assistant</h3>
            <p className="text-purple-100 text-sm">Ask me anything about your career!</p>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {messages.map(msg => (
              <div
                key={msg.id}
                className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'} animate-fade-in`}
              >
                <div
                  className={`max-w-[80%] p-3 rounded-2xl ${
                    msg.sender === 'user'
                      ? 'bg-gradient-to-br from-purple-600 to-purple-700 text-white rounded-br-sm'
                      : 'bg-white shadow-lg border border-purple-100 text-gray-800 rounded-bl-sm'
                  }`}
                >
                  <p className="text-sm">{msg.text}</p>
                </div>
              </div>
            ))}
            {isTyping && (
              <div className="flex justify-start">
                <div className="bg-white shadow-lg border border-purple-100 p-3 rounded-2xl rounded-bl-sm">
                  <div className="flex gap-1">
                    <span className="typing-dot"></span>
                    <span className="typing-dot" style={{ animationDelay: '0.2s' }}></span>
                    <span className="typing-dot" style={{ animationDelay: '0.4s' }}></span>
                  </div>
                </div>
              </div>
            )}
            <div ref={chatEndRef} />
          </div>

          <div className="p-4 border-t border-purple-200">
            <div className="flex gap-2">
              <input
                type="text"
                value={inputMessage}
                onChange={(e) => setInputMessage(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && sendMessage()}
                placeholder="Ask about your career..."
                className="flex-1 px-4 py-2 border-2 border-purple-300 rounded-full focus:outline-none focus:border-purple-500 transition-colors"
              />
              <button
                onClick={sendMessage}
                className="p-2 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-full hover:shadow-lg hover:shadow-purple-500/50 transition-all duration-300 hover:scale-110"
              >
                <Send className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;