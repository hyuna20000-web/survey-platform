'use client';

import React, { useState, useRef, useEffect } from 'react';
import { DragDropContext, Droppable, Draggable, DropResult } from '@hello-pangea/dnd';
import { GripVertical, Plus, Image as ImageIcon, Settings2, Trash2, X, Save, Palette, Home, Trophy, Menu, Smartphone } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

type QuestionType = 'TEXT' | 'SINGLE_CHOICE' | 'MULTIPLE_CHOICE';

interface Option {
  id: string;
  text: string;
  weight?: number;
  themeFontColor?: string;
  isBold?: boolean;
}

interface Logic {
  optionId: string;
  targetQuestionId: string;
  textMatch?: string;
}

interface Question {
  id: string;
  type: QuestionType;
  title: string;
  description: string;
  isRequired: boolean;
  options?: Option[];
  imageUrl?: string | null;
  logicSettings?: Logic[];
  themeFontFamily?: string;
  themeFontSize?: string;
  isBold?: boolean;
  themeFontColor?: string;
  themeBgColor?: string;
  themeBgImageUrl?: string;
  themeMusicUrl?: string;
}

export default function BuilderPage() {
  const router = useRouter();
  const [surveyId, setSurveyId] = useState<string | null>(null);
  const [surveyTitle, setSurveyTitle] = useState('제목 없는 설문지');
  const [surveyDesc, setSurveyDesc] = useState('');
  
  // 테마 설정
  const [themeFontFamily, setThemeFontFamily] = useState('sans-serif');
  const [themeFontColor, setThemeFontColor] = useState('#000000');
  const [themeBgColor, setThemeBgColor] = useState('#f9fafb');
  const [themeBgImageUrl, setThemeBgImageUrl] = useState<string | null>(null);
  const [themeMusicUrl, setThemeMusicUrl] = useState<string | null>(null);

  interface ResultRule {
    id: string;
    minScore: number;
    maxScore: number;
    title: string;
    description: string;
    imageUrl?: string;
  }
  const [resultRules, setResultRules] = useState<ResultRule[]>([]);
  const [activeResultModal, setActiveResultModal] = useState(false);

  const [questions, setQuestions] = useState<Question[]>([
    {
      id: 'q1',
      type: 'SINGLE_CHOICE',
      title: '첫 번째 설문 문항입니다.',
      description: '',
      isRequired: true,
      options: [{ id: 'o1', text: '옵션 1' }, { id: 'o2', text: '옵션 2' }],
      imageUrl: null,
      logicSettings: [],
    },
  ]);

  const [isLoading, setIsLoading] = useState(true);
  const [activeLogicModal, setActiveLogicModal] = useState<string | null>(null);
  const [activeThemeModal, setActiveThemeModal] = useState<string | null>(null);
  const fileInputRefs = useRef<{ [key: string]: HTMLInputElement | null }>({});

  const [previewMode, setPreviewMode] = useState(false);
  const [currentPreviewIndex, setCurrentPreviewIndex] = useState(-1); // -1 means cover page
  const [previewAnswers, setPreviewAnswers] = useState<{[key: string]: any}>({});
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  // Auto-save logic
  const [isAutoSaving, setIsAutoSaving] = useState(false);
  const [lastSavedTime, setLastSavedTime] = useState<Date | null>(null);
  const isInitialLoad = useRef(true);

  useEffect(() => {
    const searchParams = new URLSearchParams(window.location.search);
    const id = searchParams.get('id');
    if (id) {
      setSurveyId(id);
      fetch(`/api/surveys/${id}`)
        .then(res => res.json())
        .then(data => {
          if (data && !data.error) {
            setSurveyTitle(data.title || '제목 없는 설문지');
            setSurveyDesc(data.description || '');
            setThemeFontFamily(data.themeFontFamily || 'sans-serif');
            setThemeFontColor(data.themeFontColor || '#000000');
            setThemeBgColor(data.themeBgColor || '#f9fafb');
            setThemeBgImageUrl(data.themeBgImageUrl || null);
            setThemeMusicUrl(data.themeMusicUrl || null);
            if (data.resultRules) {
              setResultRules(typeof data.resultRules === 'string' ? JSON.parse(data.resultRules) : data.resultRules);
            }
            if (data.questions && data.questions.length > 0) {
              setQuestions(data.questions.map((q: any) => ({
                ...q,
                id: String(q.id),
                logicSettings: q.logicJson || [],
                options: q.options?.map((o: any) => ({ 
                  id: String(o.id), 
                  text: o.text, 
                  weight: o.weight || 0,
                  themeFontColor: o.themeFontColor,
                  isBold: o.isBold || false
                })) || []
              })));
            }
          }
          setIsLoading(false);
        })
        .catch(() => setIsLoading(false));
    } else {
      setIsLoading(false);
    }
  }, []);

  const onDragEnd = (result: DropResult) => {
    if (!result.destination) return;
    const items = Array.from(questions);
    const [reorderedItem] = items.splice(result.source.index, 1);
    items.splice(result.destination.index, 0, reorderedItem);
    setQuestions(items);
  };

  const addQuestion = () => {
    const newId = `q${Date.now()}`;
    setQuestions([
      ...questions,
      { id: newId, type: 'TEXT', title: '새로운 문항', description: '', isRequired: false, options: [{ id: `o${Date.now()}`, text: '옵션 1' }], logicSettings: [] },
    ]);
  };

  const removeQuestion = (id: string) => {
    setQuestions(questions.filter(q => q.id !== id));
  };

  const updateQuestion = (id: string, updates: Partial<Question>) => {
    setQuestions(questions.map(q => q.id === id ? { ...q, ...updates } : q));
  };

  const addOption = (questionId: string) => {
    setQuestions(questions.map(q => {
      if (q.id === questionId) {
        const newOptions = [...(q.options || []), { id: `o${Date.now()}`, text: `옵션 ${(q.options?.length || 0) + 1}`, weight: 0 }];
        return { ...q, options: newOptions };
      }
      return q;
    }));
  };

  const updateOption = (questionId: string, optionId: string, updates: Partial<Option>) => {
    setQuestions(questions.map(q => {
      if (q.id === questionId) {
        return {
          ...q,
          options: q.options?.map(opt => opt.id === optionId ? { ...opt, ...updates } : opt)
        };
      }
      return q;
    }));
  };

  const removeOption = (questionId: string, optionId: string) => {
    setQuestions(questions.map(q => {
      if (q.id === questionId) {
        return {
          ...q,
          options: q.options?.filter(opt => opt.id !== optionId)
        };
      }
      return q;
    }));
  };

  const handleImageUpload = async (questionId: string, file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    try {
      const res = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      });
      const data = await res.json();
      if (data.url) {
        updateQuestion(questionId, { imageUrl: data.url });
      }
    } catch (e) {
      alert('이미지 업로드에 실패했습니다.');
    }
  };

  const handleThemeUpload = async (type: 'bg' | 'music', file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    try {
      const res = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      });
      const data = await res.json();
      if (data.url) {
        if (type === 'bg') setThemeBgImageUrl(data.url);
        if (type === 'music') setThemeMusicUrl(data.url);
      }
    } catch (e) {
      alert('업로드에 실패했습니다.');
    }
  };

  const saveSurvey = async () => {
    try {
      const url = surveyId ? `/api/surveys/${surveyId}` : '/api/surveys';
      const method = surveyId ? 'PUT' : 'POST';
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: surveyTitle,
          description: surveyDesc,
          themeFontFamily,
          themeFontColor,
          themeBgColor,
          themeBgImageUrl,
          themeMusicUrl,
          resultRules,
          questions
        })
      });
      if (res.ok) {
        alert(surveyId ? '설문조사가 성공적으로 수정되었습니다!' : '설문조사가 성공적으로 저장되었습니다!');
        if (!surveyId) {
          const data = await res.json();
          if (data.surveyId) {
            router.push(`/?refresh=true`);
          }
        }
      } else {
        alert('저장에 실패했습니다.');
      }
    } catch (e) {
      alert('서버 오류가 발생했습니다.');
    }
  };

  if (isLoading) {
    return <div className="flex h-screen items-center justify-center bg-gray-50">불러오는 중...</div>;
  }

  const PRESET_IMAGES = [
    // 차분한 / 자연 / 힐링
    { name: '푸른 숲', url: 'https://images.unsplash.com/photo-1441974231531-c6227db76b6e?auto=format&fit=crop&w=800&q=80' },
    { name: '아침 햇살', url: 'https://images.unsplash.com/photo-1472214103451-9374bd1c798e?auto=format&fit=crop&w=800&q=80' },
    { name: '바다 파도', url: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=800&q=80' },
    { name: '노을 지는 하늘', url: 'https://images.unsplash.com/photo-1495616811223-4d98c6e9c869?auto=format&fit=crop&w=800&q=80' },
    { name: '안개 낀 산', url: 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=800&q=80' },
    { name: '따뜻한 카페', url: 'https://images.unsplash.com/photo-1554118811-1e0d58224f24?auto=format&fit=crop&w=800&q=80' },
    { name: '봄꽃', url: 'https://images.unsplash.com/photo-1490750967868-88aa4486c946?auto=format&fit=crop&w=800&q=80' },
    { name: '조용한 들판', url: 'https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=800&q=80' },
    { name: '여름 바닷가', url: 'https://images.unsplash.com/photo-1499793983690-e29da59ef1c2?auto=format&fit=crop&w=800&q=80' },
    
    // 모던 / 도시 / 미니멀
    { name: '화이트 미니멀', url: 'https://images.unsplash.com/photo-1494438639946-1ebd1d20bf85?auto=format&fit=crop&w=800&q=80' },
    { name: '블랙 & 화이트', url: 'https://images.unsplash.com/photo-1481277542470-605612bd2d61?auto=format&fit=crop&w=800&q=80' },
    { name: '세련된 오피스', url: 'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=800&q=80' },
    { name: '화려한 도시 야경', url: 'https://images.unsplash.com/photo-1449844908441-8829872d2607?auto=format&fit=crop&w=800&q=80' },
    { name: '네온 시티', url: 'https://images.unsplash.com/photo-1555664424-778a1e5e1b48?auto=format&fit=crop&w=800&q=80' },
    { name: '파스텔 그라데이션', url: 'https://images.unsplash.com/photo-1579546929518-9e396f3cc809?auto=format&fit=crop&w=800&q=80' },
    { name: '홀로그램 추상', url: 'https://images.unsplash.com/photo-1557672172-298e090bd0f1?auto=format&fit=crop&w=800&q=80' },
    { name: '우주 은하수', url: 'https://images.unsplash.com/photo-1462331940025-496dfbfc7564?auto=format&fit=crop&w=800&q=80' },
    { name: '현대 건축물', url: 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=800&q=80' },
    { name: '기하학 패턴', url: 'https://images.unsplash.com/photo-1518640467707-6811f4a6ab73?auto=format&fit=crop&w=800&q=80' },
    
    // 강렬한 / 긴박한 / 어두운
    { name: '폭풍우 치는 바다', url: 'https://images.unsplash.com/photo-1505118380757-91f5f5632de0?auto=format&fit=crop&w=800&q=80' },
    { name: '어두운 동굴', url: 'https://images.unsplash.com/photo-1503792501406-2c40da09e1e2?auto=format&fit=crop&w=800&q=80' },
    { name: '미스테리 숲', url: 'https://images.unsplash.com/photo-1448375240586-882707db888b?auto=format&fit=crop&w=800&q=80' },
    { name: '적막한 우주', url: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=800&q=80' },
    { name: '사막의 모래바람', url: 'https://images.unsplash.com/photo-1509316785289-025f5b846b35?auto=format&fit=crop&w=800&q=80' },
    { name: '핏빛 하늘', url: 'https://images.unsplash.com/photo-1502481851512-e9e2529bfbf9?auto=format&fit=crop&w=800&q=80' },
    { name: '폐허가 된 도시', url: 'https://images.unsplash.com/photo-1518002171953-a080ee817e1f?auto=format&fit=crop&w=800&q=80' },
    { name: '깊은 밤하늘', url: 'https://images.unsplash.com/photo-1465146344425-f00d5f5c8f07?auto=format&fit=crop&w=800&q=80' }
  ];

  const PRESET_MUSIC = [
    // 릴렉싱 / 차분한 (1~10)
    { name: '1. 잔잔한 피아노', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3' },
    { name: '2. 명상과 힐링', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3' },
    { name: '3. 따뜻한 어쿠스틱', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3' },
    { name: '4. 부드러운 재즈', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-4.mp3' },
    { name: '5. 조용한 새벽', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-5.mp3' },
    { name: '6. 로파이 힙합', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-6.mp3' },
    { name: '7. 밤바다 파도 소리', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-7.mp3' },
    { name: '8. 몽환적인 앰비언트', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-8.mp3' },
    { name: '9. 카페 배경음악', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-9.mp3' },
    { name: '10. 평화로운 일상', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-10.mp3' },
    
    // 밝은 / 팝 / 희망찬 (11~20)
    { name: '11. 기분 좋은 아침', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-11.mp3' },
    { name: '12. 상쾌한 발걸음', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-12.mp3' },
    { name: '13. 경쾌한 비트', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-13.mp3' },
    { name: '14. 신나는 팝', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-14.mp3' },
    { name: '15. 희망찬 오케스트라', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-15.mp3' },
    { name: '16. 도전과 열정', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-16.mp3' },
    { name: '17. 즐거운 파티', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3' },
    { name: '18. 그루비 펑크', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3' },
    { name: '19. 에너제틱 록', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3' },
    { name: '20. 축제의 시작', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-4.mp3' },
    
    // 긴박한 / 어두운 / 시네마틱 (21~30)
    { name: '21. 미스테리 스릴러', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-5.mp3' },
    { name: '22. 추격전 비트', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-6.mp3' },
    { name: '23. 다가오는 위기', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-7.mp3' },
    { name: '24. 어두운 지하실', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-8.mp3' },
    { name: '25. 긴장감 넘치는 초읽기', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-9.mp3' },
    { name: '26. 웅장한 전쟁', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-10.mp3' },
    { name: '27. 심장 박동', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-11.mp3' },
    { name: '28. 탈출 불가', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-12.mp3' },
    { name: '29. 충격적인 반전', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-13.mp3' },
    { name: '30. 다크 일렉트로닉', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-14.mp3' }
  ];

  const startPreview = () => {
    setPreviewMode(true);
    setCurrentPreviewIndex(0);
    setPreviewAnswers({});
  };

  const handlePreviewNext = () => {
    const currentQ = questions[currentPreviewIndex];
    const answer = previewAnswers[currentQ.id];

    if (currentQ.isRequired && !answer) {
      alert('필수 문항입니다. 답변을 입력해주세요.');
      return;
    }
    
    // 로직 확인
    if (currentQ.logicSettings && currentQ.logicSettings.length > 0 && answer) {
      let logic;
      if (currentQ.type === 'TEXT') {
        const matchLogic = currentQ.logicSettings.find(l => l.optionId === 'TEXT' && l.textMatch && answer.toString().includes(l.textMatch));
        if (matchLogic) {
          logic = matchLogic;
        } else {
          // 일치하지 않으면 TEXT_ELSE 로직 확인
          logic = currentQ.logicSettings.find(l => l.optionId === 'TEXT_ELSE');
        }
      } else {
        logic = currentQ.logicSettings.find(l => l.optionId === answer);
      }
      
      if (logic && logic.targetQuestionId) {
        if (logic.targetQuestionId === 'END_SURVEY') {
          alert('설문이 종료되었습니다. (제출 완료 화면)');
          setPreviewMode(false);
          return;
        }
        const targetIndex = questions.findIndex(q => q.id === logic.targetQuestionId);
        if (targetIndex !== -1) {
          setCurrentPreviewIndex(targetIndex);
          return;
        }
      }
    }
    
    if (currentPreviewIndex < questions.length - 1) {
      setCurrentPreviewIndex(currentPreviewIndex + 1);
    } else {
      alert('설문이 완료되었습니다!');
      setPreviewMode(false);
    }
  };

  const getFontFamilyStyle = (family: string) => {
    switch(family) {
      case 'sans-serif': return "'Noto Sans KR', sans-serif";
      case 'serif': return "'Noto Serif KR', serif";
      case 'cursive': return "'Nanum Pen Script', cursive";
      case 'dohyeon': return "'Do Hyeon', sans-serif";
      default: return "'Noto Sans KR', sans-serif";
    }
  };

  const renderMobilePreview = () => {
    const currentQ = questions[currentPreviewIndex];
    if (!currentQ) return null;

    const isAnswered = previewAnswers[currentQ.id] !== undefined && 
      (Array.isArray(previewAnswers[currentQ.id]) ? previewAnswers[currentQ.id].length > 0 : String(previewAnswers[currentQ.id]).trim() !== '');
    const canProceed = !currentQ.isRequired || isAnswered;

    const currentFontFamily = currentQ?.themeFontFamily || themeFontFamily || 'sans-serif';
    const currentFontColor = currentQ?.themeFontColor || themeFontColor || '#111827';
    const currentBgColor = currentQ?.themeBgColor || themeBgColor || '#ffffff';
    const currentBgImageUrl = currentQ?.themeBgImageUrl || themeBgImageUrl;
    const currentMusicUrl = currentQ?.themeMusicUrl || themeMusicUrl;

    const itemThemeStyles = {
      backgroundColor: currentBgColor,
      backgroundImage: currentBgImageUrl ? `url('${currentBgImageUrl}')` : 'none',
      backgroundSize: 'cover',
      backgroundPosition: 'center',
      color: currentFontColor,
      transition: 'background-color 0.5s, background-image 0.5s',
      fontFamily: getFontFamilyStyle(currentFontFamily),
    };

    return (
      <div className="w-[340px] h-[720px] bg-white rounded-[2.5rem] border-8 border-gray-900 shadow-2xl relative overflow-hidden flex flex-col shrink-0" style={itemThemeStyles}>
        <div className="absolute top-0 left-1/2 -translate-x-1/2 h-6 w-32 bg-gray-900 rounded-b-2xl z-50"></div>
        {currentMusicUrl && <audio src={currentMusicUrl} autoPlay loop className="hidden" />}

        <div className="flex-1 overflow-y-auto p-4 pt-10 pb-20 custom-scrollbar relative z-10 flex flex-col h-full bg-white/60 backdrop-blur-[2px]">
          <div className="mb-6 border-b border-gray-200/50 pb-4 text-center">
            <h2 className="text-xl font-bold mb-1" style={{ color: currentFontColor || 'inherit' }}>{surveyTitle}</h2>
            <p className="text-xs opacity-80" style={{ color: currentFontColor || 'inherit' }}>{surveyDesc}</p>
          </div>
          
          <div className="flex-1 flex flex-col">
            <div className="flex items-center gap-2 mb-3">
              <span className="font-bold text-sm" style={{ color: currentFontColor || '#2563eb' }}>{currentPreviewIndex + 1} <span className="opacity-50 font-normal">/ {questions.length}</span></span>
              {currentQ.isRequired && <span className="bg-red-50 text-red-600 text-[10px] px-1.5 py-0.5 rounded font-semibold">필수</span>}
            </div>
            <h3 className={`mb-3 ${currentQ.themeFontSize || 'text-base'}`} style={{ color: currentFontColor || 'inherit', fontWeight: currentQ.isBold ? '900' : '500' }}>{currentQ.title}</h3>
            {currentQ.description && <p className="text-xs opacity-80 mb-3" style={{ color: currentFontColor || 'inherit' }}>{currentQ.description}</p>}
            
            {currentQ.imageUrl && <img src={currentQ.imageUrl} alt="img" className="mb-3 max-h-40 object-contain rounded-lg shadow-sm" />}
            
            {currentQ.type === 'TEXT' && (
              <textarea 
                className="w-full border-b-2 focus:outline-none bg-transparent transition-colors p-2 text-sm resize-none placeholder-opacity-50" 
                placeholder="답변을 입력하세요" 
                rows={2}
                style={{ borderColor: 'rgba(0,0,0,0.2)', color: currentFontColor || 'inherit' }}
                value={previewAnswers[currentQ.id] || ''}
                onChange={(e) => setPreviewAnswers({ ...previewAnswers, [currentQ.id]: e.target.value })}
              />
            )}
            
            {(currentQ.type === 'SINGLE_CHOICE' || currentQ.type === 'MULTIPLE_CHOICE') && (
              <div className="space-y-2">
                {currentQ.options?.map((opt, idx) => {
                  const isSelected = currentQ.type === 'MULTIPLE_CHOICE'
                    ? ((previewAnswers[currentQ.id] as any[]) || []).includes(opt.id)
                    : previewAnswers[currentQ.id] === opt.id;
                  const alphaLabel = String.fromCharCode(65 + idx); 
                  return (
                    <label key={opt.id} 
                      className={`
                        group flex items-center p-3 rounded-xl border-2 cursor-pointer transition-all duration-200 bg-white/80 backdrop-blur-sm text-sm
                        ${isSelected ? 'shadow-sm' : 'border-transparent hover:bg-white/90'}
                      `}
                      style={isSelected ? { borderColor: currentFontColor || '#2563eb' } : {}}
                    >
                      <input 
                        type={currentQ.type === 'SINGLE_CHOICE' ? 'radio' : 'checkbox'} 
                        name={`q-${currentQ.id}`} 
                        className="hidden"
                        checked={isSelected}
                        onChange={() => {
                          if (currentQ.type === 'MULTIPLE_CHOICE') {
                            const currentAns = (previewAnswers[currentQ.id] as any[]) || [];
                            if (currentAns.includes(opt.id)) {
                              setPreviewAnswers({ ...previewAnswers, [currentQ.id]: currentAns.filter(id => id !== opt.id) });
                            } else {
                              setPreviewAnswers({ ...previewAnswers, [currentQ.id]: [...currentAns, opt.id] });
                            }
                          } else {
                            setPreviewAnswers({ ...previewAnswers, [currentQ.id]: opt.id });
                          }
                        }}
                      />
                      <div 
                        className={`flex items-center justify-center w-6 h-6 rounded-md mr-3 font-bold text-xs transition-colors shrink-0`}
                        style={isSelected ? { backgroundColor: currentFontColor || '#2563eb', color: '#fff' } : { backgroundColor: 'rgba(0,0,0,0.1)', color: 'inherit' }}
                      >
                        {alphaLabel}
                      </div>
                      <span className={`flex-1 leading-snug ${isSelected ? 'font-semibold' : ''}`} style={{ color: opt.themeFontColor || currentFontColor || 'inherit', fontWeight: opt.isBold ? 'bold' : (isSelected ? '600' : 'normal') }}>{opt.text}</span>
                    </label>
                  );
                })}
              </div>
            )}
          </div>
        </div>
        
        <div className="absolute bottom-0 left-0 w-full bg-white/80 backdrop-blur-[2px] border-t border-gray-100 p-3 flex justify-between items-center z-40">
          <button 
            onClick={() => setCurrentPreviewIndex(Math.max(0, currentPreviewIndex - 1))} 
            className={`px-3 py-2 text-xs font-medium rounded-lg transition-colors ${currentPreviewIndex === 0 ? 'opacity-0 pointer-events-none' : 'hover:bg-gray-100'}`}
            style={{ color: currentFontColor || 'inherit' }}
          >
            이전
          </button>
          <button 
            onClick={handlePreviewNext} 
            disabled={!canProceed}
            className="px-5 py-2 text-xs rounded-lg font-bold transition-all hover:-translate-y-0.5 active:translate-y-0 disabled:opacity-50 disabled:hover:translate-y-0 shadow-md"
            style={{ backgroundColor: currentFontColor || '#111827', color: currentBgColor || '#fff' }}
          >
            {currentPreviewIndex === questions.length - 1 ? '제출' : '다음'}
          </button>
        </div>
      </div>
    );
  };

  if (previewMode) {
    return (
      <div className="fixed inset-0 z-[100] bg-black/80 flex items-center justify-center p-4">
        <button onClick={() => setPreviewMode(false)} className="absolute top-6 right-6 text-white hover:text-gray-300 p-2 bg-white/10 rounded-full backdrop-blur-sm transition">
          <X size={24} />
        </button>
        {renderMobilePreview()}
      </div>
    );
  }


  return (
    <div className="flex flex-col lg:flex-row h-screen bg-gray-50 text-black overflow-hidden relative">
      {/* Mobile Top Bar */}
      <div className="lg:hidden flex items-center justify-between bg-white p-4 border-b border-gray-200 shadow-sm z-20">
        <div className="flex items-center gap-3">
          <Link href="/" className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition">
            <Home size={20} />
          </Link>
          <h2 className="text-xl font-bold">설문 빌더</h2>
          {isAutoSaving && <span className="text-xs text-blue-500 font-medium ml-2 animate-pulse">저장 중...</span>}
        </div>
        <button onClick={() => setIsSidebarOpen(!isSidebarOpen)} className="p-2 bg-gray-100 rounded-lg">
          {isSidebarOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>

      {/* Sidebar / Tools */}
      <div className={`${isSidebarOpen ? 'flex' : 'hidden'} md:flex w-full md:w-64 bg-white border-r border-gray-200 p-4 flex-col gap-4 shadow-sm z-30 overflow-y-auto custom-scrollbar absolute md:relative h-[calc(100vh-70px)] md:h-screen top-[70px] md:top-0 left-0 transition-transform`}>
        <div className="hidden md:flex items-center justify-between mb-2">
          <h2 className="text-xl font-bold">설문 빌더</h2>
          <Link href="/" className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition" title="설문 목록으로 이동">
            <Home size={20} />
          </Link>
        </div>
        <button onClick={() => { addQuestion(); setIsSidebarOpen(false); }} className="flex items-center justify-center gap-2 p-3 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 transition">
          <Plus size={20} />
          <span>새 문항 추가</span>
        </button>
        <button onClick={() => { startPreview(); setIsSidebarOpen(false); }} className="flex items-center justify-center gap-2 p-3 border border-purple-600 text-purple-600 font-medium rounded-lg hover:bg-purple-50 transition">
          <span>설문 미리보기</span>
        </button>
        <button onClick={() => { setActiveResultModal(true); setIsSidebarOpen(false); }} className="flex items-center justify-center gap-2 p-3 border border-orange-500 text-orange-600 font-medium rounded-lg hover:bg-orange-50 transition">
          <Trophy size={20} />
          <span>결과 랜딩 설정</span>
        </button>
        <button onClick={() => { saveSurvey(); setIsSidebarOpen(false); }} className="flex items-center justify-center gap-2 p-3 border border-blue-600 text-blue-600 font-medium rounded-lg hover:bg-blue-50 transition">
          <Save size={20} />
          <div className="flex flex-col items-start">
            <span>수동 저장</span>
            {lastSavedTime && <span className="text-[10px] opacity-70">최근 저장: {lastSavedTime.toLocaleTimeString()}</span>}
          </div>
        </button>

        <div className="h-px w-full bg-gray-200 my-2" />
        
        <h3 className="font-bold text-gray-700">전역 테마 설정</h3>
        <div className="flex flex-col gap-3">
          {/* <div>
            <label className="text-sm text-gray-600 block mb-1">기본 폰트 글꼴</label>
            <select className="w-full text-sm p-2 border rounded outline-none" value={themeFontFamily} onChange={e => setThemeFontFamily(e.target.value)}>
              <option value="sans-serif">기본 폰트 (고딕 계열)</option>
              <option value="serif">바탕체 (명조 계열)</option>
              <option value="monospace">고정폭 (코딩 스타일)</option>
              <option value="cursive">궁서체 (필기체)</option>
              <option value="system-ui">시스템 기본</option>
            </select>
          </div> */}
          <div>
            <label className="text-sm text-gray-600 block mb-1">폰트 색상</label>
            <input type="color" className="w-full h-10 rounded cursor-pointer" value={themeFontColor} onChange={e => setThemeFontColor(e.target.value)} />
          </div>
          <div>
            <label className="text-sm text-gray-600 block mb-1">배경 색상</label>
            <input type="color" className="w-full h-10 rounded cursor-pointer" value={themeBgColor} onChange={e => setThemeBgColor(e.target.value)} />
          </div>
          <div>
            <label className="text-sm text-gray-600 block mb-1">배경 이미지</label>
            <input type="file" accept="image/*" className="text-sm w-full mb-2" onChange={e => e.target.files?.[0] && handleThemeUpload('bg', e.target.files[0])} />
            <input 
              type="text" 
              placeholder="이미지 주소(URL) 직접 입력 (예: Pexels)" 
              className="text-sm w-full mb-2 p-1 border rounded"
              value={themeBgImageUrl?.startsWith('http') ? themeBgImageUrl : ''}
              onChange={e => setThemeBgImageUrl(e.target.value || null)}
            />
            <div className="text-xs text-gray-500 mb-1 flex justify-between items-center">
              <span>무료 이미지 갤러리:</span>
              <a href="https://www.pexels.com/ko-kr/" target="_blank" rel="noreferrer" className="text-blue-500 hover:underline">Pexels에서 찾기 ↗</a>
            </div>
            <div className="grid grid-cols-2 gap-2 max-h-40 overflow-y-auto custom-scrollbar p-1 border border-gray-200 rounded">
              {PRESET_IMAGES.map((img, i) => (
                <div 
                  key={i} 
                  onClick={() => setThemeBgImageUrl(img.url)}
                  className={`cursor-pointer rounded overflow-hidden border-2 h-16 relative transition-all ${themeBgImageUrl === img.url ? 'border-blue-500' : 'border-transparent hover:border-gray-300'}`}
                >
                  <img src={img.url} className="w-full h-full object-cover" alt={img.name} />
                  <div className="absolute bottom-0 left-0 right-0 bg-black/60 text-white text-[10px] text-center py-0.5">{img.name}</div>
                </div>
              ))}
            </div>
            {themeBgImageUrl && <button onClick={() => setThemeBgImageUrl(null)} className="text-xs text-red-500 mt-2 block">현재 이미지 삭제</button>}
          </div>
          <div>
            <label className="text-sm text-gray-600 block mb-1">배경 음악</label>
            <input type="file" accept="audio/*" className="text-sm w-full mb-2" onChange={e => e.target.files?.[0] && handleThemeUpload('music', e.target.files[0])} />
            <div className="text-xs text-gray-500 mb-1">무료 음악 선택 (미리듣기):</div>
            <div className="flex flex-col gap-2 max-h-48 overflow-y-auto custom-scrollbar p-1 border border-gray-200 rounded">
              {PRESET_MUSIC.map((m, i) => (
                <div key={i} className={`p-2 rounded border text-xs flex flex-col gap-2 transition-all ${themeMusicUrl === m.url ? 'border-blue-500 bg-blue-50' : 'border-gray-200 hover:border-gray-300'}`}>
                  <div className="flex justify-between items-center cursor-pointer" onClick={() => setThemeMusicUrl(m.url)}>
                    <span className="font-medium">{m.name}</span>
                    <div className={`w-3 h-3 rounded-full border ${themeMusicUrl === m.url ? 'bg-blue-500 border-blue-500' : 'border-gray-400'}`}></div>
                  </div>
                  <audio controls src={m.url} className="w-full h-6 opacity-80" />
                </div>
              ))}
            </div>
            {themeMusicUrl && <button onClick={() => setThemeMusicUrl(null)} className="text-xs text-red-500 mt-2 block">현재 음악 삭제</button>}
          </div>
        </div>
      </div>

      {/* Main Builder Area */}
      <div className="flex-1 overflow-y-auto p-4 md:p-8 relative w-full lg:max-w-[calc(100vw-720px)]">
        <div className="max-w-3xl mx-auto">
          <div className="mb-6 md:mb-8 p-6 md:p-8 bg-white rounded-2xl shadow-sm border border-gray-200 border-t-8 border-t-blue-600">
            <input 
              type="text" 
              className="text-4xl font-bold w-full outline-none placeholder-gray-300 mb-4 focus:border-b focus:border-blue-500 transition-colors" 
              placeholder="설문 제목 없는 설문지" 
              value={surveyTitle}
              onChange={(e) => setSurveyTitle(e.target.value)}
            />
            <textarea 
              className="w-full outline-none resize-none text-gray-500 focus:text-black" 
              placeholder="설문지에 대한 설명을 입력해주세요." 
              rows={2} 
              value={surveyDesc}
              onChange={(e) => setSurveyDesc(e.target.value)}
            />
          </div>

          <DragDropContext onDragEnd={onDragEnd}>
            <Droppable droppableId="questions">
              {(provided) => (
                <div {...provided.droppableProps} ref={provided.innerRef} className="space-y-6">
                  {questions.map((q, index) => (
                    <Draggable key={q.id} draggableId={q.id} index={index}>
                      {(provided, snapshot) => (
                        <div
                          ref={provided.innerRef}
                          {...provided.draggableProps}
                          className={`p-6 bg-white rounded-2xl border border-gray-200 group relative transition-shadow ${snapshot.isDragging ? 'shadow-2xl ring-2 ring-blue-500' : 'shadow-sm hover:shadow-md'}`}
                        >
                          <div
                            {...provided.dragHandleProps}
                            className="absolute top-0 left-1/2 -translate-x-1/2 p-2 text-gray-300 hover:text-gray-600 cursor-grab active:cursor-grabbing opacity-0 group-hover:opacity-100 transition"
                          >
                            <GripVertical size={24} />
                          </div>

                          <div className="flex flex-col md:flex-row gap-4 items-start mt-4">
                            <div className="flex-1 w-full space-y-5">
                              <div className="flex flex-col md:flex-row gap-4 items-start w-full">
                                <input
                                  type="text"
                                  className="text-lg font-medium w-full md:flex-1 outline-none bg-gray-50 p-3 rounded-lg focus:bg-gray-100 focus:ring-2 focus:ring-blue-100 transition"
                                  value={q.title}
                                  placeholder="질문을 입력하세요"
                                  onChange={(e) => updateQuestion(q.id, { title: e.target.value })}
                                />
                                <select 
                                  value={q.type}
                                  onChange={(e) => updateQuestion(q.id, { type: e.target.value as QuestionType })}
                                  className="p-3 bg-gray-50 border border-gray-200 rounded-lg outline-none cursor-pointer focus:ring-2 focus:ring-blue-100 w-full md:w-auto"
                                >
                                  <option value="SINGLE_CHOICE">객관식 질문</option>
                                  <option value="MULTIPLE_CHOICE">체크박스 (다중)</option>
                                  <option value="TEXT">주관식 단답형</option>
                                </select>
                              </div>

                              {q.imageUrl && (
                                <div className="relative inline-block mt-4 rounded-lg overflow-hidden border border-gray-200 w-full md:w-max">
                                  <img src={q.imageUrl} alt="Question attach" className="max-h-60 object-contain w-full" />
                                  <button onClick={() => updateQuestion(q.id, { imageUrl: null })} className="absolute top-2 right-2 p-1 bg-white rounded-full shadow hover:bg-gray-100 text-gray-600">
                                    <X size={16} />
                                  </button>
                                </div>
                              )}
                              
                              {(q.type === 'SINGLE_CHOICE' || q.type === 'MULTIPLE_CHOICE') && (
                                <div className="space-y-3 md:pl-2 mt-4 w-full">
                                  {q.options?.map(opt => (
                                    <div key={opt.id} className="flex items-center gap-2 md:gap-3 group/option w-full">
                                      <div className={`w-5 h-5 flex-shrink-0 border-2 border-gray-300 ${q.type === 'SINGLE_CHOICE' ? 'rounded-full' : 'rounded'} bg-white hidden md:block`} />
                                      <input 
                                        type="text" 
                                        className="outline-none flex-1 min-w-0 border-b border-gray-200 focus:border-blue-500 py-1" 
                                        value={opt.text} 
                                        placeholder="옵션 내용"
                                        onChange={(e) => updateOption(q.id, opt.id, { text: e.target.value })} 
                                        style={{ color: opt.themeFontColor || 'inherit', fontWeight: opt.isBold ? 'bold' : 'normal' }}
                                      />
                                      <input
                                        type="color"
                                        className="w-6 h-6 p-0 border-0 rounded cursor-pointer flex-shrink-0"
                                        title="보기 글자색상"
                                        value={opt.themeFontColor || '#000000'}
                                        onChange={(e) => updateOption(q.id, opt.id, { themeFontColor: e.target.value })}
                                      />
                                      <button 
                                        onClick={() => updateOption(q.id, opt.id, { isBold: !opt.isBold })}
                                        className={`p-1 rounded text-sm font-serif border ${opt.isBold ? 'bg-gray-200 border-gray-400' : 'bg-transparent border-transparent text-gray-500 hover:bg-gray-100'}`}
                                        title="보기 굵게"
                                      >
                                        B
                                      </button>
                                      <input
                                        type="number"
                                        className="w-14 md:w-16 p-1 border rounded text-sm text-center outline-none focus:border-blue-500 flex-shrink-0"
                                        placeholder="점수"
                                        title="이 옵션을 선택했을 때 부여될 가중치(점수)"
                                        value={opt.weight || 0}
                                        onChange={(e) => updateOption(q.id, opt.id, { weight: Number(e.target.value) })}
                                      />
                                      <button onClick={() => removeOption(q.id, opt.id)} className="text-gray-400 hover:text-red-500 md:opacity-0 group-hover/option:opacity-100 transition p-1">
                                        <X size={18} />
                                      </button>
                                    </div>
                                  ))}
                                  <div className="flex items-center gap-3 mt-2 text-blue-600 cursor-pointer w-max hover:underline" onClick={() => addOption(q.id)}>
                                    <div className="w-5 h-5 hidden md:block" />
                                    <span className="text-sm font-medium">옵션 추가</span>
                                  </div>
                                </div>
                              )}

                              {q.type === 'TEXT' && (
                                <div className="border-b border-dashed border-gray-300 pb-2 text-gray-400 w-full md:w-1/2 mt-4 text-sm md:text-base">
                                  주관식 텍스트 응답란
                                </div>
                              )}
                            </div>

                            <div className="flex flex-row md:flex-col gap-2 border-t md:border-t-0 md:border-l border-gray-100 pt-4 md:pt-0 md:pl-4 w-full md:w-auto overflow-x-auto pb-2 md:pb-0 hide-scrollbar">
                              <input 
                                type="file" 
                                accept="image/*" 
                                className="hidden" 
                                ref={el => {
                                  if (fileInputRefs.current) {
                                    fileInputRefs.current[q.id] = el;
                                  }
                                }}
                                onChange={(e) => {
                                  if (e.target.files?.[0]) handleImageUpload(q.id, e.target.files[0]);
                                }}
                              />
                              <button onClick={() => fileInputRefs.current[q.id]?.click()} className="p-3 text-gray-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition" title="이미지 추가">
                                <ImageIcon size={20} />
                              </button>
                              <button onClick={() => setActiveThemeModal(q.id)} className="p-3 text-gray-500 hover:text-green-600 hover:bg-green-50 rounded-lg transition" title="문항 테마 설정">
                                <Palette size={20} />
                              </button>
                              <button onClick={() => setActiveLogicModal(q.id)} className="p-3 text-gray-500 hover:text-purple-600 hover:bg-purple-50 rounded-lg transition" title="로직/제한 조건 설정">
                                <Settings2 size={20} />
                              </button>
                              <div className="h-px w-full bg-gray-200 my-1" />
                              <button onClick={() => removeQuestion(q.id)} className="p-3 text-gray-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition" title="문항 삭제">
                                <Trash2 size={20} />
                              </button>
                            </div>
                          </div>
                          
                          <div className="mt-6 pt-4 border-t border-gray-100 flex justify-between items-center">
                            <div className="text-xs text-purple-600 font-medium">
                              {(q.logicSettings && q.logicSettings.length > 0) ? `* 로직 ${q.logicSettings.length}개 설정됨` : ''}
                            </div>
                            <label className="flex items-center gap-2 cursor-pointer">
                              <span className="text-sm text-gray-600">필수 항목</span>
                              <div className={`w-10 h-5 flex items-center rounded-full p-1 transition-colors ${q.isRequired ? 'bg-blue-600' : 'bg-gray-300'}`} onClick={() => updateQuestion(q.id, { isRequired: !q.isRequired })}>
                                <div className={`bg-white w-3.5 h-3.5 rounded-full shadow-md transform transition-transform ${q.isRequired ? 'translate-x-5' : ''}`} />
                              </div>
                            </label>
                          </div>
                        </div>
                      )}
                    </Draggable>
                  ))}
                  {provided.placeholder}
                </div>
              )}
            </Droppable>
          </DragDropContext>
        </div>
      </div>

      {/* Right Side: Live Mobile Preview (Hidden on small screens) */}
      <div className="hidden lg:flex w-[400px] xl:w-[460px] bg-gray-100 border-l border-gray-200 p-8 flex-col items-center justify-center shrink-0 z-10 overflow-y-auto">
        <div className="mb-4 text-sm font-bold text-gray-500 flex items-center gap-2">
           <Smartphone size={18} /> 실시간 모바일 미리보기
        </div>
        {renderMobilePreview()}
      </div>

      {/* Logic Modal */}
      {activeLogicModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white p-6 rounded-2xl max-w-lg w-full">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-xl font-bold">조건부 로직 (Skip Logic)</h3>
              <button onClick={() => setActiveLogicModal(null)}><X size={24} className="text-gray-400 hover:text-black" /></button>
            </div>
            {/* ... logic modal content */}
            <p className="text-gray-500 mb-6 text-sm">특정 답변을 선택하거나 입력했을 때 다른 문항으로 건너뛰도록 설정합니다.</p>
            
            {questions.find(q => q.id === activeLogicModal)?.type === 'TEXT' ? (
              <div className="space-y-4">
                <div className="flex items-center gap-4 bg-gray-50 p-3 rounded-lg border border-gray-200">
                  <div className="flex-1 font-medium flex items-center gap-2">
                    <span>답변 일치:</span>
                    <input 
                      type="text" 
                      className="border p-1 outline-none text-sm w-32" 
                      placeholder="특정 단어"
                      value={questions.find(q => q.id === activeLogicModal)?.logicSettings?.[0]?.textMatch || ''}
                      onChange={(e) => {
                        const val = e.target.value;
                        setQuestions(questions.map(q => {
                          if (q.id === activeLogicModal) {
                            const newLogic = [...(q.logicSettings || [])];
                            if (!newLogic[0]) newLogic[0] = { optionId: 'TEXT', targetQuestionId: '', textMatch: val };
                            else newLogic[0].textMatch = val;
                            return { ...q, logicSettings: newLogic };
                          }
                          return q;
                        }));
                      }}
                    />
                  </div>
                  <select 
                    className="p-2 border border-gray-300 rounded outline-none w-56 text-sm"
                    value={questions.find(q => q.id === activeLogicModal)?.logicSettings?.[0]?.targetQuestionId || ''}
                    onChange={(e) => {
                      const targetId = e.target.value;
                      setQuestions(questions.map(q => {
                        if (q.id === activeLogicModal) {
                          const newLogic = [...(q.logicSettings || [])];
                          if (!newLogic[0]) newLogic[0] = { optionId: 'TEXT', targetQuestionId: targetId, textMatch: '' };
                          else newLogic[0].targetQuestionId = targetId;
                          return { ...q, logicSettings: newLogic };
                        }
                        return q;
                      }));
                    }}
                  >
                    <option value="">다음 문항으로 계속</option>
                    <option value="END_SURVEY">설문 종료 (제출 화면으로)</option>
                    {questions.map((targetQ, idx) => {
                      if (targetQ.id === activeLogicModal) return null;
                      return (
                        <option key={targetQ.id} value={targetQ.id}>
                          이동: Q{idx + 1}. {targetQ.title || '제목 없는 문항'}
                        </option>
                      );
                    })}
                  </select>
                </div>

                <div className="flex items-center gap-4 bg-red-50 p-3 rounded-lg border border-red-100">
                  <div className="flex-1 font-medium text-red-600">위 답변과 불일치 시 (틀렸을 때)</div>
                  <select 
                    className="p-2 border border-red-300 rounded outline-none w-56 text-sm bg-white"
                    value={questions.find(q => q.id === activeLogicModal)?.logicSettings?.find(l => l.optionId === 'TEXT_ELSE')?.targetQuestionId || ''}
                    onChange={(e) => {
                      const targetId = e.target.value;
                      setQuestions(questions.map(q => {
                        if (q.id === activeLogicModal) {
                          const newLogic = [...(q.logicSettings || [])];
                          const elseIndex = newLogic.findIndex(l => l.optionId === 'TEXT_ELSE');
                          if (elseIndex === -1) {
                            newLogic.push({ optionId: 'TEXT_ELSE', targetQuestionId: targetId });
                          } else {
                            newLogic[elseIndex].targetQuestionId = targetId;
                          }
                          return { ...q, logicSettings: newLogic };
                        }
                        return q;
                      }));
                    }}
                  >
                    <option value="">다음 문항으로 계속</option>
                    <option value="END_SURVEY">설문 종료 (제출 화면으로)</option>
                    {questions.map((targetQ, idx) => {
                      if (targetQ.id === activeLogicModal) return null;
                      return (
                        <option key={targetQ.id} value={targetQ.id}>
                          이동: Q{idx + 1}. {targetQ.title || '제목 없는 문항'}
                        </option>
                      );
                    })}
                  </select>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                {questions.find(q => q.id === activeLogicModal)?.options?.map(opt => {
                  const currentLogic = questions.find(q => q.id === activeLogicModal)?.logicSettings?.find(l => l.optionId === opt.id);
                  return (
                    <div key={opt.id} className="flex items-center gap-4 bg-gray-50 p-3 rounded-lg border border-gray-200">
                      <div className="flex-1 font-medium truncate">[{opt.text}] 선택 시</div>
                      <select 
                        className="p-2 border border-gray-300 rounded outline-none w-56 text-sm"
                        value={currentLogic?.targetQuestionId || ''}
                        onChange={(e) => {
                          const targetId = e.target.value;
                          setQuestions(questions.map(q => {
                            if (q.id === activeLogicModal) {
                              const newLogic = q.logicSettings?.filter(l => l.optionId !== opt.id) || [];
                              if (targetId) newLogic.push({ optionId: opt.id, targetQuestionId: targetId });
                              return { ...q, logicSettings: newLogic };
                            }
                            return q;
                          }));
                        }}
                      >
                        <option value="">다음 문항으로 계속</option>
                        <option value="END_SURVEY">설문 종료 (제출 화면으로)</option>
                        {questions.map((targetQ, idx) => {
                          if (targetQ.id === activeLogicModal) return null;
                          return (
                            <option key={targetQ.id} value={targetQ.id}>
                              이동: Q{idx + 1}. {targetQ.title || '제목 없는 문항'}
                            </option>
                          );
                        })}
                      </select>
                    </div>
                  );
                })}
              </div>
            )}
            
            <div className="mt-8 flex justify-end">
              <button onClick={() => setActiveLogicModal(null)} className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">확인</button>
            </div>
          </div>
        </div>
      )}

      {/* Theme Modal */}
      {activeThemeModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white p-6 rounded-2xl max-w-sm w-full">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-xl font-bold">문항 개별 테마 설정</h3>
              <button onClick={() => setActiveThemeModal(null)}><X size={24} className="text-gray-400 hover:text-black" /></button>
            </div>
            
            <div className="space-y-4">
              {(() => {
                const currentQ = questions.find(q => q.id === activeThemeModal);
                return (
                  <>
                    <div>
                      <label className="text-sm text-gray-600 block mb-1">문항 글꼴 (Font Family)</label>
                      <select 
                        className="w-full text-sm p-2 border rounded outline-none mb-2" 
                        value={currentQ?.themeFontFamily || ''} 
                        onChange={e => updateQuestion(activeThemeModal, { themeFontFamily: e.target.value || undefined })}
                      >
                        <option value="">전역 테마 따르기</option>
                        <option value="sans-serif">고딕 계열 (sans-serif)</option>
                        <option value="serif">명조 계열 (serif)</option>
                        <option value="monospace">고정폭 (monospace)</option>
                        <option value="cursive">필기체 (cursive)</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-sm text-gray-600 block mb-1">문항 폰트 크기</label>
                      <select 
                        className="w-full text-sm p-2 border rounded outline-none mb-2" 
                        value={currentQ?.themeFontSize || ''} 
                        onChange={e => updateQuestion(activeThemeModal, { themeFontSize: e.target.value || undefined })}
                      >
                        <option value="">기본 크기</option>
                        <option value="text-sm">작게</option>
                        <option value="text-base">보통</option>
                        <option value="text-lg">크게</option>
                        <option value="text-xl">더 크게</option>
                        <option value="text-2xl">아주 크게</option>
                      </select>
                    </div>
                    <div>
                      <label className="flex items-center gap-2 text-sm text-gray-600 cursor-pointer mb-4">
                        <input 
                          type="checkbox" 
                          checked={currentQ?.isBold || false} 
                          onChange={e => updateQuestion(activeThemeModal, { isBold: e.target.checked })} 
                        />
                        문항 텍스트 굵게 (Bold)
                      </label>
                    </div>
                    <div>
                      <label className="text-sm text-gray-600 block mb-1">폰트 색상</label>
                      <input 
                        type="color" 
                        className="w-full h-10 rounded cursor-pointer" 
                        value={currentQ?.themeFontColor || '#000000'} 
                        onChange={e => updateQuestion(activeThemeModal, { themeFontColor: e.target.value })} 
                      />
                    </div>
                    <div>
                      <label className="text-sm text-gray-600 block mb-1">배경 색상</label>
                      <input 
                        type="color" 
                        className="w-full h-10 rounded cursor-pointer" 
                        value={currentQ?.themeBgColor || '#ffffff'} 
                        onChange={e => updateQuestion(activeThemeModal, { themeBgColor: e.target.value })} 
                      />
                    </div>
                    <div>
                      <label className="text-sm text-gray-600 block mb-1">배경 이미지</label>
                      <input 
                        type="file" 
                        accept="image/*" 
                        className="text-sm w-full mb-2" 
                        onChange={async e => {
                          if (e.target.files?.[0]) {
                            const formData = new FormData();
                            formData.append('file', e.target.files[0]);
                            const res = await fetch('/api/upload', { method: 'POST', body: formData });
                            const data = await res.json();
                            if (data.url) updateQuestion(activeThemeModal, { themeBgImageUrl: data.url });
                          }
                        }} 
                      />
                      <input 
                        type="text" 
                        placeholder="이미지 주소(URL) 직접 입력 (예: Pexels)" 
                        className="text-sm w-full mb-2 p-1 border rounded"
                        value={currentQ?.themeBgImageUrl?.startsWith('http') ? currentQ.themeBgImageUrl : ''}
                        onChange={e => updateQuestion(activeThemeModal, { themeBgImageUrl: e.target.value || undefined })}
                      />
                      <div className="text-xs text-gray-500 mb-1 flex justify-between items-center">
                        <span>무료 이미지 갤러리:</span>
                        <a href="https://www.pexels.com/ko-kr/" target="_blank" rel="noreferrer" className="text-blue-500 hover:underline">Pexels에서 찾기 ↗</a>
                      </div>
                      <div className="grid grid-cols-2 gap-2 max-h-32 overflow-y-auto custom-scrollbar p-1 border border-gray-200 rounded">
                        {PRESET_IMAGES.map((img, i) => (
                          <div 
                            key={i} 
                            onClick={() => updateQuestion(activeThemeModal, { themeBgImageUrl: img.url })}
                            className={`cursor-pointer rounded overflow-hidden border-2 h-16 relative transition-all ${currentQ?.themeBgImageUrl === img.url ? 'border-blue-500' : 'border-transparent hover:border-gray-300'}`}
                          >
                            <img src={img.url} className="w-full h-full object-cover" alt={img.name} />
                            <div className="absolute bottom-0 left-0 right-0 bg-black/60 text-white text-[10px] text-center py-0.5">{img.name}</div>
                          </div>
                        ))}
                      </div>
                      {currentQ?.themeBgImageUrl && (
                        <button onClick={() => updateQuestion(activeThemeModal, { themeBgImageUrl: undefined })} className="text-xs text-red-500 mt-2 block">
                          현재 이미지 삭제
                        </button>
                      )}
                    </div>
                    <div>
                      <label className="text-sm text-gray-600 block mb-1">배경 음악</label>
                      <input 
                        type="file" 
                        accept="audio/*" 
                        className="text-sm w-full mb-2" 
                        onChange={async e => {
                          if (e.target.files?.[0]) {
                            const formData = new FormData();
                            formData.append('file', e.target.files[0]);
                            const res = await fetch('/api/upload', { method: 'POST', body: formData });
                            const data = await res.json();
                            if (data.url) updateQuestion(activeThemeModal, { themeMusicUrl: data.url });
                          }
                        }} 
                      />
                      <div className="text-xs text-gray-500 mb-1">무료 음악 선택 (미리듣기):</div>
                      <div className="flex flex-col gap-2 max-h-32 overflow-y-auto custom-scrollbar p-1 border border-gray-200 rounded">
                        {PRESET_MUSIC.map((m, i) => (
                          <div key={i} className={`p-2 rounded border text-xs flex flex-col gap-2 transition-all ${currentQ?.themeMusicUrl === m.url ? 'border-blue-500 bg-blue-50' : 'border-gray-200 hover:border-gray-300'}`}>
                            <div className="flex justify-between items-center cursor-pointer" onClick={() => updateQuestion(activeThemeModal, { themeMusicUrl: m.url })}>
                              <span className="font-medium">{m.name}</span>
                              <div className={`w-3 h-3 rounded-full border ${currentQ?.themeMusicUrl === m.url ? 'bg-blue-500 border-blue-500' : 'border-gray-400'}`}></div>
                            </div>
                            <audio controls src={m.url} className="w-full h-6 opacity-80" />
                          </div>
                        ))}
                      </div>
                      {currentQ?.themeMusicUrl && (
                        <button onClick={() => updateQuestion(activeThemeModal, { themeMusicUrl: undefined })} className="text-xs text-red-500 mt-2 block">
                          현재 음악 삭제
                        </button>
                      )}
                    </div>
                  </>
                );
              })()}
            </div>
            <div className="mt-8 flex justify-end">
              <button onClick={() => setActiveThemeModal(null)} className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700">확인</button>
            </div>
          </div>
        </div>
      )}

      {/* Result Rules Modal */}
      {activeResultModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white p-6 rounded-2xl max-w-2xl w-full max-h-[90vh] flex flex-col">
            <div className="flex justify-between items-center mb-4">
              <div>
                <h3 className="text-xl font-bold">결과 랜딩페이지 규칙 설정</h3>
                <p className="text-sm text-gray-500 mt-1">사용자가 얻은 가중치(점수) 합계에 따라 다른 결과를 보여줍니다.</p>
              </div>
              <button onClick={() => setActiveResultModal(false)}><X size={24} className="text-gray-400 hover:text-black" /></button>
            </div>
            
            <div className="flex-1 overflow-y-auto pr-2 custom-scrollbar space-y-4">
              {resultRules.length === 0 ? (
                <div className="text-center p-8 border-2 border-dashed border-gray-200 rounded-xl text-gray-500">
                  아직 설정된 결과 규칙이 없습니다.
                </div>
              ) : (
                resultRules.map((rule, idx) => (
                  <div key={rule.id} className="p-4 border border-gray-200 rounded-xl bg-gray-50 relative group">
                    <button 
                      onClick={() => setResultRules(resultRules.filter(r => r.id !== rule.id))}
                      className="absolute top-2 right-2 p-1 text-gray-400 hover:text-red-500 opacity-0 group-hover:opacity-100 transition"
                    >
                      <Trash2 size={18} />
                    </button>
                    <div className="flex gap-4 items-center mb-3">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium">최소 점수</span>
                        <input type="number" className="w-20 p-1 border rounded" value={rule.minScore} onChange={e => {
                          const newRules = [...resultRules];
                          newRules[idx].minScore = Number(e.target.value);
                          setResultRules(newRules);
                        }} />
                      </div>
                      <span>~</span>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium">최대 점수</span>
                        <input type="number" className="w-20 p-1 border rounded" value={rule.maxScore} onChange={e => {
                          const newRules = [...resultRules];
                          newRules[idx].maxScore = Number(e.target.value);
                          setResultRules(newRules);
                        }} />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <input 
                        type="text" 
                        placeholder="결과 제목 (예: 당신은 완벽주의자!)" 
                        className="w-full p-2 border rounded font-bold"
                        value={rule.title}
                        onChange={e => {
                          const newRules = [...resultRules];
                          newRules[idx].title = e.target.value;
                          setResultRules(newRules);
                        }}
                      />
                      <div className="flex flex-col gap-1">
                        <div className="flex justify-between items-center">
                          <label className="text-xs text-gray-500">결과 이미지 (옵션)</label>
                          <a href="https://www.pexels.com/ko-kr/" target="_blank" rel="noreferrer" className="text-blue-500 hover:underline text-xs">Pexels ↗</a>
                        </div>
                        <input 
                          type="text" 
                          placeholder="이미지 URL 직접 입력 (예: Pexels 이미지 주소)" 
                          className="text-sm w-full p-2 border rounded"
                          value={rule.imageUrl?.startsWith('http') ? rule.imageUrl : ''}
                          onChange={e => {
                            const newRules = [...resultRules];
                            newRules[idx].imageUrl = e.target.value || undefined;
                            setResultRules(newRules);
                          }}
                        />
                        {rule.imageUrl ? (
                          <div className="relative inline-block w-max mt-2">
                            <img src={rule.imageUrl} alt="Result" className="h-32 object-contain rounded border border-gray-200" />
                            <button onClick={() => {
                              const newRules = [...resultRules];
                              newRules[idx].imageUrl = undefined;
                              setResultRules(newRules);
                            }} className="absolute top-1 right-1 bg-white rounded-full p-1 shadow text-gray-500 hover:text-red-500">
                              <X size={14} />
                            </button>
                          </div>
                        ) : (
                          <input 
                            type="file" 
                            accept="image/*" 
                            className="text-sm w-full mt-1" 
                            onChange={async e => {
                              if (e.target.files?.[0]) {
                                const formData = new FormData();
                                formData.append('file', e.target.files[0]);
                                const res = await fetch('/api/upload', { method: 'POST', body: formData });
                                const data = await res.json();
                                if (data.url) {
                                  const newRules = [...resultRules];
                                  newRules[idx].imageUrl = data.url;
                                  setResultRules(newRules);
                                }
                              }
                            }} 
                          />
                        )}
                      </div>
                      <textarea 
                        placeholder="결과 상세 설명" 
                        className="w-full p-2 border rounded resize-none"
                        rows={3}
                        value={rule.description}
                        onChange={e => {
                          const newRules = [...resultRules];
                          newRules[idx].description = e.target.value;
                          setResultRules(newRules);
                        }}
                      />
                    </div>
                  </div>
                ))
              )}
            </div>
            
            <div className="mt-6 flex justify-between items-center pt-4 border-t border-gray-100">
              <button 
                onClick={() => setResultRules([...resultRules, { id: `r${Date.now()}`, minScore: 0, maxScore: 10, title: '', description: '' }])}
                className="flex items-center gap-2 px-4 py-2 text-blue-600 bg-blue-50 rounded-lg hover:bg-blue-100 font-medium transition"
              >
                <Plus size={18} /> 새 규칙 추가
              </button>
              <button onClick={() => setActiveResultModal(false)} className="px-6 py-2 bg-gray-900 text-white rounded-lg hover:bg-black font-medium">
                확인
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
