'use client';

import React, { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { ArrowRight, ArrowLeft, CheckCircle2 } from 'lucide-react';

interface Option {
  id: number;
  text: string;
  weight?: number;
  themeFontColor?: string;
  isBold?: boolean;
}

interface Question {
  id: number;
  type: string;
  title: string;
  description: string;
  imageUrl: string | null;
  isRequired: boolean;
  options: Option[];
  logicJson?: any;
  themeFontFamily?: string;
  themeFontSize?: string;
  isBold?: boolean;
  themeFontColor?: string;
  themeBgColor?: string;
  themeBgImageUrl?: string;
  themeMusicUrl?: string;
}

interface Survey {
  id: number;
  title: string;
  description: string;
  themeFontFamily?: string;
  themeFontColor?: string;
  themeBgColor?: string;
  themeBgImageUrl?: string;
  themeMusicUrl?: string;
  resultRules?: any[];
  questions: Question[];
}

export default function TakeSurveyPage() {
  const params = useParams();
  const router = useRouter();
  const [survey, setSurvey] = useState<Survey | null>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<{ [key: number]: any }>({});
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetch(`/api/surveys/${params.id}`)
      .then(res => res.json())
      .then(data => {
        setSurvey(data);
        setLoading(false);
      })
      .catch(console.error);
  }, [params.id]);

  if (loading) return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50">
      <div className="animate-pulse flex flex-col items-center">
        <div className="w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
        <p className="mt-4 text-gray-500 font-medium">설문을 불러오는 중입니다...</p>
      </div>
    </div>
  );

  if (!survey) return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50">
      <div className="text-gray-500 text-lg">설문을 찾을 수 없습니다.</div>
    </div>
  );

  const currentQ = survey.questions[currentIndex];
  const progress = ((currentIndex + 1) / survey.questions.length) * 100;

  // 문항별 테마 혹은 전역 테마 폴백
  const currentFontFamily = currentQ?.themeFontFamily || survey.themeFontFamily || 'sans-serif';
  const currentFontColor = currentQ?.themeFontColor || survey.themeFontColor || '#111827';
  const currentBgColor = currentQ?.themeBgColor || survey.themeBgColor || '#ffffff';
  const currentBgImageUrl = currentQ?.themeBgImageUrl || survey.themeBgImageUrl;
  const currentMusicUrl = currentQ?.themeMusicUrl || survey.themeMusicUrl;

  const getFontFamilyStyle = (family: string) => {
    switch(family) {
      case 'serif': return 'ui-serif, Georgia, Cambria, "Times New Roman", Times, serif';
      case 'monospace': return 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace';
      case 'cursive': return 'cursive';
      case 'system-ui': return 'system-ui';
      default: return 'ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';
    }
  };

  const pageThemeStyles = {
    backgroundColor: '#f9fafb', // 전체 페이지는 기본 배경색 유지
    color: '#111827',
    fontFamily: getFontFamilyStyle(currentFontFamily),
  };

  const itemThemeStyles = {
    backgroundColor: currentBgColor,
    backgroundImage: currentBgImageUrl ? `url('${currentBgImageUrl}')` : 'none',
    backgroundSize: 'cover',
    backgroundPosition: 'center',
    color: currentFontColor,
    transition: 'background-color 0.5s, background-image 0.5s', // 배경 전환 애니메이션
  };

  // 현재 필수 응답 여부 체크
  const isAnswered = answers[currentQ.id] !== undefined && 
    (Array.isArray(answers[currentQ.id]) ? (answers[currentQ.id] as any).length > 0 : String(answers[currentQ.id]).trim() !== '');
  const canProceed = !currentQ.isRequired || isAnswered;

  const handleNext = () => {
    if (!canProceed) return;
    
    const answer = answers[currentQ.id];

    if (currentQ.logicJson && Array.isArray(currentQ.logicJson) && currentQ.logicJson.length > 0 && answer) {
      let logic;
      if (currentQ.type === 'TEXT') {
        const matchLogic = currentQ.logicJson.find((l: any) => l.optionId === 'TEXT' && l.textMatch && answer.toString().includes(l.textMatch));
        if (matchLogic) {
          logic = matchLogic;
        } else {
          logic = currentQ.logicJson.find((l: any) => l.optionId === 'TEXT_ELSE');
        }
      } else {
        logic = currentQ.logicJson.find((l: any) => l.optionId === answer);
      }
      
      if (logic && logic.targetQuestionId) {
        if (logic.targetQuestionId === 0 || logic.targetQuestionId === 'END_SURVEY') {
          // 0이나 END_SURVEY면 조기 종료 후 제출
          submitSurvey();
          return;
        } else {
           const targetIndex = survey.questions.findIndex(q => String(q.id) === String(logic.targetQuestionId));
           if (targetIndex !== -1) {
             setCurrentIndex(targetIndex);
             return;
           }
        }
      }
    }
    
    if (currentIndex < survey.questions.length - 1) {
      setCurrentIndex(currentIndex + 1);
    } else {
      submitSurvey();
    }
  };

  const handlePrev = () => {
    if (currentIndex > 0) setCurrentIndex(currentIndex - 1);
  };

  const submitSurvey = async () => {
    setSubmitting(true);
    try {
      const res = await fetch(`/api/surveys/${survey.id}/responses`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ answers })
      });
      if (res.ok) {
        const data = await res.json();
        
        // 결과 룰이 정의되어 있으면 결과 페이지로 이동, 아니면 홈으로
        if (survey.resultRules && Array.isArray(survey.resultRules) && survey.resultRules.length > 0) {
          router.push(`/s/${survey.id}/result?score=${data.totalScore}`);
        } else {
          alert('소중한 응답이 완료되었습니다!');
          router.push('/');
        }
      } else {
        alert('제출에 실패했습니다.');
      }
    } catch (e) {
      alert('서버 오류가 발생했습니다.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex flex-col min-h-screen font-sans selection:bg-blue-200" style={pageThemeStyles}>
      {currentMusicUrl && (
        <audio src={currentMusicUrl} autoPlay loop className="hidden" />
      )}

      {/* 상단 프로그레스 바 */}
      <div className="fixed top-0 left-0 w-full h-1.5 z-50" style={{ backgroundColor: 'rgba(0,0,0,0.1)' }}>
        <div 
          className="h-full transition-all duration-500 ease-out"
          style={{ width: `${progress}%`, backgroundColor: currentFontColor || '#2563eb' }}
        />
      </div>

      <main 
        className="flex-1 flex flex-col justify-center items-center p-8 md:p-12 pb-32 max-w-3xl mx-auto w-full my-8 rounded-3xl shadow-xl overflow-hidden relative"
        style={itemThemeStyles}
      >
        <div className="relative z-10 w-full bg-white/60 backdrop-blur-[2px] p-8 rounded-2xl">
          {/* 설문 제목 (첫 페이지일 때만 더 크게 강조) */}
          {currentIndex === 0 && (
            <div className="w-full mb-12 animate-fade-in-up text-center border-b border-gray-200/50 pb-8">
              <h1 className="text-3xl md:text-5xl font-extrabold mb-4 tracking-tight leading-tight" style={{ color: currentFontColor || 'inherit' }}>{survey.title}</h1>
              {survey.description && <p className="text-lg opacity-80" style={{ color: currentFontColor || 'inherit' }}>{survey.description}</p>}
            </div>
          )}

          <div className="w-full animate-fade-in-up" key={currentQ.id}>
            {/* 문항 헤더 */}
            <div className="mb-8">
              <div className="flex items-center gap-3 mb-4">
                <span className="font-bold text-lg" style={{ color: currentFontColor || '#2563eb' }}>{currentIndex + 1} <span className="opacity-50 font-normal">/ {survey.questions.length}</span></span>
                {currentQ.isRequired && <span className="bg-red-50 text-red-600 text-xs px-2 py-1 rounded-md font-semibold tracking-wide">필수</span>}
              </div>
              <h2 className={`font-bold leading-snug mb-3 ${currentQ.themeFontSize || 'text-2xl md:text-3xl'}`} style={{ color: currentFontColor || 'inherit', fontWeight: currentQ.isBold ? '900' : 'bold' }}>
                {currentQ.title}
              </h2>
              {currentQ.description && (
                <p className="text-lg opacity-80" style={{ color: currentFontColor || 'inherit' }}>{currentQ.description}</p>
              )}
            </div>

            {/* 문항 이미지 */}
            {currentQ.imageUrl && (
              <div className="mb-8 overflow-hidden rounded-2xl border border-gray-100 shadow-sm">
                <img src={currentQ.imageUrl} alt="Question Reference" className="w-full h-auto object-cover max-h-80" />
              </div>
            )}

            {/* 문항 입력부 */}
            <div className="w-full">
              {currentQ.type === 'TEXT' && (
                <textarea 
                  className="w-full text-xl md:text-2xl p-4 border-b-2 focus:outline-none bg-transparent resize-none transition-colors placeholder-opacity-50" 
                  placeholder="답변을 입력해주세요..."
                  rows={3}
                  style={{ borderColor: 'rgba(0,0,0,0.2)', color: currentFontColor || 'inherit' }}
                  value={answers[currentQ.id] || ''}
                  onChange={(e) => setAnswers({ ...answers, [currentQ.id]: e.target.value })}
                />
              )}
              
              {(currentQ.type === 'SINGLE_CHOICE' || currentQ.type === 'MULTIPLE_CHOICE') && (
                <div className="flex flex-col gap-3">
                  {currentQ.options?.map((opt, idx) => {
                    const isSelected = currentQ.type === 'MULTIPLE_CHOICE'
                      ? ((answers[currentQ.id] as any[]) || []).includes(opt.id)
                      : answers[currentQ.id] === opt.id;
                    const alphaLabel = String.fromCharCode(65 + idx); 

                    return (
                      <label 
                        key={opt.id} 
                        className={`
                          group flex items-center p-4 md:p-5 rounded-2xl border-2 cursor-pointer transition-all duration-200 bg-white/80 backdrop-blur-sm
                          ${isSelected ? 'shadow-[0_0_0_1px_rgba(37,99,235,1)]' : 'border-transparent hover:bg-white/90'}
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
                              const currentAns = (answers[currentQ.id] as any[]) || [];
                              if (currentAns.includes(opt.id)) {
                                setAnswers({ ...answers, [currentQ.id]: currentAns.filter(id => id !== opt.id) });
                              } else {
                                setAnswers({ ...answers, [currentQ.id]: [...currentAns, opt.id] });
                              }
                            } else {
                              setAnswers({ ...answers, [currentQ.id]: opt.id });
                            }
                          }}
                        />
                        <div 
                          className={`flex items-center justify-center w-8 h-8 rounded-md mr-4 font-bold text-sm transition-colors`}
                          style={isSelected ? { backgroundColor: currentFontColor || '#2563eb', color: '#fff' } : { backgroundColor: 'rgba(0,0,0,0.1)', color: 'inherit' }}
                        >
                          {alphaLabel}
                        </div>
                        <span className={`text-lg md:text-xl flex-1 ${isSelected ? 'font-semibold' : ''}`} style={{ color: opt.themeFontColor || currentFontColor || 'inherit', fontWeight: opt.isBold ? 'bold' : (isSelected ? '600' : 'normal') }}>
                          {opt.text}
                        </span>
                        {isSelected && <CheckCircle2 className="ml-2" size={24} style={{ color: currentFontColor || '#2563eb' }} />}
                      </label>
                    )
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      </main>

      {/* 하단 네비게이션 바 */}
      <footer className="fixed bottom-0 left-0 w-full bg-white border-t border-gray-100 p-4 px-6 md:px-12 flex justify-between items-center z-40 transition-colors duration-500 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)]">
        <button 
          onClick={handlePrev} 
          className={`flex items-center gap-2 px-4 py-3 rounded-xl font-medium transition-colors ${currentIndex === 0 ? 'opacity-0 pointer-events-none' : 'hover:bg-gray-100 text-gray-700'}`}
        >
          <ArrowLeft size={20} />
          <span className="hidden md:inline">이전 문항</span>
        </button>
        
        <button 
          onClick={handleNext} 
          disabled={submitting || !canProceed}
          className="flex items-center gap-2 px-8 py-3 rounded-xl font-bold transition-all hover:-translate-y-0.5 active:translate-y-0 disabled:opacity-50 disabled:hover:translate-y-0 shadow-lg"
          style={{ backgroundColor: currentFontColor || '#111827', color: currentBgColor || '#fff' }}
        >
          {currentIndex === survey.questions.length - 1 ? (
            submitting ? '제출 중...' : '완료 및 제출'
          ) : (
            <>
              <span>다음으로</span>
              <ArrowRight size={20} />
            </>
          )}
        </button>
      </footer>
    </div>
  );
}
