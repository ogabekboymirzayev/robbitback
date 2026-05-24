import { Injectable, InternalServerErrorException } from '@nestjs/common';
import OpenAI from 'openai';
import { PrismaService } from '../prisma.service';
import { EvaluateCodeDto, EvaluateTextDto, GenerateTestDto } from './ai.dto';

@Injectable()
export class AiService {
  private openai: OpenAI;

  constructor(private prisma: PrismaService) {
    this.openai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
    });
  }

  /** Generate test questions using GPT-4o */
  async generateTest(dto: GenerateTestDto) {
    const { topic, courseId, count = 10, type = 'mixed' } = dto;

    const typeInstructions = {
      multiple_choice: 'Faqat multiple_choice savollari (4 ta variant, biri to\'g\'ri)',
      open_ended: 'Faqat open_ended savollari (yozma javob)',
      mixed: '70% multiple_choice, 30% open_ended aralash savollari',
    };

    const prompt = `Siz tajribali o'qituvchisiz. "${topic}" mavzusida ${count} ta test savoli yozing.
    
Savol turi: ${typeInstructions[type] || typeInstructions.mixed}

FAQAT JSON qaytaring, boshqa matn yo'q:
{
  "questions": [
    {
      "text": "Savol matni",
      "type": "multiple_choice",
      "options": ["A variant", "B variant", "C variant", "D variant"],
      "correctAnswer": "A variant",
      "order": 1
    },
    {
      "text": "Ochiq savol matni",
      "type": "open_ended",
      "options": null,
      "correctAnswer": "Namuna javob",
      "order": 2
    }
  ]
}`;

    try {
      const response = await this.openai.chat.completions.create({
        model: 'gpt-4o',
        messages: [{ role: 'user', content: prompt }],
        response_format: { type: 'json_object' },
        temperature: 0.7,
      });

      const content = response.choices[0]?.message?.content || '{}';
      const parsed = JSON.parse(content);
      const questions = parsed.questions || [];

      // Save to DB
      const test = await this.prisma.test.create({
        data: {
          title: `AI: ${topic}`,
          courseId,
          questions: {
            create: questions.map((q: any, i: number) => ({
              text: q.text,
              type: q.type || 'multiple_choice',
              options: q.options || undefined,
              correctAnswer: q.correctAnswer,
              order: q.order || i + 1,
            })),
          },
        },
        include: { questions: { orderBy: { order: 'asc' } } },
      });

      return test;
    } catch (err) {
      throw new InternalServerErrorException(`AI xato: ${err.message}`);
    }
  }

  /** Evaluate open-ended text answer, returns score 0.0-10.0 */
  async evaluateText(dto: EvaluateTextDto): Promise<{ score: number; feedback: string }> {
    const prompt = `Siz o'qituvchisiz. Quyidagi javobni 0.0 dan 10.0 gacha baholang.

Savol: ${dto.question}
O'quvchi javobi: ${dto.answer}

FAQAT JSON qaytaring:
{
  "score": 7.5,
  "feedback": "Javob asosan to'g'ri, ammo..."
}`;

    try {
      const response = await this.openai.chat.completions.create({
        model: 'gpt-4o',
        messages: [{ role: 'user', content: prompt }],
        response_format: { type: 'json_object' },
        temperature: 0.3,
      });

      const content = response.choices[0]?.message?.content || '{}';
      const parsed = JSON.parse(content);
      return {
        score: Math.min(10, Math.max(0, parseFloat(parsed.score) || 0)),
        feedback: parsed.feedback || '',
      };
    } catch (err) {
      throw new InternalServerErrorException(`AI baholash xatosi: ${err.message}`);
    }
  }

  /** Evaluate code answer */
  async evaluateCode(dto: EvaluateCodeDto): Promise<{ score: number; feedback: string }> {
    const prompt = `Siz ${dto.language || 'Python'} dasturlash ustasiz. Quyidagi kodni 0.0 dan 10.0 gacha baholang.

Topshiriq: ${dto.question}
Kod:
\`\`\`${dto.language || 'python'}
${dto.code}
\`\`\`

Baholash mezonlari: to'g'rilik, optimallik, o'qilishi.

FAQAT JSON qaytaring:
{
  "score": 8.0,
  "feedback": "Kod ishlaydi, lekin..."
}`;

    try {
      const response = await this.openai.chat.completions.create({
        model: 'gpt-4o',
        messages: [{ role: 'user', content: prompt }],
        response_format: { type: 'json_object' },
        temperature: 0.3,
      });

      const content = response.choices[0]?.message?.content || '{}';
      const parsed = JSON.parse(content);
      return {
        score: Math.min(10, Math.max(0, parseFloat(parsed.score) || 0)),
        feedback: parsed.feedback || '',
      };
    } catch (err) {
      throw new InternalServerErrorException(`AI kod baholash xatosi: ${err.message}`);
    }
  }

  /** Evaluate image-based answer */
  async evaluateImage(
    question: string,
    imageBase64: string,
    mimeType: string,
  ): Promise<{ score: number; feedback: string }> {
    try {
      const response = await this.openai.chat.completions.create({
        model: 'gpt-4o',
        messages: [
          {
            role: 'user',
            content: [
              {
                type: 'text',
                text: `Savol: ${question}\n\nO'quvchi quyidagi rasmni yubordi. 0.0 dan 10.0 gacha baholang.\nFAQAT JSON qaytaring: {"score": 7.0, "feedback": "..."}`,
              },
              {
                type: 'image_url',
                image_url: { url: `data:${mimeType};base64,${imageBase64}` },
              },
            ],
          },
        ],
        response_format: { type: 'json_object' },
        temperature: 0.3,
      });

      const content = response.choices[0]?.message?.content || '{}';
      const parsed = JSON.parse(content);
      return {
        score: Math.min(10, Math.max(0, parseFloat(parsed.score) || 0)),
        feedback: parsed.feedback || '',
      };
    } catch (err) {
      throw new InternalServerErrorException(`AI rasm baholash xatosi: ${err.message}`);
    }
  }

  /** Internal: evaluate answer by type (used by TestsService) */
  async evaluateAnswer(params: {
    question: string;
    userAnswer: string;
    type: string;
  }): Promise<{ score: number; feedback: string }> {
    if (params.type === 'code') {
      return this.evaluateCode({ question: params.question, code: params.userAnswer });
    }
    return this.evaluateText({ question: params.question, answer: params.userAnswer });
  }

  /** Internal: generate overall test analysis */
  async generateTestAnalysis(params: {
    testTitle: string;
    percentage: number;
    correctCount: number;
    totalQuestions: number;
    answers: any[];
    questions: any[];
  }): Promise<string> {
    const wrongAnswers = params.answers
      .filter((a) => !a.isCorrect)
      .map((a) => {
        const q = params.questions.find((q) => q.id === a.questionId);
        return q?.text || '';
      })
      .filter(Boolean)
      .slice(0, 5);

    const prompt = `O'quvchi "${params.testTitle}" testini ${params.percentage.toFixed(1)}% natija bilan yakunladi (${params.correctCount}/${params.totalQuestions} to'g'ri).

Noto'g'ri javoblar berilgan savollar: ${wrongAnswers.join(', ') || 'yo\'q'}

2-3 jumla AI tahlil yoz. O'zbek tilida. Kuchli va zaif tomonlarini, mashq maslahatini ayt.`;

    const response = await this.openai.chat.completions.create({
      model: 'gpt-4o',
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.7,
      max_tokens: 300,
    });

    return response.choices[0]?.message?.content || '';
  }
}
