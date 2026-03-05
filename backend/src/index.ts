import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { PrismaClient } from '@prisma/client';
import multer from 'multer';
import path from 'path';
import fs from 'fs';

dotenv.config();

const app = express();
const prisma = new PrismaClient();
const PORT = process.env.PORT || 3001;

// Uploads directory setup
const uploadsDir = path.join(__dirname, '../uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir);
}

// Multer storage config
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, uploadsDir);
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  }
});
const upload = multer({ storage: storage });

app.use(cors());
app.use(express.json());
app.use('/uploads', express.static(uploadsDir));

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'Survey platform backend is running' });
});

// 파일 업로드 API (이미지, 배경, 오디오 등)
app.post('/api/upload', upload.single('file'), (req, res) => {
  if (!req.file) {
    // 하위 호환성을 위해 image 키도 체크
    if (req.files && (req as any).files['image']) {
      // ...
    }
    return res.status(400).json({ error: 'No file uploaded' });
  }
  // 외부 접속 지원을 위해 상대 경로로 반환
  const fileUrl = `/uploads/${req.file.filename}`;
  // 하위 호환성을 위해 imageUrl 필드도 같이 반환
  res.json({ url: fileUrl, imageUrl: fileUrl });
});

// 설문조사 저장 API
app.post('/api/surveys', async (req, res) => {
  try {
    const { title, description, questions, themeFontFamily, themeFontColor, themeBgColor, themeBgImageUrl, themeMusicUrl, resultRules } = req.body;
    
    // 더미 유저 생성 (임시)
    let user = await prisma.user.findFirst();
    if (!user) {
      user = await prisma.user.create({
        data: { email: 'test@example.com', passwordHash: 'dummy' }
      });
    }

    const survey = await prisma.survey.create({
      data: {
        title: title || '제목 없는 설문지',
        description: description || '',
        userId: user.id,
        isPublished: true,
        themeFontFamily: themeFontFamily || null,
        themeFontColor: themeFontColor || null,
        themeBgColor: themeBgColor || null,
        themeBgImageUrl: themeBgImageUrl || null,
        themeMusicUrl: themeMusicUrl || null,
        resultRules: resultRules || [],
        questions: {
          create: questions.map((q: any, index: number) => ({
            type: q.type,
            title: q.title,
            description: q.description,
            imageUrl: q.imageUrl,
            isRequired: q.isRequired,
            orderIndex: index,
            themeFontFamily: q.themeFontFamily || null,
            themeFontSize: q.themeFontSize || null,
            isBold: q.isBold || false,
            themeFontColor: q.themeFontColor || null,
            themeBgColor: q.themeBgColor || null,
            themeBgImageUrl: q.themeBgImageUrl || null,
            themeMusicUrl: q.themeMusicUrl || null,
            options: {
              create: (q.options || []).map((opt: any, oIndex: number) => ({
                text: opt.text,
                orderIndex: oIndex,
                weight: opt.weight || 0,
                themeFontColor: opt.themeFontColor || null,
                isBold: opt.isBold || false
              }))
            },
            // 조건부 로직 (임시 구현)
            logicJson: q.logicSettings || []
          }))
        }
      }
    });

    res.json({ success: true, surveyId: survey.id, message: "Survey and logic saved successfully (mock)." });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to save survey' });
  }
});

