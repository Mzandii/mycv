import { IsNotEmpty, IsNumber, IsPositive } from 'class-validator';

export class UpdateReportDto {
  @IsNotEmpty()
  @IsNumber()
  @IsPositive()
  price: number;
}
