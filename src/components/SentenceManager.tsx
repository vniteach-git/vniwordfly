import React, { useState, useEffect } from 'react';
import { Sentence } from '../types';
import { SENTENCE_BANK } from '../data/sentences';
import { soundManager } from '../utils/SoundManager';
import { 
  Plus, 
  Trash2, 
  Edit3, 
  Save, 
  RotateCcw, 
  ArrowLeft, 
  AlertCircle, 
  X, 
  Search, 
  Sliders, 
  Sparkles,
  HelpCircle,
  Check,
  Download,
  Upload,
  Copy,
  FileText
} from 'lucide-react';
import { motion } from 'motion/react';

interface SentenceManagerProps {
  sentences: Sentence[];
  onSave: (updatedSentences: Sentence[]) => void;
  onClose: () => void;
  isDarkMode?: boolean;
}

export default function SentenceManager({ sentences, onSave, onClose, isDarkMode = true }: SentenceManagerProps) {
  // Filter states
  const [filterDifficulty, setFilterDifficulty] = useState<'all' | 'easy' | 'medium' | 'hard'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Form states
  const [isEditing, setIsEditing] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  
  const [english, setEnglish] = useState('');
  const [vietnamese, setVietnamese] = useState('');
  const [difficulty, setDifficulty] = useState<'easy' | 'medium' | 'hard'>('easy');
  const [hint, setHint] = useState('');
  
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // JSON Panel states
  const [showJsonPanel, setShowJsonPanel] = useState(false);
  const [isCopied, setIsCopied] = useState(false);
  const [jsonPasteArea, setJsonPasteArea] = useState('');

  // Handle export downloading as a file
  const handleExportDownload = () => {
    soundManager.playClickUI();
    try {
      const jsonString = JSON.stringify(sentences, null, 2);
      const blob = new Blob([jsonString], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const downloadAnchor = document.createElement('a');
      downloadAnchor.href = url;
      downloadAnchor.download = `word_storm_sentences_${Date.now()}.json`;
      document.body.appendChild(downloadAnchor);
      downloadAnchor.click();
      downloadAnchor.remove();
      URL.revokeObjectURL(url);
      setSuccessMsg('Đã xuất và tải tệp JSON thành công!');
    } catch (e) {
      setErrorMsg('Không thể tạo tệp JSON để tải về.');
    }
  };

  // Handle export copying to clipboard
  const handleExportCopy = () => {
    soundManager.playClickUI();
    try {
      const jsonString = JSON.stringify(sentences, null, 2);
      navigator.clipboard.writeText(jsonString).then(() => {
        setIsCopied(true);
        setSuccessMsg('Đã sao chép cấu trúc JSON vào Clipboard!');
        setTimeout(() => setIsCopied(false), 2000);
      }).catch(() => {
        setErrorMsg('Không thể tự động sao chép. Hãy tự bôi đen văn bản để copy.');
      });
    } catch (e) {
      setErrorMsg('Lỗi khi chuyển đổi danh sách câu sang JSON.');
    }
  };

  // Handle uploaded JSON file
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    soundManager.playClickUI();
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result;
      if (typeof text === 'string') {
        setJsonPasteArea(text);
        setSuccessMsg('Đã đọc tệp JSON! Hãy nhấn "Nhập Thêm" hoặc "Ghi Đè" để áp dụng.');
      }
    };
    reader.onerror = () => {
      setErrorMsg('Lỗi khi đọc tệp tin.');
    };
    reader.readAsText(file);
  };

  // Handle parsing, validating, and saving imported JSON
  const handleImportProcess = (isOverwrite: boolean) => {
    soundManager.playClickUI();
    const input = jsonPasteArea.trim();
    if (!input) {
      setErrorMsg('Vui lòng dán nội dung JSON hoặc chọn một tệp JSON trước.');
      return;
    }

    try {
      const parsed = JSON.parse(input);
      if (!Array.isArray(parsed)) {
        setErrorMsg('Định dạng JSON không hợp lệ. Dữ liệu bắt buộc phải là một Danh sách (Mảng/Array).');
        return;
      }

      const validatedSentences: Sentence[] = [];
      const errors: string[] = [];

      parsed.forEach((item: any, idx) => {
        if (typeof item !== 'object' || item === null) {
          errors.push(`Mục thứ ${idx + 1} không phải là một đối tượng JSON.`);
          return;
        }

        const englishText = typeof item.english === 'string' ? item.english.trim() : '';
        const vietnameseText = typeof item.vietnamese === 'string' ? item.vietnamese.trim() : '';
        
        if (!englishText || !vietnameseText) {
          errors.push(`Mục thứ ${idx + 1} bị thiếu trường "english" hoặc "vietnamese".`);
          return;
        }

        const wordCount = englishText.split(/\s+/).filter(Boolean).length;
        if (wordCount < 2) {
          errors.push(`Mục thứ ${idx + 1} ("${englishText.substring(0, 15)}...") cần ít nhất 2 từ.`);
          return;
        }

        let difficultyVal: 'easy' | 'medium' | 'hard' = 'easy';
        if (['easy', 'medium', 'hard'].includes(item.difficulty)) {
          difficultyVal = item.difficulty;
        }

        const hintVal = typeof item.hint === 'string' ? item.hint.trim() : undefined;

        // Generate clean id
        const cleanId = item.id && typeof item.id === 'string' && !item.id.startsWith('default-')
          ? item.id 
          : `custom-${Date.now()}-${idx}-${Math.random().toString(36).substring(2, 7)}`;

        validatedSentences.push({
          id: cleanId,
          english: englishText,
          vietnamese: vietnameseText,
          difficulty: difficultyVal,
          hint: hintVal,
        });
      });

      if (errors.length > 0) {
        setErrorMsg(`Lỗi định dạng: ${errors[0]} (Tìm thấy ${errors.length} lỗi tổng cộng).`);
        return;
      }

      if (validatedSentences.length === 0) {
        setErrorMsg('Không có câu nào hợp lệ được nhập.');
        return;
      }

      if (isOverwrite) {
        const confirmed = window.confirm(`Bạn có chắc muốn GHI ĐÈ toàn bộ? Thao tác này sẽ xóa toàn bộ ${sentences.length} câu hiện tại và thay thế bằng ${validatedSentences.length} câu mới.`);
        if (!confirmed) return;
        onSave(validatedSentences);
        setSuccessMsg(`Ghi đè thành công! Đã áp dụng ${validatedSentences.length} câu hỏi mới.`);
      } else {
        onSave([...validatedSentences, ...sentences]);
        setSuccessMsg(`Nhập thêm thành công! Đã bổ sung ${validatedSentences.length} câu hỏi vào kho.`);
      }

      setJsonPasteArea('');
      setShowJsonPanel(false);
    } catch (e: any) {
      setErrorMsg(`Lỗi cú pháp JSON: ${e.message || 'Vui lòng kiểm tra lại cấu trúc dấu ngoặc, dấu phẩy.'}`);
    }
  };

  // Auto clear notifications after 3 seconds
  useEffect(() => {
    if (successMsg) {
      const timer = setTimeout(() => setSuccessMsg(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [successMsg]);

  useEffect(() => {
    if (errorMsg) {
      const timer = setTimeout(() => setErrorMsg(null), 4000);
      return () => clearTimeout(timer);
    }
  }, [errorMsg]);

  // Handle Form Submission (Add or Edit)
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    soundManager.playClickUI();

    const trimmedEng = english.trim();
    const trimmedVie = vietnamese.trim();
    const trimmedHint = hint.trim();

    if (!trimmedEng || !trimmedVie) {
      setErrorMsg('Vui lòng nhập đầy đủ câu tiếng Anh và nghĩa tiếng Việt.');
      return;
    }

    // Basic length validation: words count should be at least 2
    const wordCount = trimmedEng.split(/\s+/).filter(Boolean).length;
    if (wordCount < 2) {
      setErrorMsg('Câu tiếng Anh cần tối thiểu 2 từ để có thể tạo các khối bay.');
      return;
    }

    if (isEditing && editId) {
      // Edit mode
      const updated = sentences.map((item) => {
        if (item.id === editId) {
          return {
            ...item,
            english: trimmedEng,
            vietnamese: trimmedVie,
            difficulty,
            hint: trimmedHint || undefined,
          };
        }
        return item;
      });
      onSave(updated);
      setSuccessMsg('Đã cập nhật câu thành công!');
      resetForm();
    } else {
      // Add mode
      const newSentence: Sentence = {
        id: `custom-${Date.now()}`,
        english: trimmedEng,
        vietnamese: trimmedVie,
        difficulty,
        hint: trimmedHint || undefined,
      };
      
      onSave([newSentence, ...sentences]);
      setSuccessMsg('Đã thêm câu mới thành công!');
      resetForm();
    }
  };

  const resetForm = () => {
    setEnglish('');
    setVietnamese('');
    setDifficulty('easy');
    setHint('');
    setIsEditing(false);
    setEditId(null);
  };

  // Populate form with sentence for editing
  const handleEditClick = (sentence: Sentence) => {
    soundManager.playClickUI();
    setIsEditing(true);
    setEditId(sentence.id);
    setEnglish(sentence.english);
    setVietnamese(sentence.vietnamese);
    setDifficulty(sentence.difficulty);
    setHint(sentence.hint || '');
    
    // Scroll smoothly to form
    const formElement = document.getElementById('sentence-form');
    if (formElement) {
      formElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  // Delete sentence
  const handleDeleteClick = (id: string) => {
    soundManager.playClickUI();
    const confirmed = window.confirm('Bạn có chắc chắn muốn xóa câu hỏi này?');
    if (!confirmed) return;

    const filtered = sentences.filter((s) => s.id !== id);
    onSave(filtered);
    setSuccessMsg('Đã xóa câu thành công!');
    if (editId === id) {
      resetForm();
    }
  };

  // Reset to original SENTENCE_BANK
  const handleResetToDefault = () => {
    soundManager.playClickUI();
    const confirmed = window.confirm(
      'Hành động này sẽ khôi phục kho câu hỏi về mặc định của hệ thống. Tất cả các câu tự thiết lập của bạn sẽ bị xóa. Bạn có tiếp tục?'
    );
    if (!confirmed) return;

    onSave(SENTENCE_BANK);
    setSuccessMsg('Đã khôi phục kho câu hỏi mặc định!');
    resetForm();
  };

  // Filter and Search the sentence list
  const filteredSentences = sentences.filter((s) => {
    const matchDiff = filterDifficulty === 'all' || s.difficulty === filterDifficulty;
    const matchSearch =
      s.english.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.vietnamese.toLowerCase().includes(searchQuery.toLowerCase());
    return matchDiff && matchSearch;
  });

  const getDifficultyBadge = (diff: 'easy' | 'medium' | 'hard') => {
    switch (diff) {
      case 'easy':
        return <span className="px-2.5 py-1 text-xs font-black bg-green-500/20 border border-green-500/30 text-green-400 rounded-lg uppercase tracking-wider">Dễ</span>;
      case 'medium':
        return <span className="px-2.5 py-1 text-xs font-black bg-amber-500/20 border border-amber-500/30 text-amber-400 rounded-lg uppercase tracking-wider">Vừa</span>;
      case 'hard':
        return <span className="px-2.5 py-1 text-xs font-black bg-pink-500/20 border border-pink-500/30 text-pink-400 rounded-lg uppercase tracking-wider">Khó</span>;
    }
  };

  return (
    <div className={`max-w-4xl w-full mx-auto backdrop-blur-md rounded-[32px] border-4 p-6 md:p-8 shadow-2xl flex flex-col gap-6 relative overflow-hidden ${isDarkMode ? 'bg-white/10 border-white/15' : 'bg-white border-slate-200 text-slate-800'}`} id="sentence-manager">
      <div className="absolute -right-20 -top-20 w-44 h-44 bg-pink-500/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -left-20 -bottom-20 w-44 h-44 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />

      {/* Header Panel */}
      <div className={`flex flex-col md:flex-row md:items-center justify-between gap-4 border-b pb-5 relative z-10 ${isDarkMode ? 'border-white/10' : 'border-slate-200'}`}>
        <div className="flex items-center gap-3">
          <button
            onClick={() => {
              soundManager.playClickUI();
              onClose();
            }}
            className={`p-2.5 rounded-xl border transition active:scale-95 ${isDarkMode ? 'bg-white/5 hover:bg-white/10 border-white/10 text-slate-300 hover:text-white' : 'bg-white hover:bg-slate-100 border-slate-300 text-slate-700 shadow-sm'}`}
            title="Quay lại"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h2 className={`text-xl md:text-2xl font-black italic tracking-wide flex items-center gap-2 ${isDarkMode ? 'text-white' : 'text-slate-800'}`}>
              <Sliders className="w-5 h-5 text-pink-500" />
              <span>THIẾT LẬP KHO CÂU HỎI</span>
            </h2>
            <p className={`text-xs font-medium ${isDarkMode ? 'text-indigo-200/70' : 'text-slate-500'}`}>Bạn có thể tự thêm câu tiếng Anh của riêng mình để bay lượn và học tập!</p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap self-start md:self-auto">
          <button
            onClick={() => {
              soundManager.playClickUI();
              setShowJsonPanel(!showJsonPanel);
            }}
            className={`flex items-center gap-2 px-4 py-2 border rounded-xl transition font-black text-xs uppercase tracking-wider ${
              showJsonPanel
                ? 'bg-pink-600 border-pink-500 text-white shadow-[0_0_15px_rgba(219,39,119,0.4)]'
                : isDarkMode 
                  ? 'bg-slate-900/80 hover:bg-slate-800 border-slate-700 hover:border-slate-600 text-pink-400 hover:text-pink-300'
                  : 'bg-white hover:bg-slate-50 border-slate-300 text-pink-600 shadow-sm'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Nhập / Xuất JSON</span>
          </button>

          <button
            onClick={handleResetToDefault}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl transition font-black text-xs uppercase tracking-wider border ${
              isDarkMode 
                ? 'bg-slate-900/80 hover:bg-slate-800 border-slate-700 hover:border-yellow-500 text-yellow-400 hover:text-yellow-300'
                : 'bg-white hover:bg-yellow-50/50 border-slate-300 text-yellow-600 shadow-sm'
            }`}
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Khôi phục gốc</span>
          </button>
        </div>
      </div>

      {/* JSON Import/Export Panel */}
      {showJsonPanel && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          exit={{ opacity: 0, height: 0 }}
          className={`border rounded-2xl p-5 relative z-10 flex flex-col gap-4 overflow-hidden ${isDarkMode ? 'bg-slate-950/60 border-white/10' : 'bg-slate-50 border-slate-200 shadow-inner'}`}
        >
          <div className={`flex items-center justify-between border-b pb-2 ${isDarkMode ? 'border-white/5' : 'border-slate-200'}`}>
            <h3 className={`text-sm font-black tracking-wider uppercase flex items-center gap-1.5 ${isDarkMode ? 'text-pink-400' : 'text-pink-600'}`}>
              <FileText className="w-4 h-4" />
              <span>GIAO DIỆN NHẬP / XUẤT CÂU HỎI (JSON)</span>
            </h3>
            <button
              type="button"
              onClick={() => {
                soundManager.playClickUI();
                setShowJsonPanel(false);
              }}
              className="p-1 text-slate-400 hover:text-rose-500 transition"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid md:grid-cols-2 gap-5">
            {/* Export Section */}
            <div className={`flex flex-col gap-3 p-4 rounded-xl border ${isDarkMode ? 'bg-white/5 border-white/5' : 'bg-white border-slate-200 shadow-sm'}`}>
              <h4 className={`text-xs font-black tracking-wider uppercase flex items-center gap-1 ${isDarkMode ? 'text-white' : 'text-slate-800'}`}>
                <Download className="w-3.5 h-3.5 text-green-500" />
                <span>Xuất dữ liệu</span>
              </h4>
              <p className={`text-[11px] ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                Tải về hoặc sao chép toàn bộ kho câu hỏi hiện tại dưới dạng văn bản cấu trúc JSON để lưu trữ hoặc chia sẻ với bạn bè.
              </p>
              
              <div className="flex flex-col gap-2 mt-auto pt-2">
                <button
                  type="button"
                  onClick={handleExportDownload}
                  className="w-full py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg transition text-xs font-black uppercase tracking-wider flex items-center justify-center gap-1.5 shadow-md active:translate-y-0.5"
                >
                  <Download className="w-4 h-4" />
                  <span>Tải tệp JSON (.json)</span>
                </button>
                
                <button
                  type="button"
                  onClick={handleExportCopy}
                  className={`w-full py-2 rounded-lg transition text-xs font-black uppercase tracking-wider flex items-center justify-center gap-1.5 active:translate-y-0.5 border ${isDarkMode ? 'bg-slate-900 hover:bg-slate-800 border-slate-700 hover:border-slate-600 text-slate-300 hover:text-white' : 'bg-white hover:bg-slate-100 border-slate-300 text-slate-700 shadow-sm'}`}
                >
                  {isCopied ? <Check className="w-4 h-4 text-emerald-500" /> : <Copy className="w-4 h-4 text-indigo-500" />}
                  <span>{isCopied ? 'Đã sao chép!' : 'Sao chép văn bản JSON'}</span>
                </button>
              </div>
            </div>

            {/* Import Section */}
            <div className={`flex flex-col gap-3 p-4 rounded-xl border ${isDarkMode ? 'bg-white/5 border-white/5' : 'bg-white border-slate-200 shadow-sm'}`}>
              <h4 className={`text-xs font-black tracking-wider uppercase flex items-center gap-1 ${isDarkMode ? 'text-white' : 'text-slate-800'}`}>
                <Upload className="w-3.5 h-3.5 text-blue-500" />
                <span>Nhập dữ liệu</span>
              </h4>
              
              {/* Choose files or paste JSON text */}
              <div className="flex flex-col gap-2">
                <label className={`text-[10px] flex items-center justify-between cursor-pointer p-2.5 rounded-lg transition border ${isDarkMode ? 'bg-slate-950/40 hover:bg-slate-950/60 border-white/10 hover:border-white/20 text-slate-400' : 'bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-600 shadow-inner'}`}>
                  <span className="font-bold flex items-center gap-1">
                    <Upload className="w-3 h-3 text-pink-500" />
                    <span>Chọn tệp JSON...</span>
                  </span>
                  <span className="text-[9px] text-indigo-500 font-mono">Tải lên từ máy</span>
                  <input
                    type="file"
                    accept=".json"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                </label>

                <textarea
                  value={jsonPasteArea}
                  onChange={(e) => setJsonPasteArea(e.target.value)}
                  placeholder='Dán đoạn văn bản JSON tại đây... Ví dụ: [{"english": "Hello", "vietnamese": "Xin chào", "difficulty": "easy"}]'
                  className={`w-full rounded-lg p-2 font-mono text-[10px] h-20 outline-none resize-none transition border ${isDarkMode ? 'bg-slate-950/80 border-white/10 focus:border-pink-500 text-white' : 'bg-white border-slate-200 focus:border-pink-500 text-slate-800 shadow-inner'}`}
                />
              </div>

              <div className="grid grid-cols-2 gap-2 mt-auto pt-2">
                <button
                  type="button"
                  onClick={() => handleImportProcess(false)}
                  className="py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg transition text-xs font-black uppercase tracking-wider flex items-center justify-center gap-1 active:translate-y-0.5"
                  title="Thêm các câu mới vào đầu danh sách hiện tại"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Nhập Thêm</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleImportProcess(true)}
                  className="py-2 bg-rose-600 hover:bg-rose-500 text-white rounded-lg transition text-xs font-black uppercase tracking-wider flex items-center justify-center gap-1 active:translate-y-0.5"
                  title="Thay thế hoàn toàn danh sách hiện tại bằng dữ liệu mới"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Ghi Đè</span>
                </button>
              </div>
            </div>
          </div>

          <div className="bg-blue-500/10 border border-blue-500/20 rounded-xl p-3 flex items-start gap-2 text-[10px] text-blue-600">
            <AlertCircle className="w-4 h-4 text-blue-500 shrink-0 mt-0.5" />
            <div>
              <p className="font-black uppercase tracking-wider mb-0.5 text-blue-500">Lưu ý về định dạng JSON:</p>
              <p className={`${isDarkMode ? 'text-indigo-200' : 'text-slate-600'}`}>Mỗi câu trong danh sách JSON cần có các trường: <code className="bg-black/10 px-1 py-0.5 rounded font-mono font-bold text-pink-500">"english"</code> (chuỗi, từ 2 từ trở lên), <code className="bg-black/10 px-1 py-0.5 rounded font-mono font-bold text-pink-500">"vietnamese"</code> (chuỗi) và tùy chọn <code className="bg-black/10 px-1 py-0.5 rounded font-mono font-bold text-pink-500">"difficulty"</code> (nhận giá trị: "easy", "medium", "hard") hoặc <code className="bg-black/10 px-1 py-0.5 rounded font-mono font-bold text-pink-500">"hint"</code> (gợi ý học tập).</p>
            </div>
          </div>
        </motion.div>
      )}

      {/* Notifications */}
      {successMsg && (
        <div className="bg-emerald-500/20 border border-emerald-500/40 text-emerald-600 px-4 py-3 rounded-2xl flex items-center gap-2 text-sm font-semibold animate-fadeIn relative z-10">
          <Check className="w-4 h-4 text-emerald-500 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {errorMsg && (
        <div className="bg-rose-500/20 border border-rose-500/40 text-rose-500 px-4 py-3 rounded-2xl flex items-center gap-2 text-sm font-semibold animate-fadeIn relative z-10">
          <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      <div className="grid md:grid-cols-12 gap-6 items-start relative z-10">
        
        {/* Left Column: Form to Add/Edit */}
        <div className="md:col-span-5 flex flex-col gap-4" id="sentence-form">
          <div className={`border rounded-2xl p-5 shadow-inner ${isDarkMode ? 'bg-slate-950/40 border-white/10' : 'bg-slate-50 border-slate-200'}`}>
            <h3 className={`text-base font-black tracking-wider mb-4 uppercase flex items-center gap-2 border-b pb-2 ${isDarkMode ? 'text-white border-white/5' : 'text-slate-800 border-slate-200'}`}>
              <Sparkles className="w-4 h-4 text-pink-500" />
              <span>{isEditing ? 'SỬA CÂU HỎI' : 'THÊM CÂU MỚI'}</span>
            </h3>

            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              
              {/* English Input */}
              <div className="flex flex-col gap-1.5">
                <label className={`text-xs font-black tracking-wider uppercase ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>Câu Tiếng Anh</label>
                <textarea
                  value={english}
                  onChange={(e) => setEnglish(e.target.value)}
                  placeholder="E.g. I learn English every day."
                  className={`border focus:ring-1 focus:ring-pink-500 rounded-xl px-4 py-3 text-sm outline-none transition-all resize-none h-20 font-bold ${isDarkMode ? 'bg-indigo-950/80 border-white/10 focus:border-pink-500 text-white placeholder-white/20' : 'bg-white border-slate-200 focus:border-pink-500 text-slate-800 placeholder-slate-400 shadow-sm'}`}
                  maxLength={150}
                  required
                />
              </div>

              {/* Vietnamese Input */}
              <div className="flex flex-col gap-1.5">
                <label className={`text-xs font-black tracking-wider uppercase ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>Nghĩa Tiếng Việt</label>
                <input
                  type="text"
                  value={vietnamese}
                  onChange={(e) => setVietnamese(e.target.value)}
                  placeholder="E.g. Tôi học tiếng Anh mỗi ngày."
                  className={`border focus:ring-1 focus:ring-pink-500 rounded-xl px-4 py-2.5 text-sm outline-none transition-all font-semibold ${isDarkMode ? 'bg-indigo-950/80 border-white/10 focus:border-pink-500 text-white placeholder-white/20' : 'bg-white border-slate-200 focus:border-pink-500 text-slate-800 placeholder-slate-400 shadow-sm'}`}
                  maxLength={150}
                  required
                />
              </div>

              {/* Difficulty Selection */}
              <div className="flex flex-col gap-1.5">
                <label className={`text-xs font-black tracking-wider uppercase ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>Độ Khó</label>
                <div className="grid grid-cols-3 gap-2">
                  {(['easy', 'medium', 'hard'] as const).map((diff) => {
                    const isSelected = difficulty === diff;
                    return (
                      <button
                        key={diff}
                        type="button"
                        onClick={() => {
                          soundManager.playClickUI();
                          setDifficulty(diff);
                        }}
                        className={`py-2 text-xs font-black rounded-xl border transition-all ${
                          isSelected
                            ? diff === 'easy'
                              ? 'bg-green-500/30 border-green-400 text-green-600 font-bold'
                              : diff === 'medium'
                              ? 'bg-amber-500/30 border-amber-400 text-amber-600 font-bold'
                              : 'bg-pink-500/30 border-pink-400 text-pink-600 font-bold'
                            : isDarkMode ? 'bg-white/5 border-white/10 text-slate-400 hover:bg-white/10' : 'bg-white border-slate-200 text-slate-500 hover:bg-slate-100 shadow-sm'
                        }`}
                      >
                        {diff === 'easy' ? 'DỄ' : diff === 'medium' ? 'VỪA' : 'KHÓ'}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Hint Input */}
              <div className="flex flex-col gap-1.5">
                <label className={`text-xs font-black tracking-wider uppercase flex items-center gap-1 ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                  <span>Gợi Ý Học Tập</span>
                  <span className="text-[10px] text-slate-500">(Không bắt buộc)</span>
                </label>
                <input
                  type="text"
                  value={hint}
                  onChange={(e) => setHint(e.target.value)}
                  placeholder="Mẹo nhỏ để giúp xếp câu..."
                  className={`border focus:ring-1 focus:ring-pink-500 rounded-xl px-4 py-2.5 text-sm outline-none transition-all font-medium ${isDarkMode ? 'bg-indigo-950/80 border-white/10 focus:border-pink-500 text-white placeholder-white/20' : 'bg-white border-slate-200 focus:border-pink-500 text-slate-800 placeholder-slate-400 shadow-sm'}`}
                  maxLength={150}
                />
              </div>

              {/* Action Buttons */}
              <div className="flex gap-2.5 pt-2">
                {isEditing && (
                  <button
                    type="button"
                    onClick={() => {
                      soundManager.playClickUI();
                      resetForm();
                    }}
                    className={`flex-1 py-2.5 rounded-xl transition text-xs font-black uppercase tracking-wider border ${isDarkMode ? 'bg-white/5 hover:bg-white/10 border-white/10 text-slate-300 hover:text-white' : 'bg-white hover:bg-slate-100 border-slate-300 text-slate-600 shadow-sm'}`}
                  >
                    Hủy sửa
                  </button>
                )}
                <button
                  type="submit"
                  className="flex-1 py-2.5 bg-gradient-to-r from-pink-500 to-purple-600 rounded-xl text-white font-black text-xs uppercase tracking-wider shadow-lg border-b-4 border-purple-800 active:translate-y-0.5 active:border-b-0 transition-all flex items-center justify-center gap-1.5"
                >
                  <Save className="w-4 h-4" />
                  <span>{isEditing ? 'Lưu cập nhật' : 'Thêm câu mới'}</span>
                </button>
              </div>

            </form>
          </div>
        </div>

        {/* Right Column: List and Filters */}
        <div className="md:col-span-7 flex flex-col gap-4">
          
          {/* Filters and Search Bar */}
          <div className={`border p-4 rounded-2xl flex flex-col gap-3 ${isDarkMode ? 'bg-slate-950/20 border-white/10' : 'bg-slate-50 border-slate-200 shadow-sm'}`}>
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Tìm kiếm câu tiếng Anh hoặc nghĩa..."
                className={`w-full border focus:ring-1 focus:ring-pink-500 rounded-xl pl-10 pr-4 py-2.5 text-xs outline-none transition-all font-medium ${isDarkMode ? 'bg-indigo-950/80 border-white/10 focus:border-pink-500 text-white placeholder-white/20' : 'bg-white border-slate-200 focus:border-pink-500 text-slate-800 placeholder-slate-400 shadow-sm'}`}
              />
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[10px] font-black tracking-widest text-slate-500 uppercase flex items-center gap-1 shrink-0">
                Lọc:
              </span>
              <div className="flex items-center gap-1.5 flex-wrap">
                {(['all', 'easy', 'medium', 'hard'] as const).map((opt) => (
                  <button
                    key={opt}
                    onClick={() => {
                      soundManager.playClickUI();
                      setFilterDifficulty(opt);
                    }}
                    className={`px-3 py-1 text-[11px] font-black rounded-lg transition-all ${
                      filterDifficulty === opt
                        ? 'bg-pink-600 text-white shadow-sm'
                        : isDarkMode ? 'bg-white/5 border border-white/10 text-slate-400 hover:bg-white/10' : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100 shadow-sm'
                    }`}
                  >
                    {opt === 'all' ? 'TẤT CẢ' : opt === 'easy' ? 'DỄ' : opt === 'medium' ? 'VỪA' : 'KHÓ'}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* List of Sentences */}
          <div className="flex flex-col gap-3 max-h-[440px] overflow-y-auto pr-2 custom-scrollbar">
            {filteredSentences.length === 0 ? (
              <div className={`text-center py-12 border rounded-2xl flex flex-col items-center gap-2 ${isDarkMode ? 'bg-slate-950/20 border-white/5' : 'bg-slate-50 border-slate-200 shadow-sm'}`}>
                <HelpCircle className="w-10 h-10 text-slate-400 animate-pulse" />
                <span className="text-sm font-semibold text-slate-500">Không tìm thấy câu phù hợp!</span>
                <span className="text-xs text-slate-400">Hãy thêm câu mới hoặc đổi bộ lọc.</span>
              </div>
            ) : (
              filteredSentences.map((s, index) => (
                <div
                  key={s.id}
                  className={`border p-4 rounded-xl flex items-start justify-between gap-4 transition-all duration-200 ${isDarkMode ? 'bg-slate-950/30 hover:bg-slate-950/50 border-white/5 hover:border-white/15' : 'bg-white hover:bg-slate-50/60 border-slate-200/60 hover:border-slate-300 shadow-sm'}`}
                >
                  <div className="flex-1 flex flex-col gap-1.5">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-bold text-slate-400 font-mono">
                        #{index + 1}
                      </span>
                      {getDifficultyBadge(s.difficulty)}
                      {s.id.startsWith('custom-') && (
                        <span className="px-1.5 py-0.5 text-[9px] font-black bg-pink-500/10 border border-pink-500/20 text-pink-600 rounded uppercase">Tự tạo</span>
                      )}
                    </div>
                    <p className={`text-sm md:text-base font-black italic tracking-wide leading-snug ${isDarkMode ? 'text-white' : 'text-slate-800'}`}>
                      "{s.english}"
                    </p>
                    <p className={`text-xs font-medium ${isDarkMode ? 'text-indigo-200' : 'text-slate-600'}`}>
                      {s.vietnamese}
                    </p>
                    {s.hint && (
                      <p className={`text-[11px] font-medium flex items-center gap-1 italic mt-1 px-2 py-1 rounded-lg self-start ${isDarkMode ? 'text-slate-500 bg-slate-950/20' : 'text-slate-500 bg-slate-100'}`}>
                        <span className="font-bold text-amber-600">💡 Gợi ý:</span>
                        <span>{s.hint}</span>
                      </p>
                    )}
                  </div>

                  {/* Actions for individual item */}
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      onClick={() => handleEditClick(s)}
                      className={`p-2 rounded-lg transition active:scale-95 border ${isDarkMode ? 'bg-white/5 hover:bg-white/10 border-white/10 text-slate-300 hover:text-white' : 'bg-white hover:bg-slate-100 border-slate-300 text-slate-600 shadow-sm'}`}
                      title="Chỉnh sửa"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => handleDeleteClick(s.id)}
                      className="p-2 bg-rose-500/10 hover:bg-rose-500 border border-rose-500/20 hover:border-rose-400 text-rose-500 hover:text-white rounded-lg transition active:scale-95 shadow-sm"
                      title="Xóa câu"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

      </div>
    </div>
  );
}
