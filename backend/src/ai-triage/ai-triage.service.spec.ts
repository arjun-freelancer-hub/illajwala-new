import { AiTriageService } from './ai-triage.service';

describe('AiTriageService', () => {
  const service = new AiTriageService();

  it('maps Hinglish dental pain to Dentist', async () => {
    const res = await service.matchSpecialty('daant me bahut dard hai');
    expect(res.specialty).toBe('Dentist');
    expect(res.source).toBe('hinglish-matcher');
  });

  it('maps Hinglish orthopedic pain to Orthopedic', async () => {
    const res = await service.matchSpecialty('ghutne aur kamar me dard hai');
    expect(res.specialty).toBe('Orthopedic');
  });

  it('maps Hinglish stomach/fever symptoms to General Physician', async () => {
    const res = await service.matchSpecialty('pet kharab hai aur bukhar bhi hai');
    expect(res.specialty).toBe('General Physician');
  });
});
