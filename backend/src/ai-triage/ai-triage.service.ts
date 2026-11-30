import { Injectable, Logger } from '@nestjs/common';
import axios from 'axios';

export interface TriageResult {
  specialty: string;
  confidence: 'high' | 'medium';
  reason: string;
  source: 'gemini' | 'hinglish-matcher';
}

const SYMPTOM_RULES: { specialty: string; keywords: string[]; reason: string }[] = [
  {
    specialty: 'Dentist',
    keywords: [
      'daant',
      'dant',
      'tooth',
      'teeth',
      'masooda',
      'gums',
      'cavity',
      'jaw',
      'muh',
      'dental',
      'dadh',
    ],
    reason: 'Matches dental / tooth / gum symptoms.',
  },
  {
    specialty: 'Orthopedic',
    keywords: [
      'haddi',
      'ghutna',
      'ghutne',
      'knee',
      'joint',
      'jod',
      'kamar',
      'back pain',
      'fracture',
      'mooch',
      'sprain',
      'ortho',
      'shoulder',
      'kandha',
      'pair',
    ],
    reason: 'Matches bone, joint, back, or orthopedic pain.',
  },
  {
    specialty: 'Gynecologist',
    keywords: [
      'period',
      'mahwari',
      'pregnancy',
      'pregnant',
      'gynae',
      'garbh',
      'pcos',
      'women',
      'delivery',
    ],
    reason: 'Matches women’s health, pregnancy, or gynecology query.',
  },
  {
    specialty: 'Pediatrician',
    keywords: ['bacha', 'bachcha', 'baccha', 'baby', 'child', 'kid', 'infant', 'tika', 'vaccine'],
    reason: 'Matches child / infant care query.',
  },
  {
    specialty: 'Dermatologist',
    keywords: ['skin', 'chamdi', 'khujli', 'rash', 'pimple', 'muhase', 'daag', 'hair fall', 'baal'],
    reason: 'Matches skin, rash, itching, or hair concerns.',
  },
  {
    specialty: 'General Physician',
    keywords: [
      'bukhar',
      'fever',
      'sardi',
      'khansi',
      'zukam',
      'cough',
      'cold',
      'pet',
      'stomach',
      'gas',
      'acidity',
      'ulti',
      'dast',
      'sir dard',
      'headache',
      'bp',
      'sugar',
      'kamzori',
      'weakness',
    ],
    reason: 'Matches general medicine symptoms (fever, stomach, cold, BP/sugar).',
  },
];

@Injectable()
export class AiTriageService {
  private readonly logger = new Logger(AiTriageService.name);

  async matchSpecialty(symptoms: string): Promise<TriageResult> {
    const query = (symptoms || '').trim();
    const apiKey = process.env.GEMINI_API_KEY;

    if (apiKey && query.length > 2) {
      try {
        const availableSpecialties = SYMPTOM_RULES.map((r) => r.specialty).join(', ');
        const response = await axios.post(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`,
          {
            contents: [
              {
                parts: [
                  {
                    text: `You are a clinic triage router for Patna, India. Map the patient's Hindi/Hinglish/English symptoms to ONE specialty from: [${availableSpecialties}]. Respond in strict JSON: {"specialty":"...","reason":"short 1-line explanation"}. Symptoms: "${query}"`,
                  },
                ],
              },
            ],
            generationConfig: { responseMimeType: 'application/json' },
          },
          { timeout: 6000 },
        );

        const raw = response.data?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed?.specialty) {
            return {
              specialty: parsed.specialty,
              confidence: 'high',
              reason: parsed.reason || 'Matched by AI symptom router.',
              source: 'gemini',
            };
          }
        }
      } catch (err: any) {
        this.logger.warn(`Gemini triage unavailable, using Hinglish fallback: ${err?.message}`);
      }
    }

    const lower = query.toLowerCase();
    for (const rule of SYMPTOM_RULES) {
      if (rule.keywords.some((kw) => lower.includes(kw))) {
        return {
          specialty: rule.specialty,
          confidence: 'high',
          reason: rule.reason,
          source: 'hinglish-matcher',
        };
      }
    }

    return {
      specialty: 'General Physician',
      confidence: 'medium',
      reason: 'General Physician is recommended as the best first consultation.',
      source: 'hinglish-matcher',
    };
  }
}
