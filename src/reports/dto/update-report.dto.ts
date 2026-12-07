import { IsNotEmpty, IsString, MaxLength, MinLength } from 'class-validator';

export class UpdateReportDto {
  @IsString()
  @IsNotEmpty()
  @MinLength(10)
  @MaxLength(400)
  content?: string;
}
