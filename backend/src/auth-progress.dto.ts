import { ApiProperty } from '@nestjs/swagger';
import {
  ArrayMaxSize,
  IsArray,
  IsDateString,
  IsEmail,
  IsIn,
  IsOptional,
  IsString,
  Length,
  Matches,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';

export class AuthCredentialsDto {
  @ApiProperty({ example: 'learner@example.com' })
  @IsEmail()
  @Length(3, 320)
  email!: string;

  @ApiProperty({ example: 'a-secure-password' })
  @IsString()
  @Length(8, 128)
  password!: string;
}

export class ProgressItemDto {
  @ApiProperty({ example: 'intro' })
  @IsString()
  @Matches(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
  @Length(1, 80)
  lessonId!: string;

  @ApiProperty({ example: 'yourself' })
  @IsString()
  @Matches(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
  @Length(1, 80)
  promptId!: string;

  @ApiProperty({ enum: ['spoke', 'review'] })
  @IsIn(['spoke', 'review'])
  status!: 'spoke' | 'review';

  @ApiProperty({ required: false, example: '2026-11-30T08:00:00.000Z' })
  @IsOptional()
  @IsDateString()
  updatedAt?: string;
}

export class UpdateProgressDto {
  @ApiProperty({ type: [ProgressItemDto] })
  @IsArray()
  @ArrayMaxSize(1000)
  @ValidateNested({ each: true })
  @Type(() => ProgressItemDto)
  progress!: ProgressItemDto[];
}
