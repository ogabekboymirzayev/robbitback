import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import { CreateTestDto, SubmitTestDto } from './tests.dto';
import { AiService } from '../ai/ai.service';

@Injectable()
export class TestsService {
  constructor(
    private prisma: PrismaService,
    private aiService: AiService,
  ) {}

  async create(dto: CreateTestDto) {
    const { questions, ...testData } = dto;
    return this.prisma.test.create({
      data: {
        ...testData,
        questions: questions
          ? {
              create: questions.map((q) => ({
                ...q,
                options: q.options ? q.options : undefined,
              })),
            }
          : undefined,
      },
      include: { questions: true },
    });
  }

  async findByCourse(courseId: number) {
    return this.prisma.test.findMany({
      where: { courseId },
      include: { _count: { select: { questions: true } } },
    });
  }

  /** Get test WITHOUT correct answers (for students) */
  async findOne(id: number, includeAnswers = false) {
    const test = await this.prisma.test.findUnique({
      where: { id },
      include: {
        questions: {
          orderBy: { order: 'asc' },
          select: {
            id: true,
            text: true,
            type: true,
            options: true,
            imageUrl: true,
            order: true,
            ...(includeAnswers ? { correctAnswer: true } : {}),
          },
        },
      },
    });
    if (!test) throw new NotFoundException('Test topilmadi');
    return test;
  }

  async submit(testId: number, userId: number, dto: SubmitTestDto) {
    const test = await this.prisma.test.findUnique({
      where: { id: testId },
      include: { questions: true },
    });
    if (!test) throw new NotFoundException('Test topilmadi');

    const questionMap = new Map(test.questions.map((q) => [q.id, q]));

    let correctCount = 0;
    let combo = 0;
    let maxCombo = 0;
    const answerResults: any[] = [];

    // Process multiple_choice and open_ended
    for (const ans of dto.answers) {
      const question = questionMap.get(ans.questionId) as any;
      if (!question) continue;

      let isCorrect = false;
      let aiScore: number | null = null;

      if (question.type === 'multiple_choice') {
        isCorrect =
          question.correctAnswer?.trim().toLowerCase() ===
          ans.answer.trim().toLowerCase();
      } else if (question.type === 'open_ended' || question.type === 'code') {
        // AI evaluation for open/code questions
        try {
          const eval_result = await this.aiService.evaluateAnswer({
            question: question.text,
            userAnswer: ans.answer,
            type: question.type,
          });
          aiScore = eval_result.score;
          isCorrect = aiScore >= 5.0;
        } catch {
          isCorrect = false;
        }
      }

      if (isCorrect) {
        correctCount++;
        combo++;
        if (combo > maxCombo) maxCombo = combo;
      } else {
        combo = 0;
      }

      answerResults.push({
        questionId: ans.questionId,
        userAnswer: ans.answer,
        isCorrect,
        aiScore,
        timeTaken: ans.timeTaken || 0,
      });
    }

    const totalQuestions = test.questions.length;
    const percentage =
      totalQuestions > 0 ? (correctCount / totalQuestions) * 100 : 0;

    // AI overall analysis
    let aiAnalysis = '';
    try {
      aiAnalysis = await this.aiService.generateTestAnalysis({
        testTitle: test.title,
        percentage,
        correctCount,
        totalQuestions,
        answers: answerResults,
        questions: test.questions,
      });
    } catch {
      aiAnalysis = 'Tahlil yuklab bo\'lmadi';
    }

    const attempt = await this.prisma.testAttempt.create({
      data: {
        userId,
        testId,
        score: correctCount,
        percentage,
        timeTaken: dto.timeTaken || 0,
        combo: maxCombo,
        aiAnalysis,
        answers: {
          create: answerResults,
        },
      },
      include: {
        answers: {
          include: { question: { select: { text: true, correctAnswer: true } } },
        },
      },
    });

    return {
      attemptId: attempt.id,
      score: correctCount,
      total: totalQuestions,
      percentage: Math.round(percentage * 10) / 10,
      combo: maxCombo,
      aiAnalysis,
      completedAt: attempt.completedAt,
      answers: attempt.answers,
    };
  }

  async getAttemptDetails(attemptId: number, userId: number, role: string) {
    const attempt = await this.prisma.testAttempt.findUnique({
      where: { id: attemptId },
      include: {
        test: { select: { title: true, courseId: true } },
        answers: {
          include: {
            question: {
              select: { text: true, correctAnswer: true, type: true },
            },
          },
        },
      },
    });
    if (!attempt) throw new NotFoundException('Urinish topilmadi');
    if (role !== 'super_admin' && role !== 'mentor' && attempt.userId !== userId) {
      throw new NotFoundException('Urinish topilmadi');
    }
    return attempt;
  }
}
