import {
  IsInt,
  IsNotEmpty,
  IsPositive,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';

export class CreateReportDto {
  @IsString()
  @IsNotEmpty()
  @MinLength(10)
  @MaxLength(400)
  content: string;

  @IsInt()
  @IsPositive()
  userId: number;
}