// 설문조사 수정 API
app.put('/api/surveys/:id', async (req, res) => {
  try {
    const surveyId = Number(req.params.id);
    const { title, description, questions, themeFontFamily, themeFontColor, themeBgColor, themeBgImageUrl, themeMusicUrl, resultRules } = req.body;

    await prisma.survey.update({
      where: { id: surveyId },
      data: {
        title: title || '제목 없는 설문지',
        description: description || '',
        themeFontFamily: themeFontFamily || null,
        themeFontColor: themeFontColor || null,
        themeBgColor: themeBgColor || null,
        themeBgImageUrl: themeBgImageUrl || null,
        themeMusicUrl: themeMusicUrl || null,
        resultRules: resultRules || [],
      }
    });

    const existingQuestions = await prisma.question.findMany({ where: { surveyId } });
    const existingQuestionIds = existingQuestions.map(q => q.id);
    const incomingQuestionIds = questions.map((q: any) => String(q.id)).filter((id: string) => !id.startsWith('q'));
    
    // 삭제된 문항 처리
    const questionsToDelete = existingQuestionIds.filter(id => !incomingQuestionIds.includes(String(id)));
    if (questionsToDelete.length > 0) {
      await prisma.question.deleteMany({ where: { id: { in: questionsToDelete } } });
    }

    // 문항 Upsert
    for (let i = 0; i < questions.length; i++) {
      const q = questions[i];
      const isNew = String(q.id).startsWith('q');
      
      if (isNew) {
        await prisma.question.create({
          data: {
            surveyId,
            type: q.type,
            title: q.title,
            description: q.description,
            imageUrl: q.imageUrl,
            isRequired: q.isRequired,
            orderIndex: i,
            themeFontFamily: q.themeFontFamily || null,
            themeFontSize: q.themeFontSize || null,
            isBold: q.isBold || false,
            themeFontColor: q.themeFontColor || null,
            themeBgColor: q.themeBgColor || null,
            themeBgImageUrl: q.themeBgImageUrl || null,
            themeMusicUrl: q.themeMusicUrl || null,
            logicJson: q.logicSettings || [],
            options: {
              create: (q.options || []).map((opt: any, oIndex: number) => ({
                text: opt.text,
                orderIndex: oIndex,
                weight: opt.weight || 0,
                themeFontColor: opt.themeFontColor || null,
                isBold: opt.isBold || false
              }))
            }
          }
        });
      } else {
        const questionId = Number(q.id);
        await prisma.question.update({
          where: { id: questionId },
          data: {
            type: q.type,
            title: q.title,
            description: q.description,
            imageUrl: q.imageUrl,
            isRequired: q.isRequired,
            orderIndex: i,
            themeFontFamily: q.themeFontFamily || null,
            themeFontSize: q.themeFontSize || null,
            isBold: q.isBold || false,
            themeFontColor: q.themeFontColor || null,
            themeBgColor: q.themeBgColor || null,
            themeBgImageUrl: q.themeBgImageUrl || null,
            themeMusicUrl: q.themeMusicUrl || null,
            logicJson: q.logicSettings || [],
          }
        });
        
        await prisma.option.deleteMany({ where: { questionId } });
        if (q.options && q.options.length > 0) {
          await prisma.option.createMany({
            data: q.options.map((opt: any, oIndex: number) => ({
              questionId,
              text: opt.text,
              orderIndex: oIndex,
              weight: opt.weight || 0,
              themeFontColor: opt.themeFontColor || null,
              isBold: opt.isBold || false
            }))
          });
        }
      }
    }

    res.json({ success: true, surveyId });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to update survey' });
  }
});

// 설문조사 목록 조회 API (메인 페이지용)
app.get('/api/surveys', async (req, res) => {
  try {
    const surveys = await prisma.survey.findMany({
      orderBy: { createdAt: 'desc' }
    });
    res.json(surveys);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch surveys' });
  }
});

// 단일 설문조사 조회 API (응답용)
app.get('/api/surveys/:id', async (req, res) => {
  try {
    const survey = await prisma.survey.findUnique({
      where: { id: Number(req.params.id) },
      include: {
        questions: {
          include: {
            options: true,
            conditions: true
          }
        }
      }
    });
    if (!survey) return res.status(404).json({ error: 'Survey not found' });
    res.json(survey);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch survey' });
  }
});

// 응답 제출 API
app.post('/api/surveys/:id/responses', async (req, res) => {
  try {
    const surveyId = Number(req.params.id);
    const { answers } = req.body; // { questionId: value } 형태

    let totalScore = 0;

    // 가중치 계산을 위해 해당 설문의 옵션 정보 모두 가져오기
    const survey = await prisma.survey.findUnique({
      where: { id: surveyId },
      include: {
        questions: {
          include: {
            options: true
          }
        }
      }
    });

    if (survey) {
      Object.entries(answers).forEach(([qId, val]: any) => {
        const question = survey.questions.find(q => q.id === Number(qId));
        if (question && (question.type === 'SINGLE_CHOICE' || question.type === 'MULTIPLE_CHOICE')) {
          if (Array.isArray(val)) {
            val.forEach(vId => {
              const option = question.options.find(o => String(o.id) === String(vId));
              if (option && option.weight) totalScore += option.weight;
            });
          } else {
            const option = question.options.find(o => String(o.id) === String(val));
            if (option && option.weight) totalScore += option.weight;
          }
        }
      });
    }

    const response = await prisma.response.create({
      data: {
        surveyId,
        completedAt: new Date(),
        totalScore,
        answers: {
          create: Object.entries(answers).map(([qId, val]: any) => {
            return {
              questionId: Number(qId),
              textValue: String(val)
            };
          })
        }
      }
    });

    res.json({ success: true, responseId: response.id, totalScore });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to submit response' });
  }
});

// 결과 분석(통계) 조회 API
app.get('/api/surveys/:id/results', async (req, res) => {
  try {
    const surveyId = Number(req.params.id);
    
    // 설문 정보와 응답 정보 가져오기
    const survey = await prisma.survey.findUnique({
      where: { id: surveyId },
      include: {
        questions: {
          include: {
            options: true
          },
          orderBy: { orderIndex: 'asc' }
        },
        responses: {
          include: {
            answers: true
          }
        }
      }
    });

    if (!survey) return res.status(404).json({ error: 'Survey not found' });

    res.json(survey);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to fetch survey results' });
  }
});

app.listen(Number(PORT), '0.0.0.0', () => {
  console.log(`🚀 Backend server is running on http://0.0.0.0:${PORT}`);
});
