// src/reports/dto/create-report.dto.ts
import { IsNotEmpty, IsNumber, IsPositive } from 'class-validator';

export class CreateReportDto {
  @IsNotEmpty()
  @IsNumber()
  @IsPositive()
  price: number;
}
