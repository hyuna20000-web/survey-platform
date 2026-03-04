'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';

interface Survey {
  id: number;
  title: string;
  description: string;
  createdAt: string;
}

export default function Home() {
  const [surveys, setSurveys] = useState<Survey[]>([]);

  useEffect(() => {
    fetch('/api/surveys')
      .then(res => res.json())
      .then(data => setSurveys(data))
      .catch(console.error);
  }, []);

  return (
    <div className="min-h-screen bg-gray-50 p-8 text-black">
      <div className="max-w-4xl mx-auto">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-3xl font-bold">내 설문조사 목록</h1>
          <Link href="/builder" className="bg-blue-600 text-white px-6 py-2 rounded-lg font-medium hover:bg-blue-700 transition">
            새 설문 만들기
          </Link>
        </div>

        {surveys.length === 0 ? (
          <div className="text-center py-20 bg-white rounded-xl shadow-sm border border-gray-200 text-gray-500">
            아직 생성된 설문조사가 없습니다.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {surveys.map(survey => (
              <div key={survey.id} className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 hover:shadow-md transition">
                <h2 className="text-xl font-bold mb-2 truncate">{survey.title || '제목 없음'}</h2>
                <p className="text-gray-500 text-sm mb-6 truncate">{survey.description || '설명 없음'}</p>
                
                <div className="flex gap-2">
                  <button 
                    onClick={() => {
                      const url = `${window.location.origin}/s/${survey.id}`;
                      navigator.clipboard.writeText(url);
                      alert('설문조사 링크가 클립보드에 복사되었습니다!\n고객에게 이 링크를 배포하세요.\n\n' + url);
                    }}
                    className="flex-1 text-center bg-blue-50 text-blue-600 border border-blue-200 py-2 rounded-lg hover:bg-blue-100 font-medium transition"
                  >
                    링크 복사 (배포용)
                  </button>
                  <Link href={`/s/${survey.id}`} className="flex-1 text-center bg-gray-100 text-gray-700 py-2 rounded-lg hover:bg-gray-200 font-medium transition">
                    직접 응답해보기
                  </Link>
                </div>
                <div className="mt-2 flex gap-2">
                  <Link href={`/builder?id=${survey.id}`} className="flex-1 text-center bg-white border border-gray-300 text-gray-700 py-2 rounded-lg hover:bg-gray-50 font-medium transition">
                    설문 수정하기
                  </Link>
                  <Link href={`/results/${survey.id}`} className="flex-1 text-center bg-white border border-gray-300 text-gray-700 py-2 rounded-lg hover:bg-gray-50 font-medium transition">
                    응답 결과 보기
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
