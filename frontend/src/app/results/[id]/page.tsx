'use client';

import React, { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft, Users, FileText, PieChart, BarChart3, List } from 'lucide-react';

interface Option {
  id: number;
  text: string;
}

interface Question {
  id: number;
  type: string;
  title: string;
  options: Option[];
}

interface Answer {
  id: number;
  questionId: number;
  textValue: string;
}

interface ResponseData {
  id: number;
  completedAt: string;
  answers: Answer[];
}

interface SurveyResult {
  id: number;
  title: string;
  description: string;
  questions: Question[];
  responses: ResponseData[];
}

export default function ResultsPage() {
  const params = useParams();
  const router = useRouter();
  const [data, setData] = useState<SurveyResult | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`/api/surveys/${params.id}/results`)
      .then(res => res.json())
      .then(d => {
        setData(d);
        setLoading(false);
      })
      .catch(console.error);
  }, [params.id]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50">
        <div className="animate-pulse flex flex-col items-center">
          <div className="w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
          <p className="mt-4 text-gray-500 font-medium">결과 데이터를 불러오는 중입니다...</p>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50">
        <div className="text-gray-500 text-lg">결과를 찾을 수 없습니다.</div>
      </div>
    );
  }

  const responseCount = data.responses.length;

  // 통계 계산
  const getStats = (question: Question) => {
    if (question.type === 'TEXT') {
      // 주관식은 답변 목록 반환
      const textAnswers = data.responses
        .map(r => r.answers.find(a => a.questionId === question.id)?.textValue)
        .filter(Boolean);
      return { type: 'text', answers: textAnswers, counts: {} as { [key: string]: number } };
    }

    // 객관식, 다중선택
    const optionCounts: { [key: string]: number } = {};
    question.options.forEach(opt => {
      optionCounts[opt.id] = 0;
    });

    data.responses.forEach(r => {
      const answer = r.answers.find(a => a.questionId === question.id);
      if (answer && answer.textValue) {
        // textValue에 optionId가 저장된 경우
        const optId = Number(answer.textValue);
        if (optionCounts[optId] !== undefined) {
          optionCounts[optId]++;
        }
      }
    });

    return { type: 'choice', answers: [] as (string | undefined)[], counts: optionCounts };
  };

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900 pb-20">
      <div className="bg-white border-b border-gray-200 shadow-sm sticky top-0 z-10">
        <div className="max-w-5xl mx-auto px-6 py-4 flex items-center gap-4">
          <button onClick={() => router.push('/')} className="p-2 hover:bg-gray-100 rounded-lg transition-colors text-gray-500 hover:text-gray-900">
            <ArrowLeft size={24} />
          </button>
          <div className="flex-1">
            <h1 className="text-xl font-bold truncate">{data.title}</h1>
            <p className="text-sm text-gray-500">결과 분석 보고서</p>
          </div>
          <div className="flex items-center gap-2 bg-blue-50 text-blue-700 px-4 py-2 rounded-lg font-medium">
            <Users size={18} />
            <span>총 {responseCount}명 응답</span>
          </div>
        </div>
      </div>

      <main className="max-w-5xl mx-auto px-6 py-8">
        {responseCount === 0 ? (
          <div className="bg-white rounded-2xl p-12 text-center border border-gray-200 shadow-sm">
            <FileText className="mx-auto text-gray-300 mb-4" size={48} />
            <h2 className="text-xl font-bold text-gray-700 mb-2">아직 응답이 없습니다.</h2>
            <p className="text-gray-500">설문을 배포하고 응답을 기다려보세요.</p>
          </div>
        ) : (
          <div className="space-y-8">
            {data.questions.map((q, index) => {
              const stats = getStats(q);
              
              return (
                <div key={q.id} className="bg-white rounded-2xl p-6 border border-gray-200 shadow-sm">
                  <div className="flex items-start gap-4 mb-6">
                    <div className="bg-blue-100 text-blue-700 w-8 h-8 rounded-lg flex items-center justify-center font-bold shrink-0">
                      {index + 1}
                    </div>
                    <div>
                      <h3 className="text-lg font-bold">{q.title}</h3>
                      <div className="flex items-center gap-2 mt-1 text-sm text-gray-500">
                        {q.type === 'TEXT' ? <List size={14} /> : (q.type === 'SINGLE_CHOICE' ? <PieChart size={14} /> : <BarChart3 size={14} />)}
                        <span>{q.type === 'TEXT' ? '주관식 단답형' : (q.type === 'SINGLE_CHOICE' ? '객관식 질문' : '체크박스 (다중)')}</span>
                      </div>
                    </div>
                  </div>

                  <div className="pl-12">
                    {stats.type === 'text' ? (
                      <div className="space-y-3 max-h-80 overflow-y-auto pr-2 custom-scrollbar">
                        {stats.answers.length > 0 ? (
                          stats.answers.map((ans, i) => (
                            <div key={i} className="bg-gray-50 p-4 rounded-xl text-gray-700 text-sm border border-gray-100">
                              {String(ans)}
                            </div>
                          ))
                        ) : (
                          <div className="text-gray-400 text-sm italic">답변이 없습니다.</div>
                        )}
                      </div>
                    ) : (
                      <div className="space-y-4">
                        {q.options.map(opt => {
                          const count = stats.counts[opt.id] || 0;
                          const percentage = responseCount > 0 ? Math.round((count / responseCount) * 100) : 0;
                          
                          return (
                            <div key={opt.id} className="relative">
                              <div className="flex justify-between text-sm mb-1 z-10 relative px-2 pt-1 text-gray-700">
                                <span className="font-medium">{opt.text}</span>
                                <span>{count}명 ({percentage}%)</span>
                              </div>
                              <div className="h-8 bg-gray-100 rounded-lg overflow-hidden relative">
                                <div 
                                  className="absolute top-0 left-0 h-full bg-blue-100 transition-all duration-1000 ease-out"
                                  style={{ width: `${percentage}%` }}
                                />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
