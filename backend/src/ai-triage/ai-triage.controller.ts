import { Body, Controller, Post } from '@nestjs/common';
import { IsString, MinLength } from 'class-validator';
import { AiTriageService } from './ai-triage.service';

class TriageDto {
  @IsString()
  @MinLength(2)
  symptoms: string;
}

@Controller('ai-triage')
export class AiTriageController {
  constructor(private readonly aiTriageService: AiTriageService) {}

  @Post()
  triage(@Body() dto: TriageDto) {
    return this.aiTriageService.matchSpecialty(dto.symptoms);
  }
}
