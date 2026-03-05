'use client';

import React, { useEffect, useState, Suspense } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { Trophy, RefreshCcw } from 'lucide-react';

interface ResultRule {
  id: string;
  minScore: number;
  maxScore: number;
  title: string;
  description: string;
  imageUrl?: string;
}

interface SurveyData {
  title: string;
  themeFontFamily?: string;
  themeFontColor?: string;
  themeBgColor?: string;
  themeBgImageUrl?: string;
  themeMusicUrl?: string;
  resultRules?: ResultRule[];
}

function ResultContent() {
  const params = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const score = Number(searchParams.get('score') || 0);

  const [survey, setSurvey] = useState<SurveyData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`/api/surveys/${params.id}`)
      .then(res => res.json())
      .then(data => {
        if (data.resultRules && typeof data.resultRules === 'string') {
          data.resultRules = JSON.parse(data.resultRules);
        }
        setSurvey(data);
        setLoading(false);
      })
      .catch(console.error);
  }, [params.id]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50">
        <div className="animate-pulse flex flex-col items-center">
          <div className="w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
          <p className="mt-4 text-gray-500 font-medium">결과를 계산중입니다...</p>
        </div>
      </div>
    );
  }

  if (!survey) return null;

  // 매칭되는 룰 찾기
  const matchedRule = survey.resultRules?.find(
    rule => score >= rule.minScore && score <= rule.maxScore
  );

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
    backgroundColor: '#f9fafb',
    color: '#111827',
    fontFamily: survey.themeFontFamily ? getFontFamilyStyle(survey.themeFontFamily) : undefined,
  };

  const itemThemeStyles = {
    backgroundColor: survey.themeBgColor || '#ffffff',
    backgroundImage: survey.themeBgImageUrl ? `url('${survey.themeBgImageUrl}')` : 'none',
    backgroundSize: 'cover',
    backgroundPosition: 'center',
    color: survey.themeFontColor || '#111827',
  };

  return (
    <div className="flex flex-col min-h-screen font-sans selection:bg-blue-200" style={pageThemeStyles}>
      {survey.themeMusicUrl && (
        <audio src={survey.themeMusicUrl} autoPlay loop className="hidden" />
      )}

      <main 
        className="flex-1 flex flex-col justify-center items-center p-8 md:p-12 max-w-3xl mx-auto w-full my-8 rounded-3xl shadow-xl overflow-hidden relative"
        style={itemThemeStyles}
      >
        <div className="relative z-10 w-full bg-white/60 backdrop-blur-[2px] p-10 rounded-2xl flex flex-col items-center text-center animate-fade-in-up">
          <Trophy size={64} className="mb-6" style={{ color: survey.themeFontColor || '#f59e0b' }} />
          
          <h2 className="text-xl font-medium mb-2 opacity-80" style={{ color: survey.themeFontColor || 'inherit' }}>
            당신의 총점: <span className="font-bold text-2xl">{score}</span>점
          </h2>
          
          {matchedRule ? (
            <div className="mt-6 mb-8 w-full">
              {matchedRule.imageUrl && (
                <div className="mb-8 w-full max-w-md mx-auto overflow-hidden rounded-2xl shadow-md border border-gray-200/50">
                  <img src={matchedRule.imageUrl} alt="Result" className="w-full h-auto object-cover" />
                </div>
              )}
              <h1 className="text-4xl md:text-5xl font-extrabold mb-6 tracking-tight leading-tight" style={{ color: survey.themeFontColor || 'inherit' }}>
                {matchedRule.title}
              </h1>
              <p className="text-lg md:text-xl whitespace-pre-wrap leading-relaxed opacity-90 text-left max-w-2xl mx-auto" style={{ color: survey.themeFontColor || 'inherit' }}>
                {matchedRule.description}
              </p>
            </div>
          ) : (
            <div className="mt-6 mb-8">
              <h1 className="text-3xl font-bold mb-4">설문이 완료되었습니다!</h1>
              <p className="opacity-80">해당 점수에 매칭되는 결과가 없습니다.</p>
            </div>
          )}

          <button 
            onClick={() => router.push(`/s/${params.id}`)}
            className="mt-8 flex items-center gap-2 px-8 py-4 rounded-xl font-bold transition-all hover:-translate-y-0.5 active:translate-y-0 shadow-lg"
            style={{ backgroundColor: survey.themeFontColor || '#111827', color: survey.themeBgColor || '#fff' }}
          >
            <RefreshCcw size={20} />
            다시 하기
          </button>
        </div>
      </main>
    </div>
  );
}

export default function ResultPage() {
  return (
    <Suspense fallback={<div className="flex min-h-screen items-center justify-center bg-gray-50">로딩중...</div>}>
      <ResultContent />
    </Suspense>
  );
}